import unittest

from common import ROOT, read_json, read_yaml
from sync.sources import ICON_DIR
from validate import frontmatter, skill_dirs


class IconTests(unittest.TestCase):
    def test_plugin_and_skill_icons_match_sources(self):
        market = read_json(ROOT / ".agents/plugins/marketplace.json")
        for item in market["plugins"]:
            plugin = ROOT / item["source"]["path"]
            ui = read_json(plugin / "plugin.json")["extensions"]["com.openai"]["interface"]
            self.assertEqual(ui["composerIcon"], ui["logo"], plugin)
            self.read_icon(plugin, ui["logo"])
            for folder in skill_dirs(plugin / "skills"):
                with self.subTest(folder=folder):
                    skill = read_yaml(folder / "agents/openai.yaml")["interface"]
                    icon = skill["icon_small"]
                    self.assertEqual(skill["icon_large"], icon)
                    if item["name"] == "personal" and folder == plugin / "skills/translate":
                        self.assertEqual(icon, "./assets/icon.png")
                        self.assertEqual((folder / icon).read_bytes()[:8], b"\x89PNG\r\n\x1a\n")
                        continue
                    svg = self.read_icon(folder, icon)
                    if item["name"] == "community":
                        original = ROOT / ICON_DIR / (frontmatter(folder)["name"] + ".svg")
                        self.assertEqual(svg, original.read_bytes(), f"图标尚未同步 {folder}")

    def read_icon(self, folder, path):
        self.assertEqual(path, "./assets/icon.svg", folder)
        svg = (folder / path).read_bytes()
        self.assertRegex(svg, rb"^<svg\s", folder)
        return svg
