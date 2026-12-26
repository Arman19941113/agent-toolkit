import json
import re
import sys
from http.client import HTTPException
from urllib.request import urlopen


def main():
    status = 0
    for name, query in (("Node.js", node_version), ("pnpm", pnpm_version)):
        try:
            print(name, query())
        except (OSError, HTTPException, ValueError, KeyError, TypeError) as error:
            print(f"{name} 查询失败：{error}", file=sys.stderr)
            status = 1
    return status


def node_version():
    releases = fetch("https://nodejs.org/dist/index.json")
    return latest(release["version"].removeprefix("v") for release in releases)


def pnpm_version():
    return latest(fetch("https://registry.npmjs.org/pnpm")["versions"])


def latest(versions):
    stable = (v for v in versions if re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", v))
    result = max(stable, key=lambda v: tuple(map(int, v.split("."))), default=None)
    if result is None:
        raise ValueError("未找到正式版本")
    return result


def fetch(url):
    with urlopen(url, timeout=15) as response:
        return json.load(response)


if __name__ == "__main__":
    sys.exit(main())
