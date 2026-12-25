from common import read_yaml, write_yaml
from fixtures import TempTestCase, personal_skill, put, skill
from validate import validate_personal


class PersonalTests(TempTestCase):
    def fixture(self, name="my-skill"):
        self.folder = personal_skill(self.root, name)
        self.md = self.folder / "SKILL.md"
        self.config = self.folder / "agents/openai.yaml"
        self.ui = read_yaml(self.config)["interface"]

    def check(self):
        validate_personal(self.folder.parent, set())

    def test_name_description_and_body(self):
        self.fixture()
        for name in ("-mine", "my--skill", "mine-"):
            put(self.md, skill(name))
            self.assertRaisesRegex(ValueError, "kebab-case", self.check)
        put(self.md, skill("different"))
        self.assertRaisesRegex(ValueError, "目录与名称不一致", self.check)
        put(self.md, skill("my-skill").replace("description: Test", 'description: " "'))
        self.assertRaisesRegex(ValueError, "description", self.check)
        put(self.md, skill("my-skill").replace("\nTest\n", "\n  "))
        self.assertRaisesRegex(ValueError, "缺少正文", self.check)
        self.md.unlink()
        self.assertRaisesRegex(ValueError, r"缺少 SKILL\.md", self.check)

    def test_yaml_errors_identify_file(self):
        self.fixture()
        put(self.md, "---\nname: [\n---\nTest")
        self.assertRaisesRegex(ValueError, r"SKILL\.md.*YAML", self.check)
        put(self.md, skill("my-skill"))
        put(self.config, "interface: [")
        self.assertRaisesRegex(ValueError, r"openai\.yaml.*YAML", self.check)
        self.config.unlink()
        self.assertRaisesRegex(FileNotFoundError, r"openai\.yaml", self.check)

    def test_interface_and_exact_skill_token(self):
        self.fixture()

        def save(**fields):
            write_yaml(self.config, {"interface": {**self.ui, **fields}})

        for key in ("display_name", "short_description", "default_prompt"):
            save(**{key: "  "})
            self.assertRaisesRegex(ValueError, key, self.check)
        for prompt in (
            "my-skill",
            "用 $other",
            "用 $my-skill-extra",
            "用 $my-skill_2",
            "用 $$my-skill",
        ):
            save(default_prompt=prompt)
            self.assertRaisesRegex(ValueError, r"default_prompt.*\$my-skill", self.check)
        save(display_name="lowercase", short_description="English", default_prompt="用$my-skill。")
        self.check()

    def test_optional_boolean_policy(self):
        self.fixture()
        self.check()
        write_yaml(self.config, {"interface": self.ui, "policy": False})
        self.assertRaisesRegex(ValueError, "policy", self.check)
        for invalid in ("false", 0):
            write_yaml(
                self.config,
                {"interface": self.ui, "policy": {"allow_implicit_invocation": invalid}},
            )
            self.assertRaisesRegex(ValueError, "allow_implicit_invocation", self.check)

    def test_icon_paths_and_file(self):
        self.fixture()
        for key in ("icon_small", "icon_large"):
            write_yaml(self.config, {"interface": {**self.ui, key: "../icon.svg"}})
            self.assertRaisesRegex(ValueError, key, self.check)
        write_yaml(self.config, {"interface": self.ui})
        (self.folder / self.ui["icon_small"]).unlink()
        self.assertRaisesRegex(ValueError, r"缺少图标文件.*icon\.svg", self.check)

    def test_translate_uses_png(self):
        self.fixture("translate")
        self.assertRaisesRegex(ValueError, "icon_small", self.check)
        self.ui["icon_small"] = self.ui["icon_large"] = "./assets/icon.png"
        write_yaml(self.config, {"interface": self.ui})
        (self.folder / self.ui["icon_small"]).write_bytes(b"\x89PNG\r\n\x1a\n")
        self.check()
