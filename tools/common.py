import hashlib
import json
import stat
from pathlib import Path

from ruamel.yaml import YAML
from ruamel.yaml.error import YAMLError

ROOT = Path(__file__).resolve().parents[1]


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_json(path):
    def unique_keys(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, f"{path} 存在重复键 {key}")
            result[key] = value
        return result

    def invalid_number(value):
        raise ValueError(f"{path} JSON 数字无效 {value}")

    return json.loads(
        path.read_text(encoding="utf-8"),
        object_pairs_hook=unique_keys,
        parse_constant=invalid_number,
    )


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def read_yaml(path, text=None):
    yaml = YAML(typ="rt")
    yaml.preserve_quotes = True
    try:
        data = yaml.load(path.read_text(encoding="utf-8") if text is None else text)
    except YAMLError as error:
        raise ValueError(f"{path} YAML 解析失败\n{error}") from error
    require(isinstance(data, dict), f"{path} YAML 必须是映射")
    return data


def write_yaml(path, data):
    yaml = YAML(typ="rt")
    yaml.width = 4096
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as stream:
        yaml.dump(data, stream)


def digest(folder):
    if not folder.exists() and not folder.is_symlink():
        return None
    result = hashlib.sha256()
    for path in files(folder):
        info = path.lstat()
        # 保持旧锁文件的字节格式，包含相对路径、所有者执行位和文件大小。
        header = [path.relative_to(folder).as_posix(), info.st_mode & 0o100, info.st_size]
        result.update(json.dumps(header, ensure_ascii=False, separators=(",", ":")).encode())
        result.update(path.read_bytes())
    return result.hexdigest()


def files(folder):
    require(stat.S_ISDIR(folder.lstat().st_mode), f"目录无效 {folder}")
    for path in entries(folder):
        mode = path.lstat().st_mode
        if stat.S_ISDIR(mode):
            yield from files(path)
        else:
            require(stat.S_ISREG(mode), f"不接受链接或特殊文件 {path}")
            yield path


def entries(folder):
    # 旧版按 UTF-16 码元排序，非 BMP 文件名也要得到相同的摘要。
    return sorted(
        (p for p in folder.iterdir() if p.name != ".DS_Store"),
        key=lambda p: p.name.encode("utf-16-be"),
    )
