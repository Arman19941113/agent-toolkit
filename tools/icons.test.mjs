import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { parse } from 'yaml'
import { frontmatter, readJSON, root, skillDirs } from './validate.mjs'
import { iconDir } from './sync/sources.mjs'

test('每个插件和 Skill 都包含可读取的图标，第三方图标与源文件一致', () => {
  const market = readJSON(join(root, '.agents/plugins/marketplace.json'))
  for (const {name, source} of market.plugins) {
    const plugin = join(root, source.path)
    const ui = readJSON(join(plugin, 'plugin.json')).extensions['com.openai'].interface
    assert.equal(ui.composerIcon, ui.logo, plugin)
    readIcon(plugin, ui.logo)
    for (const folder of skillDirs(join(plugin, 'skills'))) {
      const {interface: skill} = parse(readFileSync(join(folder, 'agents/openai.yaml'), 'utf8'))
      assert.equal(skill.icon_large, skill.icon_small, folder)
      if (folder === join(plugin, 'skills/translate') && name === 'personal') {
        assert.equal(skill.icon_small, './assets/icon.png')
        const png = readFileSync(join(folder, skill.icon_small))
        assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
        continue
      }
      const svg = readIcon(folder, skill.icon_small)
      if (name === 'community') {
        const original = join(root, iconDir, frontmatter(folder).name + '.svg')
        assert.equal(svg, readFileSync(original, 'utf8'), '图标尚未同步 ' + folder)
      }
    }
  }
})

function readIcon(folder, file) {
  assert.equal(file, './assets/icon.svg', folder)
  const svg = readFileSync(join(folder, file), 'utf8')
  assert.match(svg, /^<svg\s/, folder)
  return svg
}
