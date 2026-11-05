"""Question privacy regressions. ASGI-only requests, no database or AI network calls."""

import os
import unittest
from unittest.mock import AsyncMock, patch

import httpx

from app import ask, db, main


PROFILE = {"institution": {"ror_id": "052bx8q98", "name": "Test University", "city": "Astana", "country": "KZ"}, "assets": []}
ORIGIN = "https://tysu.example"


class QuestionRoutePrivacyTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.environment = patch.dict(os.environ, {"TYSU_ATLAS_RATE_LIMIT_ENABLED": "0"})
        self.environment.start()
        # ASGITransport does not start app lifespan, so no real SQLite database
        # is initialised. Every institutional/profile/AI lookup is mocked below.
        self.client = httpx.AsyncClient(transport=httpx.ASGITransport(app=main.app), base_url=ORIGIN)

    async def asyncTearDown(self):
        await self.client.aclose()
        self.environment.stop()

    async def test_ask_accepts_private_post_body_and_disables_http_caching(self):
        question = "Private applicant question about housing"
        answer = {"answer": "Source-backed answer", "sources": [], "found": True}
        with patch.object(main, "_required_profile", AsyncMock(return_value=PROFILE)), patch.object(main, "cached_voices", return_value=None), patch.object(main.ask_module, "answer", AsyncMock(return_value=answer)) as responder:
            response = await self.client.post("/api/profiles/052bx8q98/ask?lang=en", json={"question": question}, headers={"Origin": ORIGIN})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), answer)
        responder.assert_awaited_once_with(PROFILE, None, question, "en")
        self.assertNotIn("Private", str(response.request.url))
        self.assertIn("no-store", response.headers["cache-control"])
        self.assertEqual(response.headers["cdn-cache-control"], "no-store")

    async def test_legacy_get_never_processes_question(self):
        with patch.object(main.ask_module, "answer", AsyncMock()) as responder, patch.object(main.shared_profiles, "get_profile", AsyncMock()) as lookup:
            for endpoint in ("ask", "evidence"):
                response = await self.client.get(f"/api/profiles/052bx8q98/{endpoint}?q=private-legacy-question")
                self.assertEqual(response.status_code, 405)
                self.assertEqual(response.headers["allow"], "POST")
                self.assertIn("no-store", response.headers["cache-control"])
                self.assertNotIn("private-legacy-question", response.text)
            responder.assert_not_awaited()
            lookup.assert_not_awaited()

    async def test_cross_site_and_missing_origin_rejected_before_processing(self):
        for endpoint in ("ask", "evidence"):
            for headers in ({"Origin": "https://other.example"}, {"Origin": ORIGIN, "Sec-Fetch-Site": "cross-site"}, {}):
                with self.subTest(endpoint=endpoint, headers=headers), patch.object(main.ask_module, "answer", AsyncMock()) as responder, patch.object(main.shared_profiles, "get_profile", AsyncMock()) as lookup:
                    response = await self.client.post(f"/api/profiles/052bx8q98/{endpoint}", json={"question": "A private question"}, headers=headers)
                    self.assertEqual(response.status_code, 403)
                    responder.assert_not_awaited()
                    lookup.assert_not_awaited()

    async def test_body_limit_and_shape_do_not_echo_private_text(self):
        cases = [({"question": "x" * 301}, 400), ({"question": 123}, 400), ({"question": "ok"}, 400), ({"question": "a question", "profile": "private-data"}, 400)]
        with patch.object(main, "_required_profile", AsyncMock()) as lookup:
            for payload, status in cases:
                response = await self.client.post("/api/profiles/052bx8q98/ask", json=payload, headers={"Origin": ORIGIN})
                self.assertEqual(response.status_code, status)
                self.assertNotIn("private-data", response.text)
                self.assertIn("no-store", response.headers["cache-control"])
            response = await self.client.post("/api/profiles/052bx8q98/ask", content=b"x" * 4097, headers={"Origin": ORIGIN, "Content-Type": "application/json"})
            self.assertEqual(response.status_code, 413)
            async def chunked_body():
                for chunk in (b"x" * 2048, b"x" * 2048, b"x"):
                    yield chunk
            response = await self.client.post("/api/profiles/052bx8q98/ask", content=chunked_body(), headers={"Origin": ORIGIN, "Content-Type": "application/json"})
            self.assertNotIn("content-length", response.request.headers)
            self.assertEqual(response.status_code, 413)
            response = await self.client.post("/api/profiles/052bx8q98/ask", data={"question": "a private question"}, headers={"Origin": ORIGIN})
            self.assertEqual(response.status_code, 415)
            response = await self.client.post("/api/profiles/052bx8q98/ask?q=private-data", json={"question": "a question"}, headers={"Origin": ORIGIN})
            self.assertEqual(response.status_code, 400)
            self.assertNotIn("private-data", response.text)
            lookup.assert_not_awaited()

    async def test_evidence_keeps_public_profile_cache_without_question_cache(self):
        with patch.object(main.shared_profiles, "get_profile", AsyncMock(return_value=PROFILE)) as lookup, patch.object(main, "cached_voices", return_value=None), patch.object(db, "get_cached", side_effect=AssertionError("Question cache must not be read")), patch.object(db, "set_cached", side_effect=AssertionError("Question cache must not be written")):
            response = await self.client.post("/api/profiles/052bx8q98/evidence?lang=en", json={"question": "Where is the university located?"}, headers={"Origin": ORIGIN})
            self.assertEqual(response.status_code, 200)
            self.assertTrue(response.json()["found"])
            self.assertIn("no-store", response.headers["cache-control"])
            lookup.assert_awaited_once_with("052bx8q98", main.PIPELINE_VERSION)


class QuestionAnswerStorageTests(unittest.IsolatedAsyncioTestCase):
    async def test_repeated_question_never_reads_or_writes_shared_cache(self):
        chat_result = ('{"found":true,"answer":"The registry lists Astana.","source_ids":[1]}', "unit-test-model")
        with patch.object(ask.llm, "configured", return_value=True), patch.object(ask.llm, "chat", AsyncMock(return_value=chat_result)) as chat, patch.object(db, "get_cached", side_effect=AssertionError("Question cache must not be read")), patch.object(db, "set_cached", side_effect=AssertionError("Question cache must not be written")):
            first = await ask.answer(PROFILE, None, "Where is the university located?", "en")
            second = await ask.answer(PROFILE, None, "Where is the university located?", "en")
            self.assertTrue(first["found"])
            self.assertEqual(first, second)
            self.assertEqual(chat.await_count, 2)
            self.assertNotIn("from_cache", first)


if __name__ == "__main__":
    unittest.main()
