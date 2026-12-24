import assert from 'node:assert/strict'
import fs, { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { parse } from 'yaml'
import { sync } from '../scripts/sync.mjs'
import { digest, readJSON, validate } from '../scripts/validate.mjs'

test('同步保留原创内容，强制手动策略，按内容更新版本并清除上游已删文件', t => {
  const dir = fixture(t)
  const author = digest(join(dir, 'plugins/personal'))
  sync(dir, {}, upstream)
  const yaml = name => parse(readFileSync(join(dir, 'plugins/community/skills', name, 'agents/openai.yaml'), 'utf8'))
  assert.equal(yaml('one').interface.display_name, 'Original')
  assert.equal(yaml('one').policy.allow_implicit_invocation, false)
  assert.equal(yaml('two').policy.allow_implicit_invocation, false)
  const before = digest(dir)
  sync(dir, {}, (...args) => { upstream(...args); return 'b'.repeat(40) })
  assert.equal(digest(dir), before)
  const update = (path, repo) => {
    upstream(path, repo)
    if (repo === 'user/one') rmSync(join(path, 'one/old.md'))
    return 'c'.repeat(40)
  }
  sync(dir, {check: true}, update)
  assert.equal(digest(dir), before)
  sync(dir, {}, update)
  assert.equal(readJSON(join(dir, 'plugins/community/plugin.json')).version, '0.1.1')
  assert.equal(digest(join(dir, 'plugins/personal')), author)
  assert.equal(digest(join(dir, 'plugins/community/skills/one/old.md')), null)
  sync(dir, {locked: true}, (path, repo, paths, ref) => {
    assert.equal(ref, (repo === 'user/one' ? 'c' : 'a').repeat(40))
    update(path, repo)
    return ref
  })
})

test('同一上游的 Skill 可分别限制手动调用或沿用上游，切换策略可逆', t => {
  const dir = fixture(t, ['one'])
  const sources = readJSON(join(dir, 'sources.json'))
  const skills = sources['user/one']
  skills.two = 'two'
  const run = () => {
    sync(dir, {}, (path, repo, paths) => {
      assert.deepEqual(paths, ['one', 'two'])
      put(path, 'two/SKILL.md', skill('two'))
      return upstream(path, repo)
    })
    validate(dir)
  }
  const policy = name => join(dir, 'plugins/community/skills', name, 'agents/openai.yaml')
  put(dir, 'sources.json', JSON.stringify(sources))
  run()
  assert.equal(parse(readFileSync(policy('one'), 'utf8')).policy.allow_implicit_invocation, false)
  assert(!fs.existsSync(policy('two')))
  skills.one = 'one'
  skills.two = {path: 'two', manual: true}
  put(dir, 'sources.json', JSON.stringify(sources))
  assert.throws(() => validate(dir), /openai.yaml|手动调用/)
  run()
  assert.equal(parse(readFileSync(policy('one'), 'utf8')).policy.allow_implicit_invocation, true)
  assert.equal(parse(readFileSync(policy('two'), 'utf8')).policy.allow_implicit_invocation, false)
  assert.equal(readJSON(join(dir, 'plugins/community/plugin.json')).version, '0.1.1')
})

test('personal 允许不同 Skill 分别使用手动、自动和默认调用策略', t => {
  const dir = fixture(t)
  put(dir, 'plugins/personal/skills/auto/SKILL.md', skill('auto'))
  put(dir, 'plugins/personal/skills/auto/agents/openai.yaml', 'policy:\n  allow_implicit_invocation: true\n')
  put(dir, 'plugins/personal/skills/default/SKILL.md', skill('default'))
  const before = digest(join(dir, 'plugins/personal'))
  sync(dir, {}, upstream)
  validate(dir)
  assert.equal(digest(join(dir, 'plugins/personal')), before)
})

test('后续上游缺文件时不写入先前的更新', t => {
  const dir = fixture(t)
  sync(dir, {}, upstream)
  const before = digest(dir)
  assert.throws(() => sync(dir, {}, (path, repo) => {
    upstream(path, repo)
    if (repo === 'user/one') put(path, 'one/new.md', 'content')
    else rmSync(join(path, 'two/SKILL.md'))
    return 'd'.repeat(40)
  }), /上游缺少/)
  assert.equal(digest(dir), before)
})

test('拒绝覆盖本地修改', t => {
  const dir = fixture(t)
  sync(dir, {}, upstream)
  appendFileSync(join(dir, 'plugins/community/skills/one/SKILL.md'), 'local')
  const before = digest(dir)
  sync(dir, {}, upstream)
  assert.equal(digest(dir), before)
  assert.throws(() => sync(dir, {}, (path, repo) => {
    put(path, 'one/new.md', 'update')
    return upstream(path, repo)
  }), /本地内容已修改/)
  assert.throws(() => sync(dir, {locked: true}, upstream), /本地内容已修改/)
  assert.equal(digest(dir), before)
})

test('社区插件收录 MiniMax，保留嵌套 H3，不提供独立入口', () => {
  const repo = join(import.meta.dirname, '..')
  const mapping = readJSON(join(repo, 'sources.json'))
  assert.equal(mapping['MiniMax-AI/cli']['mmx-cli'], 'skill')
  assert(!Object.values(mapping).some(skills => 'mmx-h3-video' in skills))
  const skills = join(repo, 'plugins/community/skills')
  assert(fs.existsSync(join(skills, 'mmx-cli/h3-video/SKILL.md')))
  assert(fs.existsSync(join(skills, 'mmx-cli/h3-video/references/h3-video.md')))
  assert.equal(digest(join(skills, 'mmx-h3-video')), null)
})

test('移除条目只清理对应的受管目录，预览和锁定检查不删除', t => {
  const dir = fixture(t)
  const sources = readJSON(join(dir, 'sources.json'))
  sources['user/one'].extra = 'extra'
  put(dir, 'sources.json', JSON.stringify(sources))
  sync(dir, {}, (path, repo) => {
    if (repo === 'user/one') put(path, 'extra/SKILL.md', skill('extra'))
    return upstream(path, repo)
  })
  delete sources['user/one'].extra
  delete sources['user/two']
  put(dir, 'sources.json', JSON.stringify(sources))
  put(dir, 'plugins/community/skills/unmanaged/notes.md', 'local')
  const before = digest(dir)
  sync(dir, {check: true}, upstream)
  assert.throws(() => sync(dir, {locked: true}, upstream))
  assert.equal(digest(dir), before)
  sync(dir, {}, upstream)
  const plugin = join(dir, 'plugins/community')
  assert.deepEqual(fs.readdirSync(join(plugin, 'skills')).sort(), ['one', 'unmanaged'])
  assert.equal(readFileSync(join(plugin, 'skills/unmanaged/notes.md'), 'utf8'), 'local')
  assert.deepEqual(fs.readdirSync(join(plugin, 'licenses/user')), ['one'])
  assert.equal(readJSON(join(plugin, 'plugin.json')).version, '0.1.1')
  const lock = readJSON(join(dir, 'sources.lock.json'))
  assert.deepEqual(Object.keys(lock), ['user/one'])
  assert.deepEqual(Object.keys(lock['user/one'].skills), ['one'])
})

test('移除来源时遇到本地修改则停止', t => {
  const dir = fixture(t)
  sync(dir, {}, upstream)
  removeSecondSource(dir)
  put(dir, 'plugins/community/skills/two/notes.md', 'local')
  const before = digest(dir)
  assert.throws(() => sync(dir, {}, upstream), /本地内容已修改/)
  assert.equal(digest(dir), before)
})

test('来源清单格式错误时不清理现有目录', t => {
  const dir = fixture(t)
  sync(dir, {}, upstream)
  const before = digest(join(dir, 'plugins'))
  put(dir, 'sources.json', '{"user/one":{"one":"one"},"user/one":{"two":"two"}}')
  assert.throws(() => sync(dir, {}, upstream), {code: 'DUPLICATE_KEY'})
  for (const invalid of [[], {personal: {}}, {'user/one': []}, {'user/one': {one: '../personal'}}]) {
    put(dir, 'sources.json', JSON.stringify(invalid))
    assert.throws(() => sync(dir, {}, upstream), assert.AssertionError)
    assert.equal(digest(join(dir, 'plugins')), before)
  }
})

test('同步期间不覆盖原创编辑', t => {
  const dir = fixture(t, ['one'])
  sync(dir, {}, upstream)
  sync(dir, {}, (path, repo) => {
    put(dir, 'plugins/personal/skills/mine/notes.md', 'edit')
    put(path, 'one/new.md', 'update')
    return upstream(path, repo)
  })
  assert.equal(readFileSync(join(dir, 'plugins/personal/skills/mine/notes.md'), 'utf8'), 'edit')
  assert.equal(readFileSync(join(dir, 'plugins/community/skills/one/new.md'), 'utf8'), 'update')
})

test('写入锁文件失败时回滚已安装和已移除的目录及版本', t => {
  const dir = fixture(t)
  sync(dir, {}, upstream)
  removeSecondSource(dir)
  const before = digest(dir)
  const rename = fs.renameSync
  t.mock.method(fs, 'renameSync', (from, to) => {
    if (to === join(dir, 'sources.lock.json') && !from.includes('/backup/')) throw new Error('模拟写入失败')
    rename(from, to)
  })
  assert.throws(() => sync(dir, {}, (path, repo) => {
    put(path, 'one/new.md', 'update')
    return upstream(path, repo)
  }), /模拟写入失败/)
  assert.equal(digest(dir), before)
})

function removeSecondSource(dir) {
  const sources = readJSON(join(dir, 'sources.json'))
  delete sources['user/two']
  put(dir, 'sources.json', JSON.stringify(sources))
}

function fixture(t, names = ['one', 'two']) {
  const dir = mkdtempSync(join(tmpdir(), 'toolkit-test-'))
  t.after(() => rmSync(dir, {recursive: true, force: true}))
  const plugins = ['personal', 'community'].map(name => {
    put(dir, 'plugins/' + name + '/plugin.json', JSON.stringify({name, version: '0.1.0'}))
    return {name, source: {source: 'local', path: './plugins/' + name}}
  })
  put(dir, '.agents/plugins/marketplace.json', JSON.stringify({name: 'agent-toolkit', plugins}))
  put(dir, 'plugins/personal/skills/mine/SKILL.md', skill('mine'))
  put(dir, 'plugins/personal/skills/mine/agents/openai.yaml', 'policy:\n  allow_implicit_invocation: false\n')
  const sources = {}
  for (const name of names) sources['user/' + name] = {[name]: {path: name, manual: true}}
  put(dir, 'sources.json', JSON.stringify(sources))
  return dir
}

function upstream(dir, repo) {
  const name = repo.split('/')[1]
  put(dir, name + '/SKILL.md', skill(name))
  put(dir, 'LICENSE', 'license')
  if (name === 'one') {
    put(dir, 'one/agents/openai.yaml', 'interface:\n  display_name: Original\npolicy:\n  allow_implicit_invocation: true\n')
    put(dir, 'one/old.md', 'old')
  }
  return 'a'.repeat(40)
}

function skill(name) {
  return '---\nname: ' + name + '\ndescription: Test\n---\nTest\n'
}

function put(dir, path, text) {
  const file = join(dir, path)
  mkdirSync(dirname(file), {recursive: true})
  writeFileSync(file, text)
}
