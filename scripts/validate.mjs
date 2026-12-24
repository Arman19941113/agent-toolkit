import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

export const root = dirname(import.meta.dirname)
export const readJSON = file => JSON.parse(readFileSync(file, 'utf8'))

const repoPattern = /^[\w-][\w.-]*\/[\w-][\w.-]*$/
const namePattern = /^[a-z0-9][a-z0-9-]*$/

if (process.argv[1] === fileURLToPath(import.meta.url)) validate(root)

export function validate(dir) {
  const sources = readSources(dir)
  const lock = readJSON(join(dir, 'sources.lock.json'))
  const market = readJSON(join(dir, '.agents/plugins/marketplace.json'))
  assert.equal(market.name, 'agent-toolkit')
  assert.deepEqual(market.plugins.map(p => p.name).sort(), ['community', 'personal'])
  assert.deepEqual(Object.keys(lock).sort(), Object.keys(sources).sort())

  const names = new Set()
  let count = 0
  for (const {name, source} of market.plugins) {
    assert.deepEqual(source, {source: 'local', path: './plugins/' + name})
    const plugin = join(dir, source.path)
    manifest(plugin)
    const skills = join(plugin, 'skills')
    const top = existsSync(skills) ? entries(skills) : []
    if (name === 'personal') {
      assert(top.length, '缺少原创 Skill')
      for (const item of top) validateSkill(join(skills, item), false, names)
    } else {
      assert.deepEqual(top, Object.values(sources).flatMap(Object.keys).sort())
      for (const [repo, specs] of Object.entries(sources)) {
        assert.match(lock[repo].commit, /^[a-f0-9]{40}$/)
        assert.deepEqual(Object.keys(lock[repo].skills).sort(), Object.keys(specs).sort())
        for (const [item, spec] of Object.entries(specs)) {
          validateSkill(join(skills, item), spec.manual, names)
        }
      }
      for (const [path, hash] of managed(lock)) {
        assert.equal(digest(join(plugin, path)), hash, '本地内容已修改 ' + path)
      }
    }
    count += top.length
  }
  console.log('校验通过，' + market.plugins.length + ' 个插件，' + names.size + ' 个 Skill，' + count + ' 个一级入口')
}

export function manifest(plugin) {
  const data = readJSON(join(plugin, 'plugin.json'))
  assert.equal(data.name, basename(plugin))
  assert.match(data.version, /^\d+\.\d+\.\d+$/)
  return data
}

export function validateSkill(folder, manual, names, dirs = skillDirs(folder)) {
  assert(dirs.includes(folder), '上游缺少 SKILL.md ' + folder)
  for (const dir of dirs) {
    const meta = frontmatter(dir)
    if (dir === folder) assert.equal(meta.name, basename(dir), '目录与名称不一致 ' + dir)
    assert.match(meta.name, /^[a-z0-9-]+$/)
    assert(typeof meta.description === 'string' && meta.description.trim(), '缺少描述 ' + dir)
    assert(!names.has(meta.name), 'Skill 重名 ' + meta.name)
    names.add(meta.name)
    if (manual) {
      const yaml = parse(readFileSync(join(dir, 'agents/openai.yaml'), 'utf8'))
      assert.equal(yaml?.policy?.allow_implicit_invocation, false, '必须仅手动调用 ' + dir)
    }
  }
}

export function skillPath(spec) {
  return typeof spec === 'string' ? spec : spec.path
}

export function readSources(dir) {
  const text = readFileSync(join(dir, 'sources.json'), 'utf8')
  const sources = JSON.parse(text)
  // JSON.parse 会静默覆盖重复键，可能把同一仓库的其他 Skill 误判为已移除。
  parse(text, {schema: 'json'})
  assert(sources && typeof sources === 'object' && !Array.isArray(sources), '来源清单必须是仓库映射')
  for (const [repo, skills] of Object.entries(sources)) {
    assert.match(repo, repoPattern)
    assert(skills && typeof skills === 'object' && !Array.isArray(skills), '缺少 Skill 映射 ' + repo)
    for (const [name, spec] of Object.entries(skills)) {
      assert.match(name, namePattern)
      if (typeof spec !== 'string') {
        assert.equal(typeof spec?.manual, 'boolean', 'manual 必须为布尔值 ' + name)
      }
      const path = skillPath(spec)
      assert.equal(typeof path, 'string', '缺少路径 ' + name)
      for (const part of path.split('/')) assert.match(part, /^[\w-][\w.-]*$/)
    }
  }
  return sources
}

// 仅允许锁文件中记录过的受管目录参与替换和删除。
export function managed(records) {
  const paths = new Map()
  for (const [repo, record] of Object.entries(records)) {
    assert.match(repo, repoPattern)
    if (record.license) paths.set('licenses/' + repo, record.license)
    for (const [name, hash] of Object.entries(record.skills)) {
      assert.match(name, namePattern)
      assert.match(hash, /^[a-f0-9]{64}$/)
      assert(!paths.has('skills/' + name), '重复的 Skill ' + name)
      paths.set('skills/' + name, hash)
    }
  }
  return paths
}

export function skillDirs(dir) {
  return files(dir).filter(file => basename(file) === 'SKILL.md').map(file => dirname(join(dir, file)))
}

function frontmatter(dir) {
  const text = readFileSync(join(dir, 'SKILL.md'), 'utf8')
  const match = text.match(/^---\r?\n([\s\S]+?)\r?\n---(?:\r?\n|$)/)
  assert(match, '缺少 YAML 头 ' + dir)
  return parse(match[1])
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
