import assert from 'node:assert/strict'
import fs, { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs, isDeepStrictEqual } from 'node:util'
import { parseDocument } from 'yaml'
import { checkout } from './github.mjs'
import { digest, manifest, readJSON, readSkills, root, validatePersonal, validateSkill } from '../validate.mjs'
import { communityIcon, groupByRepo, iconDir, lockFile, managed, readSources } from './sources.mjs'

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
  const lockPath = join(dir, lockFile)
  const hasLock = existsSync(lockPath)
  const previous = hasLock ? readJSON(lockPath) : {}
  const before = managed(previous)
  const temp = mkdtempSync(join(check ? tmpdir() : dir, '.sync-'))
  try {
    const lock = stageSources(dir, temp, sources, previous, locked, fetch)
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
      writeJSON(join(temp, lockFile), lock)
      changes.push({path: lockFile, json: previous})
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

function stageSources(dir, temp, sources, previous, locked, fetch) {
  const names = new Set()
  const records = {}
  const icons = join(dir, iconDir)
  for (const [repo, skills] of Object.entries(groupByRepo(sources))) {
    const old = previous[repo]
    const ref = locked ? old?.commit : 'HEAD'
    if (locked) assert.match(ref, /^[a-f0-9]{40}$/)
    const upstream = join(temp, 'github', repo)
    const commit = fetch(upstream, repo, Object.values(skills).map(spec => spec.path), ref)
    assert.match(commit, /^[a-f0-9]{40}$/)
    const next = stageRepo(join(temp, community), upstream, repo, skills, names, icons)
    assert(!old?.license || next.license, '上游许可证消失 ' + repo)
    // 路径与内容都没变化时才保留旧提交，否则新路径可能无法从旧提交重现。
    const unchanged = old && old.license === next.license && isDeepStrictEqual(old.skills, next.skills)
    records[repo] = unchanged ? old : {commit, ...next}
  }
  validatePersonal(join(dir, 'plugins/personal/skills'), names)
  return records
}

function stageRepo(base, upstream, repo, skills, names, icons) {
  const records = {}
  for (const [name, spec] of Object.entries(skills)) {
    let src = upstream
    for (const item of spec.path.split('/')) {
      src = join(src, item)
      assert(lstatSync(src).isDirectory(), '上游路径无效 ' + src)
    }
    const dest = join(base, 'skills', name)
    cpSync(src, dest, {recursive: true, errorOnExist: true, force: false})
    const entries = readSkills(dest)
    for (const [folder, meta] of entries) {
      const config = folder === dest ? spec : spec.nested?.[meta.name]
      configureSkill(folder, meta.name, config?.interface, spec.manual, icons)
    }
    validateSkill(dest, names, {spec, skills: entries})
    records[name] = {path: spec.path, hash: digest(dest)}
  }
  const licenses = join(base, 'licenses', repo)
  for (const file of readdirSync(upstream)) {
    if (!/^(licen[cs]e|notice)(\..+)?$/i.test(file)) continue
    assert(lstatSync(join(upstream, file)).isFile())
    cpSync(join(upstream, file), join(licenses, file))
  }
  const license = digest(licenses)
  if (!license) console.warn('未找到独立的上游许可证文件，需核对 ' + repo)
  return {skills: records, license}
}

function configureSkill(folder, name, label, manual, icons) {
  const icon = communityIcon(icons, name)
  const file = join(folder, 'agents/openai.yaml')
  const doc = parseDocument(existsSync(file) ? readFileSync(file, 'utf8') : '{}')
  if (doc.errors.length) throw doc.errors[0]
  if (label) {
    for (const [key, value] of Object.entries(label)) doc.setIn(['interface', key], value)
  } else if (!doc.has('interface')) {
    assert(manual, '缺少界面信息 ' + name)
    const title = basename(folder).replace(/(^|-)\w/g, s => s.toUpperCase()).replaceAll('-', ' ')
    doc.set('interface', doc.createNode({display_name: title, short_description: title + ' · 仅手动调用'}))
  }
  const asset = './assets/icon.svg'
  cpSync(icon, join(folder, asset))
  doc.setIn(['interface', 'icon_small'], asset)
  doc.setIn(['interface', 'icon_large'], asset)
  if (manual) doc.setIn(['policy', 'allow_implicit_invocation'], false)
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
