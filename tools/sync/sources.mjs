import assert from 'node:assert/strict'
import { lstatSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'

export const sourcesFile = 'tools/sync/sources.json'
export const lockFile = 'tools/sync/sources.lock.json'
export const iconDir = 'tools/sync/icons'

const repoPattern = /^[\w-][\w.-]*\/[\w-][\w.-]*$/
const namePattern = /^[a-z0-9][a-z0-9-]*$/

export function readSources(dir) {
  const text = readFileSync(join(dir, sourcesFile), 'utf8')
  const sources = JSON.parse(text)
  // JSON.parse 会静默覆盖重名的 Skill，需额外检查重复键。
  parse(text, {schema: 'json'})
  assert(sources && typeof sources === 'object' && !Array.isArray(sources), '来源清单必须是 Skill 映射')
  for (const [name, spec] of Object.entries(sources)) {
    assert.match(name, namePattern)
    validateFields(name, spec, ['repo', 'path', 'manual', 'interface', 'nested'])
    const {repo, path} = spec
    assert.match(repo, repoPattern, 'repo 必须为 owner/repository 格式 ' + name)
    assert.equal(typeof path, 'string', '缺少路径 ' + name)
    for (const part of path.split('/')) assert.match(part, /^[\w-][\w.-]*$/)
    if (spec.manual !== undefined) assert.equal(typeof spec.manual, 'boolean', 'manual 必须为布尔值 ' + name)
    if (spec.interface !== undefined) validateInterface(name, spec.interface)
    if (spec.nested !== undefined) {
      assert(spec.nested && typeof spec.nested === 'object' && !Array.isArray(spec.nested), '嵌套 Skill 必须是映射 ' + name)
      for (const [child, config] of Object.entries(spec.nested)) {
        assert.match(child, namePattern)
        validateFields(child, config, ['interface'])
        validateInterface(child, config.interface)
      }
    }
    communityIcon(join(dir, iconDir), name)
  }
  return sources
}

export function groupByRepo(sources) {
  const repos = {}
  for (const [name, spec] of Object.entries(sources)) {
    repos[spec.repo] ??= {}
    repos[spec.repo][name] = spec
  }
  return repos
}

function validateFields(name, config, allowed) {
  assert(config && typeof config === 'object' && !Array.isArray(config), '配置必须是对象 ' + name)
  for (const key of Object.keys(config)) assert(allowed.includes(key), '未知字段 ' + name + '.' + key)
}

function validateInterface(name, label) {
  const fields = ['display_name', 'short_description']
  validateFields(name + '.interface', label, [...fields, 'default_prompt'])
  for (const key of fields) {
    assert(typeof label[key] === 'string' && label[key].trim(), '缺少界面信息 ' + name + '.' + key)
  }
  if (label.default_prompt !== undefined) {
    assert(typeof label.default_prompt === 'string' && label.default_prompt.trim(), '缺少界面信息 ' + name + '.default_prompt')
  }
}

export function communityIcon(icons, name) {
  const file = join(icons, name + '.svg')
  const stat = lstatSync(file, {throwIfNoEntry: false})
  assert(stat, '缺少本地图标 ' + file)
  assert(stat.isFile(), '图标必须是普通文件 ' + file)
  return file
}

// 仅允许锁文件中记录过的受管目录参与替换和删除。
export function managed(records) {
  const paths = new Map()
  for (const [repo, record] of Object.entries(records)) {
    assert.match(repo, repoPattern)
    if (record.license) paths.set('licenses/' + repo, record.license)
    for (const [name, {hash}] of Object.entries(record.skills)) {
      assert.match(name, namePattern)
      assert.match(hash, /^[a-f0-9]{64}$/)
      assert(!paths.has('skills/' + name), '重复的 Skill ' + name)
      paths.set('skills/' + name, hash)
    }
  }
  return paths
}
