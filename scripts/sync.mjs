import assert from 'node:assert/strict'
import fs, { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs, isDeepStrictEqual } from 'node:util'
import { parseDocument } from 'yaml'
import { checkout } from './github.mjs'
import { digest, managed, manifest, readJSON, readSources, root, skillDirs, skillPath, validateSkill } from './validate.mjs'

const community = 'plugins/community'

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const {values} = parseArgs({ options: {
    check: {type: 'boolean'}, locked: {type: 'boolean'},
  }})
  sync(root, values)
}

export function sync(dir, {check, locked} = {}, fetch = checkout) {
  const sources = readSources(dir)
  const data = manifest(join(dir, community))
  const lockPath = join(dir, 'sources.lock.json')
  const hasLock = existsSync(lockPath)
  const previous = hasLock ? readJSON(lockPath) : {}
  const before = managed(previous)
  const temp = mkdtempSync(join(check ? tmpdir() : dir, '.sync-'))
  try {
    const lock = stageSources(temp, sources, previous, locked, fetch)
    if (locked) assert.deepEqual(lock, previous, '无法重现锁定内容')
    const after = managed(lock)
    const changes = []
    for (const path of new Set([...before.keys(), ...after.keys()])) {
      const relative = join(community, path)
      if (locked) assert.equal(digest(join(dir, relative)), before.get(path), '本地内容已修改 ' + relative)
      if (before.get(path) === after.get(path)) continue
      changes.push({path: relative, hash: before.get(path) ?? null, remove: !after.has(path)})
    }
    if (changes.length && hasLock) {
      const path = join(community, 'plugin.json')
      const version = data.version.replace(/\d+$/, n => String(Number(n) + 1))
      writeJSON(join(temp, path), {...data, version})
      changes.push({path, json: data})
    }
    if (!isDeepStrictEqual(lock, previous)) {
      writeJSON(join(temp, 'sources.lock.json'), lock)
      changes.push({path: 'sources.lock.json', json: previous})
    }
    if (!changes.length) return console.log('无需更新')
    assert.deepEqual(readSources(dir), sources, '同步期间来源清单已变化')
    verifyChanges(dir, changes, check)
    if (!check) {
      install(dir, temp, changes)
      console.log('同步完成')
    }
  } finally {
    rmSync(temp, {recursive: true, force: true})
  }
}

function stageSources(temp, sources, previous, locked, fetch) {
  const names = new Set()
  const records = {}
  for (const [repo, skills] of Object.entries(sources)) {
    const old = previous[repo]
    const ref = locked ? old?.commit : 'HEAD'
    if (locked) assert.match(ref, /^[a-f0-9]{40}$/)
    const upstream = join(temp, 'github', repo)
    const commit = fetch(upstream, repo, Object.values(skills).map(skillPath), ref)
    assert.match(commit, /^[a-f0-9]{40}$/)
    const next = stageRepo(join(temp, community), upstream, repo, skills, names)
    assert(!old?.license || next.license, '上游许可证消失 ' + repo)
    // 忽略未改变选定内容的上游提交。
    const unchanged = old && old.license === next.license && isDeepStrictEqual(old.skills, next.skills)
    records[repo] = unchanged ? old : {commit, ...next}
  }
  return records
}

function stageRepo(base, upstream, repo, skills, names) {
  const hashes = {}
  for (const [name, spec] of Object.entries(skills)) {
    let src = upstream
    for (const item of skillPath(spec).split('/')) {
      src = join(src, item)
      assert(lstatSync(src).isDirectory(), '上游路径无效 ' + src)
    }
    const dest = join(base, 'skills', name)
    cpSync(src, dest, {recursive: true, errorOnExist: true, force: false})
    const dirs = skillDirs(dest)
    if (spec.manual) dirs.forEach(manualOnly)
    validateSkill(dest, spec.manual, names, dirs)
    hashes[name] = digest(dest)
  }
  const licenses = join(base, 'licenses', repo)
  for (const file of readdirSync(upstream)) {
    if (!/^(licen[cs]e|notice)(\..+)?$/i.test(file)) continue
    assert(lstatSync(join(upstream, file)).isFile())
    cpSync(join(upstream, file), join(licenses, file))
  }
  const license = digest(licenses)
  if (!license) console.warn('未找到独立的上游许可证文件，需核对 ' + repo)
  return {skills: hashes, license}
}

function manualOnly(folder) {
  const file = join(folder, 'agents/openai.yaml')
  const doc = parseDocument(existsSync(file) ? readFileSync(file, 'utf8') : '{}')
  if (doc.errors.length) throw doc.errors[0]
  const key = ['policy', 'allow_implicit_invocation']
  if (doc.getIn(key) === false) return
  if (!doc.has('interface')) {
    const title = folder.split('/').at(-1).replace(/(^|-)\w/g, s => s.toUpperCase()).replaceAll('-', ' ')
    doc.set('interface', {display_name: title, short_description: title + ' · 仅手动调用'})
  }
  doc.setIn(key, false)
  doc.contents.flow = false
  mkdirSync(dirname(file), {recursive: true})
  writeFileSync(file, String(doc))
}

function writeJSON(file, data) {
  mkdirSync(dirname(file), {recursive: true})
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
}

function verifyChanges(dir, changes, check) {
  for (const {path, hash, json, remove} of changes) {
    let dest = dir
    for (const part of path.split('/')) {
      dest = join(dest, part)
      assert(!lstatSync(dest, {throwIfNoEntry: false})?.isSymbolicLink(), '拒绝写入链接 ' + dest)
    }
    if (json) assert.deepEqual(existsSync(dest) ? readJSON(dest) : {}, json, '同步期间文件已变化 ' + path)
    else assert.equal(digest(dest), hash, '本地内容已修改 ' + path)
    console.log(check ? '预览' : '计划', remove ? '删除' : '更新', path)
  }
}

function install(dir, temp, changes) {
  const undo = []
  try {
    for (const {path, remove} of changes) {
      const dest = join(dir, path)
      const backup = join(temp, 'backup', path)
      const staged = join(temp, path)
      if (existsSync(dest)) {
        mkdirSync(dirname(backup), {recursive: true})
        fs.renameSync(dest, backup)
        undo.push(() => fs.renameSync(backup, dest))
      }
      if (!remove) {
        mkdirSync(dirname(dest), {recursive: true})
        fs.renameSync(staged, dest)
        undo.push(() => fs.renameSync(dest, staged))
      }
    }
  } catch (error) {
    for (const restore of undo.reverse()) restore()
    throw error
  }
}
