import re
from pathlib import Path

from common import read_json, require

SOURCES_FILE = Path("tools/sync/sources.json")
LOCK_FILE = Path("tools/sync/sources.lock.json")
ICON_DIR = Path("tools/sync/icons")

PART = re.compile(r"[\w-][\w.-]*", re.ASCII)
REPO = re.compile(rf"{PART.pattern}/{PART.pattern}", re.ASCII)
NAME = re.compile(r"[a-z0-9][a-z0-9-]*")
COMMIT = re.compile(r"[a-f0-9]{40}")


def read_sources(root):
    sources = read_json(root / SOURCES_FILE)
    require(isinstance(sources, dict), "来源清单必须是 Skill 映射")
    for name, spec in sources.items():
        require(NAME.fullmatch(name), f"Skill 名称无效 {name}")
        validate_fields(name, spec, {"repo", "path", "manual", "interface", "nested"})
        repo = spec.get("repo")
        require(
            isinstance(repo, str) and REPO.fullmatch(repo),
            f"repo 必须为 owner/repository 格式 {name}",
        )
        path = spec.get("path")
        require(isinstance(path, str), f"缺少路径 {name}")
        require(all(PART.fullmatch(p) for p in path.split("/")), f"路径无效 {name} {path}")
        if "manual" in spec:
            require(isinstance(spec["manual"], bool), f"manual 必须为布尔值 {name}")
        if "interface" in spec:
            validate_interface(name, spec["interface"])
        nested = spec.get("nested", {})
        require(isinstance(nested, dict), f"嵌套 Skill 必须是映射 {name}")
        for child, config in nested.items():
            require(NAME.fullmatch(child), f"嵌套 Skill 名称无效 {child}")
            validate_fields(child, config, {"interface"})
            validate_interface(child, config.get("interface"))
        community_icon(root / ICON_DIR, name)
    return sources


def validate_fields(name, config, allowed):
    require(isinstance(config, dict), f"配置必须是对象 {name}")
    for key in config:
        require(key in allowed, f"未知字段 {name}.{key}")


def validate_interface(name, label):
    keys = ["display_name", "short_description"]
    validate_fields(f"{name}.interface", label, {*keys, "default_prompt"})
    if "default_prompt" in label:
        keys.append("default_prompt")
    for key in keys:
        value = label.get(key)
        require(isinstance(value, str) and value.strip(), f"缺少界面信息 {name}.{key}")


def community_icon(icons, name):
    path = icons / f"{name}.svg"
    require(path.exists(), f"缺少本地图标 {path}")
    require(not path.is_symlink() and path.is_file(), f"图标必须是普通文件 {path}")
    return path


def group_by_repo(sources):
    repos = {}
    for name, spec in sources.items():
        repos.setdefault(spec["repo"], {})[name] = spec
    return repos


def managed(records):
    # 仅允许锁文件中记录过的受管目录参与替换和删除。
    paths = {}
    for repo, record in records.items():
        require(REPO.fullmatch(repo), f"锁文件仓库无效 {repo}")
        if record.get("license"):
            paths[Path("licenses") / repo] = record["license"]
        for name, skill in record["skills"].items():
            require(NAME.fullmatch(name), f"锁文件 Skill 名称无效 {name}")
            require(re.fullmatch(r"[a-f0-9]{64}", skill["hash"]), f"锁文件摘要无效 {name}")
            path = Path("skills") / name
            require(path not in paths, f"重复的 Skill {name}")
            paths[path] = skill["hash"]
    return paths
