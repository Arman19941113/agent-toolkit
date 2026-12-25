# /// script
# requires-python = ">=3.11"
# dependencies = ["ruamel.yaml==0.18.16"]
# ///

import argparse
import subprocess
import sys
import unittest

from common import ROOT
from sync.update import sync
from validate import validate


def main():
    parser = argparse.ArgumentParser(description="维护 Agent Toolkit 插件市场")
    commands = parser.add_subparsers(dest="command", required=True)
    update = commands.add_parser("sync", help="同步社区 Skill", allow_abbrev=False)
    update.add_argument("--check", action="store_true", help="预览变更，不写入仓库")
    update.add_argument("--locked", action="store_true", help="按锁定提交验证可重现性")
    commands.add_parser("validate", help="校验本地插件、Skill 和锁文件")
    commands.add_parser("test", help="运行维护脚本测试")
    args = parser.parse_args()

    if args.command == "test":
        suite = unittest.defaultTestLoader.discover(str(ROOT / "tools"))
        result = unittest.TextTestRunner(buffer=True).run(suite)
        return 0 if result.wasSuccessful() else 1

    try:
        if args.command == "sync":
            sync(ROOT, check=args.check, locked=args.locked)
        else:
            validate(ROOT)
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        print(error, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
