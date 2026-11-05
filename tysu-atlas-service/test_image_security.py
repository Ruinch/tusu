"""Real Pillow decoding and import-order checks; no network or SDK calls."""

import io
import os
import struct
import subprocess
import sys
import unittest
import warnings
import zlib
from pathlib import Path
from unittest.mock import Mock, patch

from PIL import Image

from app.pipeline import dhash
from app import vision
from app.safe_images import MAX_IMAGE_BYTES, MAX_IMAGE_PIXELS, UnsafeImage, open_safe_image


def photograph(format_name: str, size=(96, 72), **options) -> bytes:
    with Image.new("RGB", size) as image:
        image.putdata([
            ((x * 19 + y * 3) % 256, (x * 7 + y * 11) % 256, (x * 5 + y * 23) % 256)
            for y in range(size[1]) for x in range(size[0])
        ])
        with io.BytesIO() as stream:
            image.save(stream, format_name, **options)
            return stream.getvalue()


def png_header(width: int, height: int) -> bytes:
    """Header declares dimensions without allocating/decompressing that image."""
    def chunk(kind: bytes, payload: bytes) -> bytes:
        return (struct.pack(">I", len(payload)) + kind + payload
                + struct.pack(">I", zlib.crc32(kind + payload) & 0xffffffff))
    return (b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(b"")) + chunk(b"IEND", b""))


def original_dhash(data: bytes) -> str:
    with Image.open(io.BytesIO(data)) as source:
        source.draft("L", (9, 8))
        with source.convert("L") as gray:
            with gray.resize((9, 8)) as small:
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore", DeprecationWarning)
                    pixels = list(small.getdata())
    value = 0
    for y in range(8):
        for x in range(8):
            value = (value << 1) | int(pixels[y * 9 + x] > pixels[y * 9 + x + 1])
    return f"{value:016x}"


