"""No network calls: regressions for the production AI processing boundary."""

import os
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from app import llm, vision
from app.processing_policy import ProcessingNotConfirmed, processing_allowed


class ProcessingPolicyTests(unittest.TestCase):
    def test_production_is_closed_until_explicit_attestation(self):
        for environment in (
            {"NODE_ENV": "production"},
            {"VERCEL_ENV": "production", "NODE_ENV": "development"},
            {"NODE_ENV": "production", "TYSU_AI_NO_TRAINING_CONFIRMED": "false"},
        ):
            with self.subTest(environment=environment), patch.dict(os.environ, {**environment, "OPENAI_API_KEY": "unit-test-only"}, clear=True):
                self.assertFalse(processing_allowed())
                self.assertFalse(llm.configured())
                self.assertFalse(vision.configured())
                self.assertIsNone(vision.provider())

    def test_dev_and_confirmed_production_keep_available_features(self):
        for environment in (
            {},
            {"NODE_ENV": "development"},
            {"VERCEL_ENV": "preview"},
            {"NODE_ENV": "production", "TYSU_AI_NO_TRAINING_CONFIRMED": "true"},
        ):
            with self.subTest(environment=environment), patch.dict(os.environ, {**environment, "OPENAI_API_KEY": "unit-test-only"}, clear=True):
                self.assertTrue(processing_allowed())
                self.assertTrue(llm.configured())
                self.assertTrue(vision.configured())


class ProviderBoundaryTests(unittest.IsolatedAsyncioTestCase):
    async def test_direct_text_calls_cannot_bypass_closed_gate(self):
        with patch.dict(os.environ, {"VERCEL_ENV": "production", "OPENAI_API_KEY": "unit-test-only"}, clear=True), patch.object(llm.httpx, "AsyncClient") as client:
            with self.assertRaises(ProcessingNotConfirmed):
                await llm.chat([{"role": "user", "content": "private essay"}])
            with self.assertRaises(ProcessingNotConfirmed):
                await llm.web_search("private question")
            client.assert_not_called()

    async def test_direct_vision_calls_cannot_bypass_closed_gate(self):
        client = SimpleNamespace(post=AsyncMock())
        with patch.dict(os.environ, {"NODE_ENV": "production", "OPENAI_API_KEY": "unit-test-only"}, clear=True):
            with self.assertRaises(ProcessingNotConfirmed):
                await vision._ask(client, "unit-test-only", "data:image/png;base64,eA==")
            with self.assertRaises(ProcessingNotConfirmed):
                await vision._ask_grid(client, "unit-test-only", vision.OPENAI_RESPONSES_URL, b"mosaic", 1)
            stats = await vision.annotate([{"id": "test"}])
            self.assertFalse(stats["available"])
            self.assertEqual(stats["checked"], 0)
            client.post.assert_not_awaited()

    async def test_attested_calls_preserve_no_store_payload(self):
        response = SimpleNamespace(
            status_code=200,
            raise_for_status=lambda: None,
            json=lambda: {"output_text": "A route suggestion"},
        )
        client = SimpleNamespace(post=AsyncMock(return_value=response))
        manager = AsyncMock()
        manager.__aenter__.return_value = client
        with patch.dict(os.environ, {"NODE_ENV": "production", "OPENAI_API_KEY": "unit-test-only", "TYSU_AI_NO_TRAINING_CONFIRMED": "true"}, clear=True), patch.object(llm.httpx, "AsyncClient", return_value=manager):
            text, _ = await llm.chat([{"role": "user", "content": "education question"}], json_mode=False)
            self.assertEqual(text, "A route suggestion")
            self.assertIs(client.post.call_args.kwargs["json"]["store"], False)
            self.assertIs(vision._payload("classify", "data:image/png;base64,eA==", max_output_tokens=20)["store"], False)


if __name__ == "__main__":
    unittest.main()
