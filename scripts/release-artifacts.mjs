#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { sha256, zipEntries } from './plugin-artifacts.mjs'
import { marketplaceTree } from './marketplace.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const INSTALLERS = ['install-claude.ps1', 'install-claude.sh']

export function releaseAssetName(version) { return `equipo-dev-claude-code-v${version}.zip` }

// Deterministic release assets: marketplace ZIP + SHA256 + installers, written to dist/release.
export function buildReleaseArtifacts(root = ROOT, outDir = path.join(root, 'dist/release')) {
  const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/manifest.json'), 'utf8'))
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?$/.test(version)) throw new Error(`Versión inválida en package.json: ${version}`)
  if (manifest.version !== version) throw new Error(`package.json (${version}) y src/manifest.json (${manifest.version}) difieren`)
  const resolvedOut = path.resolve(outDir)
  if (path.basename(resolvedOut) !== 'release') throw new Error('El directorio de salida debe llamarse release')
  fs.rmSync(resolvedOut, { recursive: true, force: true })
  fs.mkdirSync(resolvedOut, { recursive: true })
  const zip = path.join(resolvedOut, releaseAssetName(version))
  zipEntries(marketplaceTree(root), zip)
  for (const name of INSTALLERS) {
    const text = fs.readFileSync(path.join(root, 'scripts/release', name), 'utf8').split(String.fromCharCode(13, 10)).join('\n')
    fs.writeFileSync(path.join(resolvedOut, name), text)
  }
  return { version, directory: resolvedOut, files: fs.readdirSync(resolvedOut).sort().map(name => ({ name, sha256: sha256(fs.readFileSync(path.join(resolvedOut, name))) })) }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = buildReleaseArtifacts()
  console.log(`[release] v${result.version} en ${path.relative(ROOT, result.directory)}`)
  for (const file of result.files) console.log(`  ${file.sha256}  ${file.name}`)
}
