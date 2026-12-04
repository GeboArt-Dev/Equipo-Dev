#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { generateHostFiles, marketplaceFiles, MARKETPLACE_PUBLIC, PLUGIN_DIR, sha256, treeFiles, verifyGenerated } from './plugin-artifacts.mjs'
import { parseFrontmatter } from './frontmatter.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const CATALOG_FILE = '.claude-plugin/marketplace.json'
const DESCRIPTION = 'Equipo Dev para Claude Code: subagentes, skills y flujos /dev y /devfix.'

// Versioned GitHub marketplace: catalog at the repo root plus a compiled copy of the plugin.
export function marketplaceTree(root = ROOT) {
  const { manifest, packaged } = generateHostFiles(root, 'claude-code', parseFrontmatter)
  return marketplaceFiles(packaged, manifest, MARKETPLACE_PUBLIC, DESCRIPTION)
}

function repoCopy(root) {
  const files = new Map()
  const catalog = path.join(root, CATALOG_FILE)
  if (fs.existsSync(catalog)) files.set(CATALOG_FILE, fs.readFileSync(catalog))
  for (const [name, data] of treeFiles(path.join(root, PLUGIN_DIR))) files.set(`${PLUGIN_DIR}/${name}`, data)
  return files
}

const lf = data => Buffer.from(data.toString('utf8').split(String.fromCharCode(13, 10)).join('\n'))

// Returns the list of differences between src/ and the versioned copy (empty when synchronized).
export function diffMarketplace(root = ROOT) {
  const expected = marketplaceTree(root), actual = repoCopy(root), problems = []
  for (const [name, data] of expected) {
    if (!actual.has(name)) problems.push(`falta ${name}`)
    else if (sha256(lf(actual.get(name))) !== sha256(data)) problems.push(`desincronizado ${name}`)
  }
  for (const name of actual.keys()) if (!expected.has(name)) problems.push(`sobrante ${name}`)
  return problems
}

export function writeMarketplace(root = ROOT) {
  const pluginDir = path.join(root, PLUGIN_DIR)
  if (fs.existsSync(pluginDir)) verifyGenerated(pluginDir)
  fs.rmSync(pluginDir, { recursive: true, force: true })
  for (const [name, data] of marketplaceTree(root)) {
    const file = path.join(root, name)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, data)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const problems = diffMarketplace()
    if (problems.length) { console.error(`[marketplace] fuera de sincronía (${problems.length}). Ejecute npm run build:marketplace.\n  ${problems.slice(0, 10).join('\n  ')}`); process.exit(1) }
    console.log('[marketplace] sincronizado con src/.')
  } else {
    writeMarketplace()
    console.log(`[marketplace] ${CATALOG_FILE} y ${PLUGIN_DIR}/ regenerados.`)
  }
}
