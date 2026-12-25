import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from common import write_yaml


class TempTestCase(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(TemporaryDirectory(prefix="toolkit-test-")))


def personal_skill(root, name, implicit=None):
    folder = root / "plugins/personal/skills" / name
    icon = "./assets/icon.svg"
    data = {
        "interface": {
            "display_name": "Test",
            "short_description": "Test skill",
            "default_prompt": f"Use ${name}",
            "icon_small": icon,
            "icon_large": icon,
        }
    }
    if implicit is not None:
        data["policy"] = {"allow_implicit_invocation": implicit}
    put(folder / "SKILL.md", skill(name))
    write_yaml(folder / "agents/openai.yaml", data)
    put(folder / icon, "<svg/>")
    return folder


def skill(name):
    return f"---\nname: {name}\ndescription: Test\n---\nTest\n"


def put(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
