import re
import shutil
import stat
import sys
from contextlib import ExitStack
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory

from common import digest, read_json, read_yaml, require, write_json, write_yaml
from ruamel.yaml.comments import CommentedMap
from validate import manifest, read_skills, validate_personal, validate_skill

from sync.github import checkout
from sync.sources import (
    COMMIT,
    ICON_DIR,
    LOCK_FILE,
    community_icon,
    group_by_repo,
    managed,
    read_sources,
)

COMMUNITY = Path("plugins/community")


@dataclass
class Change:
    path: Path
    expected: str | dict | None
    remove: bool = False


def sync(root, *, check=False, locked=False, fetch=checkout):
    sources = read_sources(root)
    data = manifest(root / COMMUNITY)
    lock_path = root / LOCK_FILE
    has_lock = lock_path.exists()
    previous = read_json(lock_path) if has_lock else {}
    before = managed(previous)

    # 正式写入时在同一文件系统暂存，确保可以通过重命名安装和回滚。
    with TemporaryDirectory(prefix=".sync-", dir=None if check else root) as folder:
        temp = Path(folder)
        lock = stage_sources(root, temp, sources, previous, locked, fetch)
        require(not locked or lock == previous, "无法重现锁定内容")
        after = managed(lock)
        changes = []
        for path in before | after:
            relative = COMMUNITY / path
            if locked:
                require(digest(root / relative) == before[path], f"本地内容已修改 {relative}")
            if before.get(path) != after.get(path):
                changes.append(Change(relative, before.get(path), path not in after))

        if changes and has_lock:
            path = COMMUNITY / "plugin.json"
            prefix, patch = data["version"].rsplit(".", 1)
            write_json(temp / path, {**data, "version": f"{prefix}.{int(patch) + 1}"})
            changes.append(Change(path, data))
        if lock != previous:
            write_json(temp / LOCK_FILE, lock)
            changes.append(Change(LOCK_FILE, previous))
        if not changes:
            print("无需更新")
            return

        require(read_sources(root) == sources, "同步期间来源清单已变化")
        verify_changes(root, changes, check)
        if not check:
            install(root, temp, changes)
            print("同步完成")


def stage_sources(root, temp, sources, previous, locked, fetch):
    names = set()
    records = {}
    icons = root / ICON_DIR
    for repo, skills in group_by_repo(sources).items():
        old = previous.get(repo, {})
        ref = old.get("commit", "") if locked else "HEAD"
        if locked:
            require(COMMIT.fullmatch(ref), f"缺少有效的锁定提交 {repo}")
        upstream = temp / "github" / repo
        commit = fetch(upstream, repo, [s["path"] for s in skills.values()], ref)
        require(COMMIT.fullmatch(commit), f"提交号无效 {repo}")
        record = stage_repo(temp / COMMUNITY, upstream, repo, skills, names, icons)
        require(not old.get("license") or record["license"], f"上游许可证消失 {repo}")
        # 仅当路径和内容均未变化时保留旧提交，确保路径移动后仍可重现。
        unchanged = (
            old.get("license") == record["license"] and old.get("skills") == record["skills"]
        )
        records[repo] = old if unchanged else {"commit": commit, **record}
    validate_personal(root / "plugins/personal/skills", names)
    return records


def stage_repo(base, upstream, repo, skills, names, icons):
    records = {}
    for name, spec in skills.items():
        src = upstream
        for part in spec["path"].split("/"):
            src = src / part
            require(stat.S_ISDIR(src.lstat().st_mode), f"上游路径无效 {src}")
        dest = base / "skills" / name
        # 复制时不跟随链接。read_skills 会在写入配置前检查整棵目录树。
        shutil.copytree(src, dest, symlinks=True)
        entries = read_skills(dest)
        for folder, meta in entries.items():
            config = spec if folder == dest else spec.get("nested", {}).get(meta["name"], {})
            configure_skill(
                folder, meta["name"], config.get("interface"), spec.get("manual"), icons
            )
        validate_skill(dest, names, spec, entries)
        records[name] = {"path": spec["path"], "hash": digest(dest)}

    licenses = base / "licenses" / repo
    for path in upstream.iterdir():
        if re.fullmatch(r"(licen[cs]e|notice)(\..+)?", path.name, re.IGNORECASE):
            require(stat.S_ISREG(path.lstat().st_mode), f"许可证必须是普通文件 {path}")
            licenses.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, licenses / path.name)
    license_hash = digest(licenses)
    if not license_hash:
        print(f"未找到独立的上游许可证文件，需核对 {repo}", file=sys.stderr)
    return {"skills": records, "license": license_hash}


def configure_skill(folder, name, label, manual, icons):
    icon = community_icon(icons, name)
    path = folder / "agents/openai.yaml"
    data = read_yaml(path) if path.exists() else CommentedMap()
    data.fa.set_block_style()
    if not label and "interface" not in data:
        require(manual, f"缺少界面信息 {name}")
        title = re.sub(r"(^|-)\w", lambda m: m[0].upper(), folder.name).replace("-", " ")
        label = {"display_name": title, "short_description": f"{title} · 仅手动调用"}
    ui = data.setdefault("interface", {})
    require(isinstance(ui, dict), f"interface 必须是映射 {path}")
    for key, value in (label or {}).items():
        ui[key] = value
    asset = "./assets/icon.svg"
    (folder / "assets").mkdir(exist_ok=True)
    shutil.copy2(icon, folder / asset)
    ui["icon_small"] = ui["icon_large"] = asset
    if manual:
        policy = data.setdefault("policy", {})
        require(isinstance(policy, dict), f"policy 必须是映射 {path}")
        policy["allow_implicit_invocation"] = False
    write_yaml(path, data)


def verify_changes(root, changes, check):
    for change in changes:
        dest = root
        for part in change.path.parts:
            dest = dest / part
            require(not dest.is_symlink(), f"拒绝写入链接 {dest}")
        if isinstance(change.expected, dict):
            current = read_json(dest) if dest.exists() else {}
            require(current == change.expected, f"同步期间文件已变化 {change.path}")
        else:
            require(digest(dest) == change.expected, f"本地内容已修改 {change.path}")
        print("预览" if check else "计划", "删除" if change.remove else "更新", change.path)


def install(root, temp, changes):
    with ExitStack() as rollback:
        for change in changes:
            dest = root / change.path
            backup = temp / "backup" / change.path
            staged = temp / change.path
            if dest.exists():
                backup.parent.mkdir(parents=True, exist_ok=True)
                dest.rename(backup)
                rollback.callback(backup.rename, dest)
            if not change.remove:
                dest.parent.mkdir(parents=True, exist_ok=True)
                staged.rename(dest)
                rollback.callback(dest.rename, staged)
        rollback.pop_all()
