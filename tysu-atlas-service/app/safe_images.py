"""Bounded decoding boundary for untrusted remote campus photographs."""

from __future__ import annotations

import io
import warnings
from contextlib import contextmanager
from collections.abc import Iterator

from PIL import Image


MAX_IMAGE_BYTES = 12 * 1024 * 1024
MAX_IMAGE_PIXELS = 16_000_000
ALLOWED_IMAGE_FORMATS = ("JPEG", "PNG", "WEBP")


class UnsafeImage(ValueError):
    """Unsupported, oversized or malformed image, safe to skip."""


def _photo_signature(data: bytes | bytearray) -> bool:
    return (
        data.startswith(b"\xff\xd8\xff")
        or data.startswith(b"\x89PNG\r\n\x1a\n")
        or (len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP")
    )


def _check_dimensions(width: int, height: int) -> None:
    if width <= 0 or height <= 0 or width * height > MAX_IMAGE_PIXELS:
        raise UnsafeImage("Unsupported image dimensions")


def _check_webp_header(data: bytes | bytearray) -> None:
    """Check WebP canvas size before its native animation decoder is created.

    Unlike lazy JPEG/PNG readers, WebP can allocate its canvas in Image.open.
    Read only bounded RIFF chunk headers here, without decoding any pixels.
    """
    end = int.from_bytes(data[4:8], "little") + 8
    if end > len(data) or end < 20:
        raise UnsafeImage("Truncated WebP container")
    position = 12
    while position + 8 <= end:
        kind = data[position:position + 4]
        size = int.from_bytes(data[position + 4:position + 8], "little")
        start = position + 8
        if size > end - start:
            raise UnsafeImage("Truncated WebP chunk")
        if kind == b"VP8X":
            if size < 10:
                raise UnsafeImage("Invalid WebP canvas")
            _check_dimensions(1 + int.from_bytes(data[start + 4:start + 7], "little"),
                              1 + int.from_bytes(data[start + 7:start + 10], "little"))
            return
        if kind == b"VP8L":
            if size < 5 or data[start] != 0x2f:
                raise UnsafeImage("Invalid lossless WebP header")
            packed = int.from_bytes(data[start + 1:start + 5], "little")
            _check_dimensions((packed & 0x3fff) + 1, ((packed >> 14) & 0x3fff) + 1)
            return
        if kind == b"VP8 ":
            if size < 10 or data[start + 3:start + 6] != b"\x9d\x01\x2a":
                raise UnsafeImage("Invalid WebP keyframe header")
            _check_dimensions(int.from_bytes(data[start + 6:start + 8], "little") & 0x3fff,
                              int.from_bytes(data[start + 8:start + 10], "little") & 0x3fff)
            return
        position = start + size + (size & 1)
    raise UnsafeImage("Missing WebP image header")


@contextmanager
def open_safe_image(data: bytes | bytearray) -> Iterator[Image.Image]:
    """Inspect source size before callers draft, load, resize or convert pixels.

    Keep the original Pillow image lazy so JPEG draft-based hashing preserves
    existing results. Never allow TIFF, EPS, SVG or other image plugin formats.
    The context owns both the input stream and source image on every exit path.
    """
    if not isinstance(data, (bytes, bytearray)) or not data or len(data) > MAX_IMAGE_BYTES:
        raise UnsafeImage("Invalid image size")
    if not _photo_signature(data):
        raise UnsafeImage("Unsupported photograph format")
    if data[:4] == b"RIFF":
        _check_webp_header(data)

    stream: io.BytesIO | None = None
    image: Image.Image | None = None
    try:
        stream = io.BytesIO(data)
        # Do not change Pillow's process-wide warning policy or pixel limit.
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            image = Image.open(stream, formats=ALLOWED_IMAGE_FORMATS)
            width, height = image.size
            if image.format not in ALLOWED_IMAGE_FORMATS:
                raise UnsafeImage("Unsupported photograph format")
            _check_dimensions(width, height)
            yield image
    except UnsafeImage:
        raise
    except Exception:
        # Pillow plugins use several exception classes for corrupt headers,
        # truncated pixels and decompression bombs. No parser details or input
        # bytes should escape to an API response, and bad photos are skippable.
        raise UnsafeImage("Photograph could not be decoded") from None
    finally:
        for resource in (image, stream):
            if resource is not None:
                try:
                    resource.close()
                except Exception:
                    # A cleanup failure must not turn a rejected photo into an
                    # HTTP 500, or prevent the other owned resource closing.
                    pass
