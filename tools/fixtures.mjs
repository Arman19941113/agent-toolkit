import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { stringify } from 'yaml'

export function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'toolkit-test-'))
  t.after(() => rmSync(dir, {recursive: true, force: true}))
  return dir
}

export function personalSkill(dir, name, implicit) {
  const folder = join(dir, 'plugins/personal/skills', name)
  const icon = './assets/icon.svg'
  const data = {interface: {
    display_name: 'Test', short_description: 'Test skill', default_prompt: 'Use $' + name,
    icon_small: icon, icon_large: icon,
  }}
  if (implicit !== undefined) data.policy = {allow_implicit_invocation: implicit}
  put(folder, 'SKILL.md', skill(name))
  put(folder, 'agents/openai.yaml', stringify(data))
  put(folder, icon, '<svg/>')
  return folder
}

export function skill(name) {
  return '---\nname: ' + name + '\ndescription: Test\n---\nTest\n'
}

export function put(dir, path, text) {
  const file = join(dir, path)
  mkdirSync(dirname(file), {recursive: true})
  writeFileSync(file, text)
}
