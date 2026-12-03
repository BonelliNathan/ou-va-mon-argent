import time, unittest
from connectors import ratelimit as rl


class H(dict):
    def get(self, k, d=None):
        return super().get(k, d)


class RateLimitTests(unittest.TestCase):
    def test_interval_enforced(self):
        url = "https://exemple-test.invalid/x"
        rl._CFG["exemple-test.invalid"] = {"min_interval_s": 0.2}
        t = time.monotonic()
        for _ in range(3):
            rl.wait(url)
        self.assertGreaterEqual(time.monotonic() - t, 0.38)

    def test_penalize_slows_host(self):
        url = "https://penal-test.invalid/x"
        rl._CFG["penal-test.invalid"] = {"min_interval_s": 0.1}
        rl.wait(url)
        w = rl.penalize(url, None)
        self.assertGreater(w, 0.1)
        self.assertGreater(rl._INTERVAL["penal-test.invalid"], 0.1)

    def test_quota_reserve_stops(self):
        url = "https://quota-test.invalid/x"
        rl._CFG["quota-test.invalid"] = {"quota_reserve": 100}
        with self.assertRaises(rl.QuotaExceeded):
            rl.observe(url, H({"X-RateLimit-Remaining": "50", "X-RateLimit-Limit": "1000"}))

    def test_env_override(self):
        import os
        os.environ["CONNECTORS_MIN_INTERVAL_ENV_TEST_INVALID"] = "1.5"
        self.assertEqual(rl.base_interval("env-test.invalid"), 1.5)


if __name__ == "__main__":
    unittest.main()
