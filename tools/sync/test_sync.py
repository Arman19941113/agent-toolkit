import unittest
from pathlib import Path
from unittest.mock import patch

from common import ROOT, digest, read_json, read_yaml, write_json
from fixtures import TempTestCase, personal_skill, put, skill
from validate import validate

from sync.sources import ICON_DIR, LOCK_FILE, SOURCES_FILE
from sync.update import sync


class SourceTests(unittest.TestCase):
    def test_sources_sorted_by_skill_name(self):
        names = list(read_json(ROOT / SOURCES_FILE))
        self.assertEqual(names, sorted(names))

    def test_minimax_includes_h3_only_as_nested_skill(self):
        sources = read_json(ROOT / SOURCES_FILE)
        mmx = sources["mmx-cli"]
        self.assertEqual(mmx["repo"], "MiniMax-AI/cli")
        self.assertEqual(mmx["path"], "skill")
        self.assertEqual(
            mmx["nested"]["mmx-h3-video"]["interface"]["display_name"], "MiniMax H3 Video"
        )
        self.assertNotIn("mmx-h3-video", sources)
        skills = ROOT / "plugins/community/skills"
        self.assertTrue((skills / "mmx-cli/h3-video/SKILL.md").is_file())
        self.assertTrue((skills / "mmx-cli/h3-video/references/h3-video.md").is_file())
        self.assertIsNone(digest(skills / "mmx-h3-video"))


def upstream(folder, repo, *args):
    name = repo.split("/")[1]
    put(folder / name / "SKILL.md", skill(name))
    put(folder / "LICENSE", "license")
    if name == "one":
        put(
            folder / "one/agents/openai.yaml",
            'interface:\n  display_name: Original\n  brand_color: "#123456"\n'
            "policy:\n  allow_implicit_invocation: true\n",
        )
        put(folder / "one/old.md", "old")
    return "a" * 40


