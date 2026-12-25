import re

from common import digest, entries, files, read_json, read_yaml, require
from sync.sources import (
    COMMIT,
    ICON_DIR,
    LOCK_FILE,
    community_icon,
    group_by_repo,
    managed,
    read_sources,
)


def validate(root):
    sources = read_sources(root)
    repos = group_by_repo(sources)
    lock = read_json(root / LOCK_FILE)
    market = read_json(root / ".agents/plugins/marketplace.json")
    require(market["name"] == "agent-toolkit", "市场名称无效")
    plugins = market["plugins"]
    require(sorted(p["name"] for p in plugins) == ["community", "personal"], "插件列表无效")
    require(lock.keys() == repos.keys(), "锁文件与来源清单的仓库不一致")

    names = set()
    count = 0
    for item in plugins:
        name = item["name"]
        source = item["source"]
        require(source == {"source": "local", "path": f"./plugins/{name}"}, f"插件来源无效 {name}")
        plugin = root / source["path"]
        manifest(plugin)
        skills = plugin / "skills"
        if name == "personal":
            count += validate_personal(skills, names)
            continue

        top = [p.name for p in entries(skills)] if skills.exists() else []
        require(top == sorted(sources), "社区 Skill 目录与来源清单不一致")
        count += len(top)
        for repo, specs in repos.items():
            record = lock[repo]
            require(COMMIT.fullmatch(record["commit"]), f"提交号无效 {repo}")
            require(
                record["skills"].keys() == specs.keys(), f"锁定的 Skill 与来源清单不一致 {repo}"
            )
            for skill, spec in specs.items():
                require(record["skills"][skill]["path"] == spec["path"], f"来源路径已变化 {skill}")
                folder = skills / skill
                validate_skill(folder, names, spec, read_skills(folder), root / ICON_DIR)
        for path, expected in managed(lock).items():
            require(digest(plugin / path) == expected, f"本地内容已修改 {path}")

    print(f"校验通过，{len(plugins)} 个插件，{len(names)} 个 Skill，{count} 个一级入口")


def manifest(plugin):
    data = read_json(plugin / "plugin.json")
    require(data["name"] == plugin.name, f"插件名称与目录不一致 {plugin}")
    require(re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", data["version"]), f"版本号无效 {plugin}")
    return data


def validate_personal(skills, names):
    top = entries(skills)
    require(top, "缺少原创 Skill")
    for folder in top:
        dirs = skill_dirs(folder)
        require(folder in dirs, f"缺少 SKILL.md {folder}")
        for path in dirs:
            meta = frontmatter(path, require_body=True)
            name = meta["name"]
            require(
                re.fullmatch(r"[a-z]+(?:-[a-z]+)*", name), f"名称必须使用英文 kebab-case {path}"
            )
            require(name == path.name, f"目录与名称不一致 {path}")
            validate_metadata(path, meta, names)
            validate_personal_interface(path, name)
    return len(top)


def validate_personal_interface(folder, name):
    path = folder / "agents/openai.yaml"
    data = read_yaml(path)
    ui = data.get("interface")
    require(isinstance(ui, dict), f"缺少 interface {path}")
    for key in ("display_name", "short_description", "default_prompt"):
        value = ui.get(key)
        require(isinstance(value, str) and value.strip(), f"缺少 interface.{key} {path}")
    references = re.findall(r"(?<![\w$])\$[\w-]+", ui["default_prompt"], re.ASCII)
    require(f"${name}" in references, f"default_prompt 必须引用 ${name} {path}")
    icon = "./assets/icon.png" if name == "translate" else "./assets/icon.svg"
    for key in ("icon_small", "icon_large"):
        require(ui.get(key) == icon, f"{key} 路径错误 {path}")
    require((folder / icon).is_file(), f"缺少图标文件 {folder / icon}")

    policy = data.get("policy", {})
    require(isinstance(policy, dict), f"policy 必须是映射 {path}")
    if "allow_implicit_invocation" in policy:
        require(
            isinstance(policy["allow_implicit_invocation"], bool),
            f"allow_implicit_invocation 必须为布尔值 {path}",
        )


def validate_skill(folder, names, spec, skills, icons=None):
    require(folder in skills, f"上游缺少 SKILL.md {folder}")
    missing = set(spec.get("nested", {}))
    for path, meta in skills.items():
        name = meta["name"]
        if path == folder:
            require(name == path.name, f"目录与名称不一致 {path}")
        else:
            missing.discard(name)
        if icons:
            community_icon(icons, name)
        validate_metadata(path, meta, names)
        if spec.get("manual"):
            policy = read_yaml(path / "agents/openai.yaml").get("policy")
            require(
                isinstance(policy, dict) and policy.get("allow_implicit_invocation") is False,
                f"必须仅手动调用 {path}",
            )
    require(not missing, f"嵌套 Skill 配置已失效 {folder.name}: {', '.join(sorted(missing))}")


def validate_metadata(folder, meta, names):
    description = meta.get("description")
    require(
        isinstance(description, str) and description.strip(),
        f"缺少 description {folder / 'SKILL.md'}",
    )
    name = meta["name"]
    require(name not in names, f"Skill 重名 {name}")
    names.add(name)


def read_skills(folder):
    return {path: frontmatter(path) for path in skill_dirs(folder)}


def skill_dirs(folder):
    return [path.parent for path in files(folder) if path.name == "SKILL.md"]


def frontmatter(folder, require_body=False):
    path = folder / "SKILL.md"
    text = path.read_text(encoding="utf-8")
    match = re.match(r"---\n(.+?)\n---(?:\n|$)", text, re.DOTALL)
    require(match, f"缺少 YAML 头 {folder}")
    meta = read_yaml(path, match[1])
    name = meta.get("name")
    require(isinstance(name, str) and re.fullmatch(r"[a-z0-9-]+", name), f"name 无效 {path}")
    if require_body:
        require(text[match.end() :].strip(), f"缺少正文 {folder}")
    return meta
