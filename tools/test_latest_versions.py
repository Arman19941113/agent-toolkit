import io
import runpy
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch


SCRIPT = Path(__file__).resolve().parents[1] / "plugins/personal/skills/update-dev-tools/scripts/latest_versions.py"


class LatestVersionsTests(unittest.TestCase):
    def test_highest_stable_versions_ignore_lts_and_tags(self):
        node = io.BytesIO(b'''[
            {"version":"v27.0.0-alpha.1"},
            {"version":"v26.9.0","lts":"Example"},
            {"version":"v26.10.0","lts":false}
        ]''')
        pnpm = io.BytesIO(b'''{
            "dist-tags":{"latest":"9.0.0"},
            "versions":{"9.0.0":{},"10.0.10":{},"10.0.9":{},"11.0.0-rc.1":{}}
        }''')
        status, output, errors = self.query(node, pnpm)
        self.assertEqual(status, 0)
        self.assertEqual(output, "Node.js 26.10.0\npnpm 10.0.10\n")
        self.assertEqual(errors, "")

    def test_timeout_preserves_other_result(self):
        status, output, errors = self.query(TimeoutError(), io.BytesIO(b'{"versions":{"1.2.3":{}}}'))
        self.assertEqual(status, 1)
        self.assertEqual(output, "pnpm 1.2.3\n")
        self.assertIn("Node.js 查询失败", errors)

    def query(self, node, pnpm):
        output, errors = io.StringIO(), io.StringIO()
        with patch("urllib.request.urlopen", side_effect=[node, pnpm]):
            main = runpy.run_path(str(SCRIPT))["main"]
            with redirect_stdout(output), redirect_stderr(errors):
                status = main()
        return status, output.getvalue(), errors.getvalue()
