import assert from 'node:assert/strict'
import { readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { parse, stringify } from 'yaml'
import { personalSkill, put, skill, tempDir } from './fixtures.mjs'
import { validatePersonal } from './validate.mjs'

test('Personal 要求英文 kebab-case、目录同名、非空描述和正文', t => {
  const {folder, check} = fixture(t)
  for (const name of ['-mine', 'my--skill', 'mine-']) {
    put(folder, 'SKILL.md', skill(name))
    assert.throws(check, /kebab-case/)
  }
  put(folder, 'SKILL.md', skill('different'))
  assert.throws(check, /目录与名称不一致/)
  put(folder, 'SKILL.md', skill('my-skill').replace('description: Test', 'description: " "'))
  assert.throws(check, /description/)
  put(folder, 'SKILL.md', skill('my-skill').replace('\nTest\n', '\n  '))
  assert.throws(check, /缺少正文/)
  rmSync(join(folder, 'SKILL.md'))
  assert.throws(check, /缺少 SKILL.md/)
})

test('Personal 校验两个 YAML 文件并指出出错的文件', t => {
  const {folder, check} = fixture(t)
  put(folder, 'SKILL.md', '---\nname: [\n---\nTest')
  assert.throws(check, /SKILL\.md.*YAML/)
  put(folder, 'SKILL.md', skill('my-skill'))
  put(folder, 'agents/openai.yaml', 'interface: [')
  assert.throws(check, /openai\.yaml.*YAML/)
  rmSync(join(folder, 'agents/openai.yaml'))
  assert.throws(check, /openai\.yaml/)
})

test('Personal 要求非空界面字段和完整调用标识，不判断文案语言或大小写', t => {
  const {folder, check, ui} = fixture(t)
  const save = fields => put(folder, 'agents/openai.yaml', stringify({interface: {...ui, ...fields}}))
  for (const key of ['display_name', 'short_description', 'default_prompt']) {
    save({[key]: '  '})
    assert.throws(check, new RegExp(key))
  }
  for (const prompt of ['my-skill', '用 $other', '用 $my-skill-extra', '用 $my-skill_2', '用 $$my-skill']) {
    save({default_prompt: prompt})
    assert.throws(check, /default_prompt.*\$my-skill/)
  }
  save({display_name: 'lowercase', short_description: 'English', default_prompt: '用$my-skill。'})
  check()
})

test('Personal 的调用策略可省略，显式设置时必须使用布尔值', t => {
  const {folder, check, ui} = fixture(t)
  check()
  put(folder, 'agents/openai.yaml', stringify({interface: ui, policy: false}))
  assert.throws(check, /policy/)
  put(folder, 'agents/openai.yaml', stringify({interface: ui, policy: {allow_implicit_invocation: 'false'}}))
  assert.throws(check, /allow_implicit_invocation/)
})

test('Personal 检查两个图标路径和文件存在性', t => {
  const {folder, check, ui} = fixture(t)
  for (const key of ['icon_small', 'icon_large']) {
    put(folder, 'agents/openai.yaml', stringify({interface: {...ui, [key]: '../icon.svg'}}))
    assert.throws(check, new RegExp(key))
  }
  put(folder, 'agents/openai.yaml', stringify({interface: ui}))
  rmSync(join(folder, ui.icon_small))
  assert.throws(check, /缺少图标文件.*icon\.svg/)
})

test('翻译 Skill 要求使用原有的 PNG 插画路径', t => {
  const {folder, check, ui} = fixture(t, 'translate')
  assert.throws(check, /icon_small/)
  ui.icon_small = ui.icon_large = './assets/icon.png'
  put(folder, 'agents/openai.yaml', stringify({interface: ui}))
  put(folder, ui.icon_small, Buffer.from('89504e470d0a1a0a', 'hex'))
  check()
})

function fixture(t, name = 'my-skill') {
  const folder = personalSkill(tempDir(t), name)
  const check = () => validatePersonal(dirname(folder), new Set())
  const ui = parse(readFileSync(join(folder, 'agents/openai.yaml'), 'utf8')).interface
  return {folder, check, ui}
}
