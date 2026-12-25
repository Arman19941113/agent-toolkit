import os
import subprocess


def checkout(folder, repo, paths, revision):
    print(f"读取 {repo} @ {revision}", flush=True)
    folder.mkdir(parents=True)

    def git(*args):
        return subprocess.check_output(
            ["git", "-c", "core.hooksPath=/dev/null", *args],
            cwd=folder,
            env={**os.environ, "GIT_TERMINAL_PROMPT": "0"},
            text=True,
        ).strip()

    git("init", "-q")
    git("remote", "add", "origin", f"https://github.com/{repo}.git")
    git("sparse-checkout", "set", "--cone", "--", *paths)
    git("fetch", "-q", "--depth=1", "--filter=blob:none", "origin", revision)
    git("checkout", "-q", "--detach", "FETCH_HEAD")
    return git("rev-parse", "HEAD")