def original_mosaic(images: list[bytes]) -> bytes:
    tiles = []
    try:
        for data in images[:4]:
            with Image.open(io.BytesIO(data)) as source:
                with source.convert("RGB") as image:
                    image.thumbnail((vision.GRID_TILE, vision.GRID_TILE))
                    tile = Image.new("RGB", (vision.GRID_TILE, vision.GRID_TILE), (0, 0, 0))
                    tiles.append(tile)
                    tile.paste(image, ((vision.GRID_TILE - image.width) // 2,
                                      (vision.GRID_TILE - image.height) // 2))
        with Image.new("RGB", (vision.GRID_TILE * 2, vision.GRID_TILE * 2), (0, 0, 0)) as canvas:
            for index, tile in enumerate(tiles):
                canvas.paste(tile, ((index % 2) * vision.GRID_TILE, (index // 2) * vision.GRID_TILE))
            with io.BytesIO() as stream:
                canvas.save(stream, "JPEG", quality=85)
                return stream.getvalue()
    finally:
        for tile in tiles:
            tile.close()


class PhotographSecurityTests(unittest.TestCase):
    def test_real_jpeg_png_webp_preserve_hash_and_mosaic_output(self):
        for format_name in ("JPEG", "PNG", "WEBP"):
            with self.subTest(format=format_name):
                data = photograph(format_name)
                self.assertEqual(dhash(data), original_dhash(data))
                result = vision.build_mosaic([data])
                self.assertEqual(result, original_mosaic([data]))
                with Image.open(io.BytesIO(result)) as mosaic:
                    self.assertEqual(mosaic.format, "JPEG")
                    self.assertEqual(mosaic.size, (vision.GRID_TILE * 2, vision.GRID_TILE * 2))
                    mosaic.load()

    def test_mixed_four_photo_grid_preserves_output_and_ignores_fifth_item(self):
        images = [photograph("JPEG"), photograph("PNG"), photograph("WEBP"), photograph("PNG", (64, 100))]
        self.assertEqual(vision.build_mosaic(images + [b"unsupported fifth item"]), original_mosaic(images))
        self.assertIsNone(vision.build_mosaic([]))

    def test_lossless_and_extended_webp_photos_preserve_output(self):
        with Image.new("RGBA", (24, 18), (30, 90, 130, 128)) as image, io.BytesIO() as stream:
            image.save(stream, "WEBP")
            extended = stream.getvalue()
        for data in (photograph("WEBP", lossless=True), extended):
            with self.subTest(chunk=data[12:16]):
                self.assertEqual(dhash(data), original_dhash(data))
                self.assertEqual(vision.build_mosaic([data]), original_mosaic([data]))

    def test_unsupported_native_formats_and_markup_are_rejected_before_pillow(self):
        inputs = [photograph(kind) for kind in ("GIF", "BMP", "TIFF")]
        inputs.extend([b"<svg xmlns='http://www.w3.org/2000/svg'/>", b"%!PS-Adobe-3.0 EPSF-3.0", b"", b"not an image"])
        with patch("app.safe_images.Image.open") as image_open:
            for data in inputs:
                with self.subTest(prefix=data[:10]):
                    self.assertIsNone(dhash(data))
                    self.assertIsNone(vision.build_mosaic([data]))
            image_open.assert_not_called()

    def test_byte_budget_is_enforced_before_a_format_parser_runs(self):
        data = b"\xff\xd8\xff" + b"x" * (MAX_IMAGE_BYTES - 2)
        self.assertEqual(len(data), MAX_IMAGE_BYTES + 1)
        with patch("app.safe_images.Image.open") as image_open:
            self.assertIsNone(dhash(data))
            self.assertIsNone(vision.build_mosaic([data]))
            image_open.assert_not_called()

    def test_real_png_dimensions_are_rejected_before_pixel_decoding(self):
        data = png_header(4001, 4000)
        self.assertGreater(4001 * 4000, MAX_IMAGE_PIXELS)
        with patch.object(Image.Image, "load", side_effect=AssertionError("pixels must not be decoded")) as load:
            with self.assertRaises(UnsafeImage):
                with open_safe_image(data):
                    self.fail("oversized image must not be yielded")
            self.assertIsNone(dhash(data))
            self.assertIsNone(vision.build_mosaic([data]))
            load.assert_not_called()

    def test_webp_canvas_rejects_dimensions_before_native_parser_allocation(self):
        payload = b"\x00\x00\x00\x00" + (4000).to_bytes(3, "little") + (3999).to_bytes(3, "little")
        chunk = b"VP8X" + len(payload).to_bytes(4, "little") + payload
        data = b"RIFF" + (len(chunk) + 4).to_bytes(4, "little") + b"WEBP" + chunk
        with patch("app.safe_images.Image.open") as image_open:
            self.assertIsNone(dhash(data))
            self.assertIsNone(vision.build_mosaic([data]))
            image_open.assert_not_called()

    def test_invalid_webp_chunk_lengths_are_rejected_before_pillow(self):
        data = b"RIFF\x12\x00\x00\x00WEBPVP8X\xff\xff\xff\xffabcdef"
        with patch("app.safe_images.Image.open") as image_open:
            self.assertIsNone(dhash(data))
            self.assertIsNone(vision.build_mosaic([data]))
            image_open.assert_not_called()

    def test_pillow_decompression_bomb_warning_and_error_are_safe_rejections(self):
        initial_limit = Image.MAX_IMAGE_PIXELS
        initial_filters = list(warnings.filters)
        for size in ((10000, 10000), (20000, 20000)):
            with self.subTest(size=size):
                data = png_header(*size)
                self.assertIsNone(dhash(data))
                self.assertIsNone(vision.build_mosaic([data]))
        self.assertEqual(Image.MAX_IMAGE_PIXELS, initial_limit)
        self.assertEqual(warnings.filters, initial_filters)

    def test_malformed_and_truncated_allowed_formats_do_not_escape(self):
        inputs = [b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n", b"RIFF\x10\x00\x00\x00WEBP", png_header(16, 16)]
        inputs.append(photograph("JPEG")[:80])
        for data in inputs:
            with self.subTest(prefix=data[:12]):
                self.assertIsNone(dhash(data))
                self.assertIsNone(vision.build_mosaic([data]))

    def test_rejected_header_closes_the_open_image_and_stream(self):
        source = Mock(size=(4001, 4000), format="PNG")
        with patch("app.safe_images.Image.open", return_value=source) as image_open:
            self.assertIsNone(dhash(b"\x89PNG\r\n\x1a\n"))
            source.close.assert_called_once()
            source.convert.assert_not_called()
            self.assertTrue(image_open.call_args.args[0].closed)
            self.assertEqual(image_open.call_args.kwargs["formats"], ("JPEG", "PNG", "WEBP"))

    def test_decode_failure_closes_the_open_image_and_stream(self):
        source = Mock(size=(100, 100), format="JPEG")
        source.convert.side_effect = OSError("invalid pixels")
        with patch("app.safe_images.Image.open", return_value=source) as image_open:
            self.assertIsNone(dhash(b"\xff\xd8\xff"))
            source.close.assert_called_once()
            self.assertTrue(image_open.call_args.args[0].closed)

    def test_header_format_must_agree_with_the_photo_allowlist(self):
        source = Mock(size=(100, 100), format="TIFF")
        with patch("app.safe_images.Image.open", return_value=source):
            self.assertIsNone(dhash(b"\x89PNG\r\n\x1a\n"))
            source.close.assert_called_once()
            source.convert.assert_not_called()


class TelemetryImportOrderTests(unittest.TestCase):
    def test_app_forces_telemetry_off_before_optional_sdk_import(self):
        script = '''
import os
import builtins
from types import SimpleNamespace

os.environ["VERCEL_TELEMETRY_DISABLED"] = "0"
os.environ["TYSU_ATLAS_RUNTIME_CACHE"] = "1"
original_import = builtins.__import__
observed = []
class FakeCache:
    def __init__(self, **kwargs):
        assert os.environ["VERCEL_TELEMETRY_DISABLED"] == "1"

def guarded_import(name, *args, **kwargs):
    if name == "vercel.functions":
        assert os.environ["VERCEL_TELEMETRY_DISABLED"] == "1"
        observed.append(name)
        return SimpleNamespace(AsyncRuntimeCache=FakeCache)
    return original_import(name, *args, **kwargs)

builtins.__import__ = guarded_import
from app import shared_profiles
assert os.environ["VERCEL_TELEMETRY_DISABLED"] == "1"
assert isinstance(shared_profiles._cache("unit-test"), FakeCache)
assert observed == ["vercel.functions"]
print("telemetry disabled before optional SDK import")
'''
        result = subprocess.run([sys.executable, "-c", script],
                                cwd=Path(__file__).resolve().parent,
                                env={**os.environ, "VERCEL_TELEMETRY_DISABLED": "0"},
                                capture_output=True, text=True, timeout=20, check=False)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(result.stdout.strip(), "telemetry disabled before optional SDK import")


if __name__ == "__main__":
    unittest.main()
