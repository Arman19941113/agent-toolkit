import assert from 'node:assert/strict'
import fs, { appendFileSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { parse } from 'yaml'
import { personalSkill, put, skill, tempDir } from '../fixtures.mjs'
import { sync } from './sync.mjs'
import { digest, readJSON, root, validate } from '../validate.mjs'
import { iconDir, lockFile, sourcesFile } from './sources.mjs'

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

test('上游只移动目录时更新锁定路径和提交，保留插件版本并可重现', t => {
  const dir = fixture(t, ['one'])
  sync(dir, {}, upstream)
  const before = digest(join(dir, 'plugins'))
  put(dir, sourcesFile, JSON.stringify({one: {repo: 'user/one', path: 'moved', manual: true}}))
  assert.throws(() => validate(dir), /来源路径已变化 one/)
  const moved = (path, repo, paths) => {
    assert.deepEqual(paths, ['moved'])
    upstream(path, repo)
    fs.renameSync(join(path, 'one'), join(path, 'moved'))
    return 'b'.repeat(40)
  }
  sync(dir, {}, moved)
  const lock = readJSON(join(dir, lockFile))['user/one']
  assert.equal(lock.commit, 'b'.repeat(40))
  assert.equal(lock.skills.one.path, 'moved')
  assert.equal(digest(join(dir, 'plugins')), before)
  validate(dir)
  sync(dir, {locked: true}, (path, repo, paths, ref) => {
    assert.equal(ref, lock.commit)
    return moved(path, repo, paths)
  })
})

test('同步发现嵌套 Skill 与 personal 重名时不写入插件和锁文件', t => {
  const dir = fixture(t, ['one'])
  sync(dir, {}, upstream)
  put(dir, join(iconDir, 'mine.svg'), '<svg/>')
  const before = digest(dir)
  assert.throws(() => sync(dir, {}, (path, repo) => {
    put(path, 'one/nested/SKILL.md', skill('mine'))
    return upstream(path, repo)
  }), /Skill 重名 mine/)
  assert.equal(digest(dir), before)
})

test('同一上游的 Skill 可分别限制手动调用或沿用上游，切换策略可逆', t => {
  const dir = fixture(t, ['one'])
  const sources = readJSON(join(dir, sourcesFile))
  sources.two = {repo: 'user/one', path: 'two', interface: {display_name: 'Two', short_description: 'Second skill'}}
  put(dir, join(iconDir, 'two.svg'), '<svg/>')
  const run = () => {
    const fetched = []
    sync(dir, {}, (path, repo, paths) => {
      fetched.push(repo)
      assert.deepEqual(paths, ['one', 'two'])
      put(path, 'two/SKILL.md', skill('two'))
      return upstream(path, repo)
    })
    assert.deepEqual(fetched, ['user/one'])
    validate(dir)
  }
  const policy = name => join(dir, 'plugins/community/skills', name, 'agents/openai.yaml')
  put(dir, sourcesFile, JSON.stringify(sources))
  run()
  assert.equal(parse(readFileSync(policy('one'), 'utf8')).policy.allow_implicit_invocation, false)
  assert.equal(parse(readFileSync(policy('two'), 'utf8')).policy, undefined)
  assert.equal(parse(readFileSync(policy('two'), 'utf8')).interface.short_description, 'Second skill')
  delete sources.one.manual
  sources.two = {repo: 'user/one', path: 'two', manual: true}
  put(dir, sourcesFile, JSON.stringify(sources))
  assert.throws(() => validate(dir), /openai.yaml|手动调用/)
  run()
  assert.equal(parse(readFileSync(policy('one'), 'utf8')).policy.allow_implicit_invocation, true)
  assert.equal(parse(readFileSync(policy('two'), 'utf8')).policy.allow_implicit_invocation, false)
  assert.equal(readJSON(join(dir, 'plugins/community/plugin.json')).version, '0.1.1')
})

test('一级和嵌套 Skill 使用清单文案与本地图标，保留上游其他界面字段和调用策略', t => {
  const dir = fixture(t, ['one'])
  const sources = readJSON(join(dir, sourcesFile))
  sources.one = {
    repo: 'user/one',
    path: 'one',
    interface: {display_name: 'Local', short_description: 'First skill', default_prompt: '用 $one 开始'},
    nested: {inner: {interface: {display_name: 'Inner', short_description: 'Nested skill', default_prompt: '用 $inner 开始'}}},
  }
  put(dir, sourcesFile, JSON.stringify(sources))
  put(dir, join(iconDir, 'inner.svg'), '<svg id="nested"/>')
  const fetch = (path, repo) => {
    put(path, 'one/assets/icon.svg', '<svg id="upstream"/>')
    put(path, 'one/nested/SKILL.md', skill('inner'))
    put(path, 'one/nested/assets/icon.svg', '<svg id="upstream"/>')
    return upstream(path, repo)
  }
  sync(dir, {}, fetch)
  const main = join(dir, 'plugins/community/skills/one')
  const nested = join(main, 'nested')
  const config = folder => parse(readFileSync(join(folder, 'agents/openai.yaml'), 'utf8'))
  assert.equal(config(main).interface.display_name, 'Local')
  assert.equal(config(main).interface.short_description, 'First skill')
  assert.equal(config(main).interface.default_prompt, '用 $one 开始')
  assert.equal(config(main).interface.brand_color, '#123456')
  assert.equal(config(main).policy.allow_implicit_invocation, true)
  assert.equal(config(nested).interface.display_name, 'Inner')
  assert.equal(config(nested).interface.default_prompt, '用 $inner 开始')
  assert.equal(config(nested).policy, undefined)
  for (const folder of [main, nested]) {
    for (const field of ['icon_small', 'icon_large']) {
      const icon = join(folder, config(folder).interface[field])
      assert.equal(readFileSync(icon, 'utf8'), folder === main ? '<svg/>' : '<svg id="nested"/>')
    }
  }
  sync(dir, {locked: true}, fetch)
  put(dir, join(iconDir, 'inner.svg'), '<svg id="changed"/>')
  assert.throws(() => sync(dir, {locked: true}, fetch), /无法重现/)
  sync(dir, {}, fetch)
  assert.equal(readJSON(join(dir, 'plugins/community/plugin.json')).version, '0.1.1')
  assert.equal(readFileSync(join(nested, config(nested).interface.icon_small), 'utf8'), '<svg id="changed"/>')
})

test('上游缺少界面信息时，来源清单必须提供完整的名称和简介', t => {
  const dir = fixture(t, ['two'])
  const spec = {repo: 'user/two', path: 'two'}
  const save = () => put(dir, sourcesFile, JSON.stringify({two: spec}))
  save()
  assert.throws(() => sync(dir, {}, upstream), /缺少界面信息 two/)
  spec.interface = {display_name: 'Two', short_description: ' '}
  save()
  assert.throws(() => sync(dir, {}, upstream), /two\.short_description/)
  spec.interface.short_description = 'Second skill'
  spec.interface.default_prompt = ' '
  save()
  assert.throws(() => sync(dir, {}, upstream), /two\.default_prompt/)
  spec.interface.default_prompt = '用 $two 开始'
  save()
  sync(dir, {}, upstream)
  spec.interface.display_name = 'Updated'
  save()
  assert.throws(() => sync(dir, {locked: true}, upstream), /无法重现/)
  sync(dir, {}, upstream)
  const yaml = readFileSync(join(dir, 'plugins/community/skills/two/agents/openai.yaml'), 'utf8')
  assert.equal(parse(yaml).interface.display_name, 'Updated')
  assert.equal(readJSON(join(dir, 'plugins/community/plugin.json')).version, '0.1.1')
})

test('手动 Skill 使用清单中的界面信息，上游删除已配置的嵌套 Skill 时停止同步', t => {
  const dir = fixture(t, ['two'])
  const main = {display_name: 'Custom', short_description: 'Main skill'}
  const inner = {display_name: 'Nested', short_description: 'Nested skill'}
  const two = {repo: 'user/two', path: 'two', manual: true, interface: main, nested: {inner: {interface: inner}}}
  put(dir, sourcesFile, JSON.stringify({two}))
  put(dir, join(iconDir, 'inner.svg'), '<svg/>')
  sync(dir, {}, (path, repo) => {
    put(path, 'two/nested/SKILL.md', skill('inner'))
    return upstream(path, repo)
  })
  for (const [folder, label] of [['two', main], ['two/nested', inner]]) {
    const yaml = parse(readFileSync(join(dir, 'plugins/community/skills', folder, 'agents/openai.yaml'), 'utf8'))
    assert.equal(yaml.interface.display_name, label.display_name)
    assert.equal(yaml.interface.short_description, label.short_description)
    assert.equal(yaml.policy.allow_implicit_invocation, false)
  }
  validate(dir)
  const before = digest(dir)
  assert.throws(() => sync(dir, {}, upstream), /嵌套 Skill 配置已失效.*inner/)
  assert.equal(digest(dir), before)
  two.nested.gone = {interface: inner}
  put(dir, sourcesFile, JSON.stringify({two}))
  assert.throws(() => validate(dir), /嵌套 Skill 配置已失效.*gone/)
})

test('一级 Skill 缺少本地图标时，抓取前报错并保留原有内容', t => {
  const dir = fixture(t)
  sync(dir, {}, upstream)
  rmSync(join(dir, iconDir, 'two.svg'))
  const before = digest(dir)
  const missing = /缺少本地图标.*icons\/two\.svg/
  for (const options of [{}, {check: true}, {locked: true}]) {
    assert.throws(() => sync(dir, options, () => assert.fail('不应抓取上游')), missing)
  }
  assert.throws(() => validate(dir), missing)
  assert.equal(digest(dir), before)
})

test('嵌套 Skill 缺少本地图标时不回退到上游，也不写入其他更新', t => {
  const dir = fixture(t)
  const fetch = (path, repo) => {
    if (repo === 'user/two') {
      put(path, 'two/nested/SKILL.md', skill('inner'))
      put(path, 'two/nested/assets/icon.svg', '<svg id="upstream"/>')
    }
    return upstream(path, repo)
  }
  put(dir, join(iconDir, 'inner.svg'), '<svg/>')
  sync(dir, {}, fetch)
  put(dir, join(iconDir, 'one.svg'), '<svg id="changed"/>')
  rmSync(join(dir, iconDir, 'inner.svg'))
  const before = digest(dir)
  const missing = /缺少本地图标.*icons\/inner\.svg/
  assert.throws(() => sync(dir, {}, fetch), missing)
  assert.throws(() => validate(dir), missing)
  assert.equal(digest(dir), before)
})

test('personal 允许不同 Skill 分别使用手动、自动和默认调用策略', t => {
  const dir = fixture(t)
  personalSkill(dir, 'auto', true)
  personalSkill(dir, 'default')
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

test('来源清单按一级 Skill 名称全局排序', () => {
  const names = Object.keys(readJSON(join(root, sourcesFile)))
  assert.deepEqual(names, names.toSorted())
})

test('社区插件收录 MiniMax，保留嵌套 H3，不提供独立入口', () => {
  const mapping = readJSON(join(root, sourcesFile))
  const mmx = mapping['mmx-cli']
  assert.equal(mmx.repo, 'MiniMax-AI/cli')
  assert.equal(mmx.path, 'skill')
  assert.equal(mmx.nested['mmx-h3-video'].interface.display_name, 'MiniMax H3 Video')
  assert(!('mmx-h3-video' in mapping))
  const skills = join(root, 'plugins/community/skills')
  assert(fs.existsSync(join(skills, 'mmx-cli/h3-video/SKILL.md')))
  assert(fs.existsSync(join(skills, 'mmx-cli/h3-video/references/h3-video.md')))
  assert.equal(digest(join(skills, 'mmx-h3-video')), null)
})

test('移除条目只清理对应的受管目录，预览和锁定检查不删除', t => {
  const dir = fixture(t)
  const sources = readJSON(join(dir, sourcesFile))
  sources.extra = {repo: 'user/one', path: 'extra', interface: {display_name: 'Extra', short_description: 'Extra skill'}}
  put(dir, join(iconDir, 'extra.svg'), '<svg/>')
  put(dir, sourcesFile, JSON.stringify(sources))
  sync(dir, {}, (path, repo) => {
    if (repo === 'user/one') put(path, 'extra/SKILL.md', skill('extra'))
    return upstream(path, repo)
  })
  delete sources.extra
  delete sources.two
  put(dir, sourcesFile, JSON.stringify(sources))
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
  const lock = readJSON(join(dir, lockFile))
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
  put(dir, sourcesFile, '{"one":{"repo":"user/one","path":"one"},"one":{"repo":"user/two","path":"two"}}')
  assert.throws(() => sync(dir, {}, upstream), {code: 'DUPLICATE_KEY'})
  for (const invalid of [[], {one: []}, {'user/one': {one: {path: 'one'}}}, {one: {repo: 'user/one', path: '../personal'}}]) {
    put(dir, sourcesFile, JSON.stringify(invalid))
    assert.throws(() => sync(dir, {}, upstream), assert.AssertionError)
    assert.equal(digest(join(dir, 'plugins')), before)
  }
})

test('来源清单在抓取前拒绝字符串路径、无效仓库和各层未知字段', t => {
  const dir = fixture(t, ['one'])
  const label = {display_name: 'One', short_description: 'First skill'}
  for (const [one, error] of [
    ['one', /配置必须是对象 one/],
    [{path: 'one'}, /repo/],
    [{repo: 'user', path: 'one'}, /repo/],
    [{repo: 'user/one', path: 'one', mannual: true}, /未知字段 one\.mannual/],
    [{repo: 'user/one', path: 'one', interface: {...label, title: 'One'}}, /未知字段 one\.interface\.title/],
    [{repo: 'user/one', path: 'one', nested: {inner: {interface: label, manual: true}}}, /未知字段 inner\.manual/],
  ]) {
    put(dir, sourcesFile, JSON.stringify({one}))
    assert.throws(() => sync(dir, {}, () => assert.fail('不应抓取上游')), error)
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
    if (to === join(dir, lockFile) && !from.includes('/backup/')) throw new Error('模拟写入失败')
    rename(from, to)
  })
  assert.throws(() => sync(dir, {}, (path, repo) => {
    put(path, 'one/new.md', 'update')
    return upstream(path, repo)
  }), /模拟写入失败/)
  assert.equal(digest(dir), before)
})

function removeSecondSource(dir) {
  const sources = readJSON(join(dir, sourcesFile))
  delete sources.two
  put(dir, sourcesFile, JSON.stringify(sources))
}

function fixture(t, names = ['one', 'two']) {
  const dir = tempDir(t)
  const plugins = ['personal', 'community'].map(name => {
    put(dir, 'plugins/' + name + '/plugin.json', JSON.stringify({name, version: '0.1.0'}))
    return {name, source: {source: 'local', path: './plugins/' + name}}
  })
  put(dir, '.agents/plugins/marketplace.json', JSON.stringify({name: 'agent-toolkit', plugins}))
  personalSkill(dir, 'mine', false)
  const sources = {}
  for (const name of names) {
    sources[name] = {repo: 'user/' + name, path: name, manual: true}
    put(dir, join(iconDir, name + '.svg'), '<svg/>')
  }
  put(dir, sourcesFile, JSON.stringify(sources))
  return dir
}

function upstream(dir, repo) {
  const name = repo.split('/')[1]
  put(dir, name + '/SKILL.md', skill(name))
  put(dir, 'LICENSE', 'license')
  if (name === 'one') {
    put(dir, 'one/agents/openai.yaml', 'interface:\n  display_name: Original\n  brand_color: "#123456"\npolicy:\n  allow_implicit_invocation: true\n')
    put(dir, 'one/old.md', 'old')
  }
  return 'a'.repeat(40)
}