class SyncTests(TempTestCase):
    def fixture(self, *names):
        self.plugins = self.root / "plugins"
        self.community = self.plugins / "community"
        self.skills = self.community / "skills"
        self.icons = self.root / ICON_DIR
        self.lock = self.root / LOCK_FILE
        self.source_file = self.root / SOURCES_FILE
        plugins = []
        for name in ("personal", "community"):
            write_json(self.plugins / name / "plugin.json", {"name": name, "version": "0.1.0"})
            plugins.append(
                {"name": name, "source": {"source": "local", "path": f"./plugins/{name}"}}
            )
        write_json(
            self.root / ".agents/plugins/marketplace.json",
            {"name": "agent-toolkit", "plugins": plugins},
        )
        personal_skill(self.root, "mine", False)
        self.sources = {}
        for name in names or ("one", "two"):
            self.sources[name] = {"repo": f"user/{name}", "path": name, "manual": True}
            put(self.icons / f"{name}.svg", "<svg/>")
        self.save()

    def save(self):
        write_json(self.source_file, self.sources)

    def run_sync(self, fetch=upstream, **options):
        sync(self.root, fetch=fetch, **options)

    def config(self, name):
        return read_yaml(self.skills / name / "agents/openai.yaml")

    def version(self):
        return read_json(self.community / "plugin.json")["version"]

    def test_sync_updates_by_content_preserves_personal_and_removes_stale_files(self):
        self.fixture()
        author = digest(self.plugins / "personal")
        self.run_sync()
        self.assertEqual(self.config("one")["interface"]["display_name"], "Original")
        for name in ("one", "two"):
            self.assertIs(self.config(name)["policy"]["allow_implicit_invocation"], False)
        before = digest(self.root)

        def same_content(*args):
            upstream(*args)
            return "b" * 40

        self.run_sync(same_content)
        self.assertEqual(digest(self.root), before)

        def update(folder, repo, *args):
            upstream(folder, repo)
            if repo == "user/one":
                (folder / "one/old.md").unlink()
            return "c" * 40

        self.run_sync(update, check=True)
        self.assertEqual(digest(self.root), before)
        self.run_sync(update)
        self.assertEqual(self.version(), "0.1.1")
        self.assertEqual(digest(self.plugins / "personal"), author)
        self.assertFalse((self.skills / "one/old.md").exists())

        def replay(folder, repo, paths, ref):
            self.assertEqual(ref, ("c" if repo == "user/one" else "a") * 40)
            update(folder, repo)
            return ref

        self.run_sync(replay, locked=True)

    def test_moved_source_updates_lock_without_version_bump(self):
        self.fixture("one")
        self.run_sync()
        before = digest(self.plugins)
        self.sources["one"]["path"] = "moved"
        self.save()
        self.assertRaisesRegex(ValueError, "来源路径已变化 one", validate, self.root)

        def moved(folder, repo, paths, ref):
            self.assertEqual(paths, ["moved"])
            upstream(folder, repo)
            (folder / "one").rename(folder / "moved")
            return "b" * 40

        self.run_sync(moved)
        lock = read_json(self.lock)["user/one"]
        self.assertEqual(lock["commit"], "b" * 40)
        self.assertEqual(lock["skills"]["one"]["path"], "moved")
        self.assertEqual(digest(self.plugins), before)
        validate(self.root)

        def replay(folder, repo, paths, ref):
            self.assertEqual(ref, lock["commit"])
            return moved(folder, repo, paths, ref)

        self.run_sync(replay, locked=True)

    def test_nested_name_conflict_with_personal_aborts_sync(self):
        self.fixture("one")
        self.run_sync()
        put(self.icons / "mine.svg", "<svg/>")
        before = digest(self.root)

        def conflict(folder, repo, *args):
            put(folder / "one/nested/SKILL.md", skill("mine"))
            return upstream(folder, repo)

        self.assertRaisesRegex(ValueError, "Skill 重名 mine", self.run_sync, conflict)
        self.assertEqual(digest(self.root), before)

    def test_same_repo_fetched_once_with_reversible_per_skill_policy(self):
        self.fixture("one")
        self.sources["two"] = {
            "repo": "user/one",
            "path": "two",
            "interface": {"display_name": "Two", "short_description": "Second skill"},
        }
        put(self.icons / "two.svg", "<svg/>")

        def run():
            fetched = []

            def fetch(folder, repo, paths, ref):
                fetched.append(repo)
                self.assertEqual(paths, ["one", "two"])
                put(folder / "two/SKILL.md", skill("two"))
                return upstream(folder, repo)

            self.run_sync(fetch)
            self.assertEqual(fetched, ["user/one"])
            validate(self.root)

        self.save()
        run()
        self.assertIs(self.config("one")["policy"]["allow_implicit_invocation"], False)
        self.assertNotIn("policy", self.config("two"))
        self.assertEqual(self.config("two")["interface"]["short_description"], "Second skill")
        del self.sources["one"]["manual"]
        self.sources["two"] = {"repo": "user/one", "path": "two", "manual": True}
        self.save()
        self.assertRaisesRegex(ValueError, "手动调用", validate, self.root)
        run()
        self.assertIs(self.config("one")["policy"]["allow_implicit_invocation"], True)
        self.assertIs(self.config("two")["policy"]["allow_implicit_invocation"], False)
        self.assertEqual(self.version(), "0.1.1")

    def test_local_labels_and_icons_keep_other_upstream_fields(self):
        self.fixture("one")
        main = {
            "display_name": "Local",
            "short_description": "First skill",
            "default_prompt": "用 $one 开始",
        }
        inner = {
            "display_name": "Inner",
            "short_description": "Nested skill",
            "default_prompt": "用 $inner 开始",
        }
        self.sources["one"] = {
            "repo": "user/one",
            "path": "one",
            "interface": main,
            "nested": {"inner": {"interface": inner}},
        }
        self.save()
        put(self.icons / "inner.svg", '<svg id="nested"/>')

        def fetch(folder, repo, *args):
            put(folder / "one/assets/icon.svg", '<svg id="upstream"/>')
            put(folder / "one/nested/SKILL.md", skill("inner"))
            put(folder / "one/nested/assets/icon.svg", '<svg id="upstream"/>')
            return upstream(folder, repo)

        self.run_sync(fetch)
        self.assertEqual(self.config("one")["interface"]["brand_color"], "#123456")
        self.assertIs(self.config("one")["policy"]["allow_implicit_invocation"], True)
        self.assertNotIn("policy", self.config("one/nested"))
        for name, label, svg in (
            ("one", main, "<svg/>"),
            ("one/nested", inner, '<svg id="nested"/>'),
        ):
            ui = self.config(name)["interface"]
            for key, value in label.items():
                self.assertEqual(ui[key], value)
            for key in ("icon_small", "icon_large"):
                self.assertEqual((self.skills / name / ui[key]).read_text(), svg)
        self.run_sync(fetch, locked=True)
        put(self.icons / "inner.svg", '<svg id="changed"/>')
        self.assertRaisesRegex(ValueError, "无法重现", self.run_sync, fetch, locked=True)
        self.run_sync(fetch)
        self.assertEqual(self.version(), "0.1.1")
        icon = self.config("one/nested")["interface"]["icon_small"]
        self.assertEqual((self.skills / "one/nested" / icon).read_text(), '<svg id="changed"/>')

    def test_interface_required_when_upstream_has_none(self):
        self.fixture("two")
        spec = self.sources["two"]
        del spec["manual"]
        self.save()
        self.assertRaisesRegex(ValueError, "缺少界面信息 two", self.run_sync)
        spec["interface"] = {"display_name": "Two", "short_description": " "}
        self.save()
        self.assertRaisesRegex(ValueError, r"two\.short_description", self.run_sync)
        spec["interface"].update(short_description="Second skill", default_prompt=" ")
        self.save()
        self.assertRaisesRegex(ValueError, r"two\.default_prompt", self.run_sync)
        spec["interface"]["default_prompt"] = "用 $two 开始"
        self.save()
        self.run_sync()
        spec["interface"]["display_name"] = "Updated"
        self.save()
        self.assertRaisesRegex(ValueError, "无法重现", self.run_sync, locked=True)
        self.run_sync()
        self.assertEqual(self.config("two")["interface"]["display_name"], "Updated")
        self.assertEqual(self.version(), "0.1.1")

    def test_manual_labels_and_missing_configured_nested_skill(self):
        self.fixture("two")
        main = {"display_name": "Custom", "short_description": "Main skill"}
        inner = {"display_name": "Nested", "short_description": "Nested skill"}
        two = self.sources["two"]
        two.update(interface=main, nested={"inner": {"interface": inner}})
        self.save()
        put(self.icons / "inner.svg", "<svg/>")

        def nested(folder, repo, *args):
            put(folder / "two/nested/SKILL.md", skill("inner"))
            return upstream(folder, repo)

        self.run_sync(nested)
        for name, label in (("two", main), ("two/nested", inner)):
            config = self.config(name)
            for key, value in label.items():
                self.assertEqual(config["interface"][key], value)
            self.assertIs(config["policy"]["allow_implicit_invocation"], False)
        validate(self.root)
        before = digest(self.root)
        self.assertRaisesRegex(ValueError, "嵌套 Skill 配置已失效.*inner", self.run_sync)
        self.assertEqual(digest(self.root), before)
        two["nested"]["gone"] = {"interface": inner}
        self.save()
        self.assertRaisesRegex(ValueError, "嵌套 Skill 配置已失效.*gone", validate, self.root)

    def test_missing_top_level_icon_aborts_before_fetch(self):
        self.fixture()
        self.run_sync()
        (self.icons / "two.svg").unlink()
        before = digest(self.root)
        missing = r"缺少本地图标.*icons/two\.svg"
        for options in ({}, {"check": True}, {"locked": True}):
            self.assertRaisesRegex(ValueError, missing, self.run_sync, self.fail, **options)
        self.assertRaisesRegex(ValueError, missing, validate, self.root)
        self.assertEqual(digest(self.root), before)

    def test_missing_nested_icon_does_not_fallback_or_install_other_updates(self):
        self.fixture()

        def nested(folder, repo, *args):
            if repo == "user/two":
                put(folder / "two/nested/SKILL.md", skill("inner"))
                put(folder / "two/nested/assets/icon.svg", '<svg id="upstream"/>')
            return upstream(folder, repo)

        put(self.icons / "inner.svg", "<svg/>")
        self.run_sync(nested)
        put(self.icons / "one.svg", '<svg id="changed"/>')
        (self.icons / "inner.svg").unlink()
        before = digest(self.root)
        missing = r"缺少本地图标.*icons/inner\.svg"
        self.assertRaisesRegex(ValueError, missing, self.run_sync, nested)
        self.assertRaisesRegex(ValueError, missing, validate, self.root)
        self.assertEqual(digest(self.root), before)

    def test_personal_accepts_manual_auto_and_default_policies(self):
        self.fixture()
        personal_skill(self.root, "auto", True)
        personal_skill(self.root, "default")
        before = digest(self.plugins / "personal")
        self.run_sync()
        validate(self.root)
        self.assertEqual(digest(self.plugins / "personal"), before)

    def test_later_missing_file_prevents_earlier_updates(self):
        self.fixture()
        self.run_sync()
        before = digest(self.root)

        def incomplete(folder, repo, *args):
            upstream(folder, repo)
            if repo == "user/one":
                put(folder / "one/new.md", "content")
            else:
                (folder / "two/SKILL.md").unlink()
            return "d" * 40

        self.assertRaisesRegex(ValueError, "上游缺少", self.run_sync, incomplete)
        self.assertEqual(digest(self.root), before)

    def test_preserve_local_changes(self):
        self.fixture()
        self.run_sync()
        with (self.skills / "one/SKILL.md").open("a") as stream:
            stream.write("local")
        before = digest(self.root)
        self.run_sync()
        self.assertEqual(digest(self.root), before)

        def changed(folder, repo, *args):
            put(folder / "one/new.md", "update")
            return upstream(folder, repo)

        self.assertRaisesRegex(ValueError, "本地内容已修改", self.run_sync, changed)
        self.assertRaisesRegex(ValueError, "本地内容已修改", self.run_sync, locked=True)
        self.assertEqual(digest(self.root), before)

    def test_remove_only_managed_paths_and_preserve_preview(self):
        self.fixture()
        self.sources["extra"] = {
            "repo": "user/one",
            "path": "extra",
            "interface": {"display_name": "Extra", "short_description": "Extra skill"},
        }
        put(self.icons / "extra.svg", "<svg/>")
        self.save()

        def extra(folder, repo, *args):
            if repo == "user/one":
                put(folder / "extra/SKILL.md", skill("extra"))
            return upstream(folder, repo)

        self.run_sync(extra)
        del self.sources["extra"], self.sources["two"]
        self.save()
        notes = self.skills / "unmanaged/notes.md"
        put(notes, "local")
        before = digest(self.root)
        self.run_sync(check=True)
        self.assertRaisesRegex(ValueError, "无法重现", self.run_sync, locked=True)
        self.assertEqual(digest(self.root), before)
        self.run_sync()
        self.assertEqual(sorted(p.name for p in self.skills.iterdir()), ["one", "unmanaged"])
        self.assertEqual(notes.read_text(), "local")
        self.assertEqual([p.name for p in (self.community / "licenses/user").iterdir()], ["one"])
        self.assertEqual(self.version(), "0.1.1")
        lock = read_json(self.lock)
        self.assertEqual(list(lock), ["user/one"])
        self.assertEqual(list(lock["user/one"]["skills"]), ["one"])

    def test_remove_source_with_local_edits_aborts(self):
        self.fixture()
        self.run_sync()
        del self.sources["two"]
        self.save()
        put(self.skills / "two/notes.md", "local")
        before = digest(self.root)
        self.assertRaisesRegex(ValueError, "本地内容已修改", self.run_sync)
        self.assertEqual(digest(self.root), before)

    def test_invalid_sources_do_not_delete_existing_files(self):
        self.fixture()
        self.run_sync()
        before = digest(self.plugins)
        put(
            self.source_file,
            '{"one":{"repo":"user/one","path":"one"},"one":{"repo":"user/two","path":"two"}}',
        )
        self.assertRaisesRegex(ValueError, "重复键 one", self.run_sync)
        self.assertEqual(digest(self.plugins), before)
        for invalid in (
            [],
            {"one": []},
            {"user/one": {"one": {"path": "one"}}},
            {"one": {"repo": "user/one", "path": "../personal"}},
        ):
            write_json(self.source_file, invalid)
            self.assertRaises(ValueError, self.run_sync)
            self.assertEqual(digest(self.plugins), before)

    def test_invalid_repo_and_unknown_fields_abort_before_fetch(self):
        self.fixture("one")
        label = {"display_name": "One", "short_description": "First skill"}
        spec = {"repo": "user/one", "path": "one"}
        nested = {"inner": {"interface": label, "manual": True}}
        for one, error in (
            ("one", "配置必须是对象 one"),
            ({"path": "one"}, "repo"),
            ({"repo": "user", "path": "one"}, "repo"),
            ({**spec, "mannual": True}, r"未知字段 one\.mannual"),
            ({**spec, "interface": {**label, "title": "One"}}, r"未知字段 one\.interface\.title"),
            ({**spec, "nested": nested}, r"未知字段 inner\.manual"),
        ):
            write_json(self.source_file, {"one": one})
            self.assertRaisesRegex(ValueError, error, self.run_sync, self.fail)

    def test_personal_edits_during_sync_survive(self):
        self.fixture("one")
        self.run_sync()
        notes = self.plugins / "personal/skills/mine/notes.md"

        def edit(folder, repo, *args):
            put(notes, "edit")
            put(folder / "one/new.md", "update")
            return upstream(folder, repo)

        self.run_sync(edit)
        self.assertEqual(notes.read_text(), "edit")
        self.assertEqual((self.skills / "one/new.md").read_text(), "update")

    def test_lock_write_failure_rolls_back_installs_removals_and_version(self):
        self.fixture()
        self.run_sync()
        del self.sources["two"]
        self.save()
        before = digest(self.root)
        rename = Path.rename

        def fail_lock_write(src, dest):
            if dest == self.lock and "backup" not in src.parts:
                raise OSError("模拟写入失败")
            return rename(src, dest)

        def changed(folder, repo, *args):
            put(folder / "one/new.md", "update")
            return upstream(folder, repo)

        with patch.object(Path, "rename", fail_lock_write):
            self.assertRaisesRegex(OSError, "模拟写入失败", self.run_sync, changed)
        self.assertEqual(digest(self.root), before)

    def test_digest_matches_original_lock_format(self):
        # 旧版输出覆盖 UTF-16 排序、UTF-8 字节数、子目录、执行位和忽略文件。
        put(self.root / ".DS_Store", "ignored")
        put(self.root / "\ue000.txt", "x")
        put(self.root / "😀.txt", "x")
        script = self.root / "子目录/脚本.sh"
        put(script, "echo 你好\n")
        script.chmod(0o755)
        self.assertEqual(
            digest(self.root), "ac11ace7874d54308e5e55ba8f8a25195bcd1ab19313a20d3f4b098ad4edaede"
        )

    def test_yaml_preserves_quotes_comments_and_long_prompts(self):
        self.fixture("one")
        prompt = "用 $one " + "生成说明 " * 30 + "并保存。"
        self.sources["one"]["interface"] = {
            "display_name": "New",
            "short_description": "First",
            "default_prompt": prompt,
        }
        self.save()

        def quoted(folder, repo, *args):
            commit = upstream(folder, repo)
            put(folder / "one/agents/openai.yaml", 'interface:\n  display_name: "Old" # 保留注释\n')
            return commit

        self.run_sync(quoted)
        text = (self.skills / "one/agents/openai.yaml").read_text()
        self.assertIn('display_name: "New" # 保留注释', text)
        self.assertIn(f"default_prompt: {prompt}\n", text)
        self.run_sync(quoted, locked=True)

    def test_reject_upstream_and_destination_symlinks_before_writes(self):
        self.fixture("one")
        outside = self.root / "outside"
        put(outside / "icon.svg", "original")

        def linked(folder, repo, *args):
            commit = upstream(folder, repo)
            (folder / "one/assets").symlink_to(outside, target_is_directory=True)
            return commit

        self.assertRaisesRegex(ValueError, "不接受链接", self.run_sync, linked)
        self.skills.symlink_to(outside, target_is_directory=True)
        self.assertRaisesRegex(ValueError, "拒绝写入链接", self.run_sync)
        self.assertEqual((outside / "icon.svg").read_text(), "original")
        self.assertFalse((outside / "one").exists())
        self.assertFalse(self.lock.exists())
