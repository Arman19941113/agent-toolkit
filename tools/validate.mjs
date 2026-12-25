import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'
import { communityIcon, groupByRepo, iconDir, lockFile, managed, readSources } from './sync/sources.mjs'

export const root = dirname(import.meta.dirname)
export const readJSON = file => JSON.parse(readFileSync(file, 'utf8'))

if (process.argv[1] === fileURLToPath(import.meta.url)) validate(root)

export function validate(dir) {
  const sources = readSources(dir)
  const repos = groupByRepo(sources)
  const lock = readJSON(join(dir, lockFile))
  const market = readJSON(join(dir, '.agents/plugins/marketplace.json'))
  assert.equal(market.name, 'agent-toolkit')
  assert.deepEqual(market.plugins.map(p => p.name).sort(), ['community', 'personal'])
  assert.deepEqual(Object.keys(lock).sort(), Object.keys(repos).sort())

  const names = new Set()
  let count = 0
  for (const {name, source} of market.plugins) {
    assert.deepEqual(source, {source: 'local', path: './plugins/' + name})
    const plugin = join(dir, source.path)
    manifest(plugin)
    const skills = join(plugin, 'skills')
    if (name === 'personal') {
      count += validatePersonal(skills, names)
    } else {
      const top = existsSync(skills) ? entries(skills) : []
      assert.deepEqual(top, Object.keys(sources).sort())
      count += top.length
      for (const [repo, specs] of Object.entries(repos)) {
        assert.match(lock[repo].commit, /^[a-f0-9]{40}$/)
        assert.deepEqual(Object.keys(lock[repo].skills).sort(), Object.keys(specs).sort())
        for (const [item, spec] of Object.entries(specs)) {
          assert.equal(lock[repo].skills[item].path, spec.path, '来源路径已变化 ' + item)
          validateSkill(join(skills, item), names, {spec, icons: join(dir, iconDir)})
        }
      }
      for (const [path, hash] of managed(lock)) {
        assert.equal(digest(join(plugin, path)), hash, '本地内容已修改 ' + path)
      }
    }
  }
  console.log('校验通过，' + market.plugins.length + ' 个插件，' + names.size + ' 个 Skill，' + count + ' 个一级入口')
}

export function manifest(plugin) {
  const data = readJSON(join(plugin, 'plugin.json'))
  assert.equal(data.name, basename(plugin))
  assert.match(data.version, /^\d+\.\d+\.\d+$/)
  return data
}

export function validatePersonal(skills, names) {
  const top = entries(skills)
  assert(top.length, '缺少原创 Skill')
  for (const item of top) {
    const folder = join(skills, item)
    const dirs = skillDirs(folder)
    assert(dirs.includes(folder), '缺少 SKILL.md ' + folder)
    for (const dir of dirs) {
      const meta = frontmatter(dir, {requireBody: true})
      assert.match(meta.name, /^[a-z]+(?:-[a-z]+)*$/, '名称必须使用英文 kebab-case ' + dir)
      assert.equal(meta.name, basename(dir), '目录与名称不一致 ' + dir)
      validateMetadata(dir, meta, names)
      validatePersonalInterface(dir, meta.name)
    }
  }
  return top.length
}

