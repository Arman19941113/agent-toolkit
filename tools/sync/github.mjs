import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

export function checkout(dir, repo, paths, revision = 'HEAD') {
  console.log('读取 ' + repo + ' @ ' + revision)
  mkdirSync(dir, { recursive: true })
  const git = (...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], {
    cwd: dir, encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  }).trim()
  git('init', '-q')
  git('remote', 'add', 'origin', 'https://github.com/' + repo + '.git')
  git('sparse-checkout', 'set', '--cone', '--', ...paths)
  git('fetch', '-q', '--depth=1', '--filter=blob:none', 'origin', revision)
  git('checkout', '-q', '--detach', 'FETCH_HEAD')
  return git('rev-parse', 'HEAD')
}