function validatePersonalInterface(dir, name) {
  const file = join(dir, 'agents/openai.yaml')
  const data = readYaml(file)
  const ui = data?.interface
  for (const key of ['display_name', 'short_description', 'default_prompt']) {
    assert(typeof ui?.[key] === 'string' && ui[key].trim(), '缺少 interface.' + key + ' ' + file)
  }
  const token = '$' + name
  const references = ui.default_prompt.match(/(?<![\w$])\$[\w-]+/g)
  assert(references?.includes(token), 'default_prompt 必须引用 ' + token + ' ' + file)
  const icon = name === 'translate' ? './assets/icon.png' : './assets/icon.svg'
  assert.equal(ui.icon_small, icon, 'icon_small 路径错误 ' + file)
  assert.equal(ui.icon_large, icon, 'icon_large 路径错误 ' + file)
  const path = join(dir, icon)
  assert(lstatSync(path, {throwIfNoEntry: false})?.isFile(), '缺少图标文件 ' + path)
  const {policy} = data
  if (policy !== undefined) {
    assert(policy && typeof policy === 'object' && !Array.isArray(policy), 'policy 必须是映射 ' + file)
    if ('allow_implicit_invocation' in policy) {
      assert.equal(typeof policy.allow_implicit_invocation, 'boolean', 'allow_implicit_invocation 必须为布尔值 ' + file)
    }
  }
}

export function validateSkill(folder, names, {spec, skills = readSkills(folder), icons} = {}) {
  assert(skills.has(folder), '上游缺少 SKILL.md ' + folder)
  const missing = new Set(Object.keys(spec?.nested ?? {}))
  for (const [dir, meta] of skills) {
    if (dir === folder) assert.equal(meta.name, basename(dir), '目录与名称不一致 ' + dir)
    else missing.delete(meta.name)
    if (icons) communityIcon(icons, meta.name)
    validateMetadata(dir, meta, names)
    if (spec?.manual) {
      const yaml = readYaml(join(dir, 'agents/openai.yaml'))
      assert.equal(yaml?.policy?.allow_implicit_invocation, false, '必须仅手动调用 ' + dir)
    }
  }
  assert(!missing.size, '嵌套 Skill 配置已失效 ' + basename(folder) + ': ' + [...missing].join(', '))
}

function validateMetadata(dir, meta, names) {
  assert(typeof meta.description === 'string' && meta.description.trim(), '缺少 description ' + join(dir, 'SKILL.md'))
  assert(!names.has(meta.name), 'Skill 重名 ' + meta.name)
  names.add(meta.name)
}

export function readSkills(dir) {
  return new Map(skillDirs(dir).map(folder => [folder, frontmatter(folder)]))
}

export function skillDirs(dir) {
  return files(dir).filter(file => basename(file) === 'SKILL.md').map(file => dirname(join(dir, file)))
}

export function frontmatter(dir, {requireBody = false} = {}) {
  const file = join(dir, 'SKILL.md')
  const text = readFileSync(file, 'utf8')
  const match = text.match(/^---\r?\n([\s\S]+?)\r?\n---(?:\r?\n|$)/)
  assert(match, '缺少 YAML 头 ' + dir)
  const meta = readYaml(file, match[1])
  assert.match(meta?.name, /^[a-z0-9-]+$/, 'name 无效 ' + file)
  if (requireBody) assert(text.slice(match[0].length).trim(), '缺少正文 ' + file)
  return meta
}

function readYaml(file, text = readFileSync(file, 'utf8')) {
  try {
    return parse(text)
  } catch (error) {
    throw new Error(file + ' YAML 解析失败\n' + error.message, {cause: error})
  }
}

export function digest(dir) {
  if (!lstatSync(dir, {throwIfNoEntry: false})) return null
  const hash = createHash('sha256')
  for (const file of files(dir)) {
    const path = join(dir, file)
    const stat = lstatSync(path)
    hash.update(JSON.stringify([file, stat.mode & 0o100, stat.size]))
    hash.update(readFileSync(path))
  }
  return hash.digest('hex')
}

function files(dir) {
  assert(lstatSync(dir).isDirectory(), '目录无效 ' + dir)
  return entries(dir).flatMap(name => {
    const path = join(dir, name)
    const stat = lstatSync(path)
    if (stat.isDirectory()) return files(path).map(file => join(name, file))
    assert(stat.isFile(), '不接受链接或特殊文件 ' + path)
    return [name]
  })
}

function entries(dir) {
  return readdirSync(dir).filter(item => item !== '.DS_Store').sort()
}
