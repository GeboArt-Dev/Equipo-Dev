import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { diffMarketplace, CATALOG_FILE } from '../scripts/marketplace.mjs'
import { buildReleaseArtifacts, releaseAssetName } from '../scripts/release-artifacts.mjs'
import { zipEntries, sha256 } from '../scripts/plugin-artifacts.mjs'
import { listZip } from './helpers/zip.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const STUB = path.join(ROOT, 'tests/fixtures/claude-stub.mjs')
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8')
const pkg = JSON.parse(read('package.json'))
const isWin = process.platform === 'win32'

// ---------- Versionado y marketplace de GitHub ----------

test('versión coherente en package.json, manifest y catálogo del marketplace', () => {
  const manifest = JSON.parse(read('src/manifest.json'))
  const catalog = JSON.parse(read(CATALOG_FILE))
  const plugin = JSON.parse(read('plugins/equipo-dev/.claude-plugin/plugin.json'))
  assert.equal(manifest.version, pkg.version)
  assert.equal(catalog.plugins[0].version, pkg.version)
  assert.equal(plugin.version, pkg.version)
  assert.equal(catalog.name, 'equipo-dev')
  assert.notEqual(catalog.name, 'equipo-dev-local')
  assert.equal(catalog.plugins[0].name, 'equipo-dev')
  assert.equal(catalog.plugins[0].source, './plugins/equipo-dev')
})

test('plugins/equipo-dev y el catálogo están sincronizados con src/ (ejecute npm run build:marketplace)', () => {
  assert.deepEqual(diffMarketplace(ROOT), [])
})

test('la copia versionada no contiene rutas locales, secretos ni atribuciones', () => {
  const offenders = []
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name)
      if (entry.isDirectory()) { walk(file); continue }
      const text = fs.readFileSync(file, 'utf8')
      if (/[A-Za-z]:\\Users\\(?!<)|\bD:\\(?![`)])|gh[pousr]_[A-Za-z0-9]{20,}|\bsk-[A-Za-z0-9]{20,}/.test(text)) offenders.push(path.relative(ROOT, file))
    }
  }
  walk(path.join(ROOT, 'plugins'))
  assert.deepEqual(offenders, [])
})

// ---------- Artefactos del release ----------

test('release:artifacts es determinista y genera ZIP, SHA256 e instaladores', t => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'equipo-release-'))
  t.after(() => fs.rmSync(out, { recursive: true, force: true }))
  const dir = path.join(out, 'release')
  const first = buildReleaseArtifacts(ROOT, dir)
  const second = buildReleaseArtifacts(ROOT, dir)
  assert.deepEqual(second.files, first.files)
  const names = first.files.map(f => f.name)
  assert.deepEqual(names, [releaseAssetName(pkg.version), releaseAssetName(pkg.version) + '.sha256', 'install-claude.ps1', 'install-claude.sh'])
  const entries = listZip(fs.readFileSync(path.join(dir, releaseAssetName(pkg.version))))
  assert.ok(entries.includes('.claude-plugin/marketplace.json'))
  assert.ok(entries.includes('plugins/equipo-dev/.claude-plugin/plugin.json'))
  assert.ok(entries.every(name => /^(\.claude-plugin|plugins)\//.test(name) && !name.includes('..')))
})

test('buildReleaseArtifacts rechaza salidas fuera de un directorio release', () => {
  assert.throws(() => buildReleaseArtifacts(ROOT, path.join(os.tmpdir(), 'otro')), /release/)
})

// ---------- Contrato estático de los instaladores ----------

for (const name of ['install-claude.sh', 'install-claude.ps1']) {
  test(`${name}: contrato de pasos, sin secretos ni rutas locales`, () => {
    const text = read(`scripts/release/${name}`)
    const order = ['sha256', 'plugin validate|\'plugin\' \'validate\'|plugin" "validate|plugin validate', 'marketplace add|\'marketplace\' \'add\'', 'plugin install|\'plugin\' \'install\'', 'plugin list|\'plugin\' \'list\'']
    let cursor = 0
    for (const step of order) {
      const match = new RegExp(step, 'i').exec(text.slice(cursor))
      assert.ok(match, `falta el paso ${step}`)
      cursor += match.index + match[0].length
    }
    assert.match(text, /--scope['"]?\s+['"]?user/)
    assert.match(text, /equipo-dev@equipo-dev/)
    assert.match(text, /GeboArt-Dev\/Equipo-Dev/)
    assert.match(text, /\.equipo-dev/)
    assert.doesNotMatch(text, /\.claude[\\/]plugins/)
    assert.doesNotMatch(text, /[A-Za-z]:\\Users|\bD:\\|gh[pousr]_[A-Za-z0-9]{20,}|Authorization|password\s*=/i)
    assert.doesNotMatch(text, /Co-Authored|Claude Code Sonnet/)
    assert.equal(/[^\x00-\x7F]/.test(text), false, 'los instaladores deben ser ASCII')
  })
}

// ---------- Contrato estático del workflow ----------

test('workflow de release: tags v*, Node 22, tests, verificación de versión, retención 1+1 y permisos mínimos', () => {
  const wf = read('.github/workflows/release.yml')
  assert.match(wf, /tags:\s*\n\s*- 'v\*'/)
  assert.match(wf, /node-version: 22/)
  assert.match(wf, /npm test/)
  assert.match(wf, /npm run release:artifacts/)
  assert.match(wf, /npm run check:marketplace/)
  assert.match(wf, /gh release create/)
  assert.match(wf, /gh release delete .* -y --cleanup-tag/)
  assert.match(wf, /contents: write/)
  assert.match(wf, /\$\{\{ secrets\.GITHUB_TOKEN \}\}|\$\{\{ github\.token \}\}/)
  assert.doesNotMatch(wf, /gh[pousr]_[A-Za-z0-9]{20,}/)
  assert.match(wf, /package\.json/)
  assert.doesNotMatch(wf, /pull_request_target/)
  assert.match(wf, /^\s+TAG: \$\{\{ github\.ref_name \}\}\s*$/m)
  const interpolatedRuns = wf.split(/\r?\n/).filter(line => /^\s*(- )?run:/.test(line) && line.includes('${{ github.ref_name }}'))
  assert.deepEqual(interpolatedRuns, [])
  const runBlocks = wf.split(/^\s*run: \|\s*$/m).slice(1).map(block => block.split(/^\s*- name:/m)[0])
  assert.ok(runBlocks.every(block => !block.includes('${{ github.ref_name }}')), 'ningun run: debe interpolar github.ref_name')
  assert.match(wf, /gh release upload .*--clobber/)
  assert.match(wf, /actions\/checkout@[0-9a-f]{40}/)
  assert.match(wf, /actions\/setup-node@[0-9a-f]{40}/)
})

// ---------- Instaladores en ejecución con un claude simulado ----------

function scenario(t, variant) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'equipo-inst-'))
  t.after(() => fs.rmSync(base, { recursive: true, force: true }))
  const out = path.join(base, 'release')
  buildReleaseArtifacts(ROOT, out)
  const zip = path.join(out, releaseAssetName(pkg.version))
  const bin = path.join(base, 'bin'), state = path.join(base, 'state.json'), home = path.join(base, 'home')
  fs.mkdirSync(bin); fs.mkdirSync(home)
  const stub = STUB.split(path.sep).join('/')
  if (variant === 'sh') {
    fs.writeFileSync(path.join(bin, 'claude'), `#!/bin/sh\nexec node "${stub}" "$@"\n`, { mode: 0o755 })
  } else {
    fs.writeFileSync(path.join(bin, 'claude.cmd'), `@echo off\r\nnode "${STUB}" %*\r\n`)
  }
  const env = { ...process.env, PATH: bin + path.delimiter + process.env.PATH, CLAUDE_STUB_STATE: state, HOME: home, USERPROFILE: home }
  const run = (o = {}) => {
    const v = { version: pkg.version, zip, sha: null, root: path.join(home, '.equipo-dev', 'marketplace'), ...o }
    if (variant === 'sh') {
      const args = [path.join(ROOT, 'scripts/release/install-claude.sh'), '--version', v.version, '--zip', v.zip, '--install-root', v.root]
      if (v.sha) args.push('--sha256', v.sha)
      return spawnSync('sh', args, { env, encoding: 'utf8' })
    }
    const args = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(ROOT, 'scripts/release/install-claude.ps1'), '-Version', v.version, '-ZipPath', v.zip, '-InstallRoot', v.root]
    if (v.sha) args.push('-Sha256', v.sha)
    return spawnSync('powershell.exe', args, { env, encoding: 'utf8' })
  }
  const readState = () => JSON.parse(fs.readFileSync(state, 'utf8'))
  return { base, out, zip, home, env, run, readState }
}

const variants = [
  ['sh', !isWin && spawnSync('sh', ['-c', 'command -v unzip && (command -v jq || command -v node)'], { encoding: 'utf8' }).status === 0],
  ['ps1', isWin]
]

for (const [variant, enabled] of variants) {
  const opts = { skip: enabled ? false : `instalador ${variant} no ejecutable en esta plataforma` }

  test(`instalador ${variant}: instala, verifica y es idempotente`, opts, t => {
    const s = scenario(t, variant)
    const first = s.run()
    assert.equal(first.status, 0, first.stdout + first.stderr)
    const state = s.readState()
    assert.equal(state.plugins.length, 1)
    assert.equal(state.plugins[0].id, 'equipo-dev@equipo-dev')
    assert.equal(state.plugins[0].version, pkg.version)
    const calls = state.calls.join('\n')
    assert.match(calls, /plugin validate/)
    assert.match(calls, /plugin marketplace add .* --scope user/)
    assert.match(calls, /plugin install equipo-dev@equipo-dev --scope user/)
    assert.ok(fs.existsSync(path.join(s.home, '.equipo-dev', 'marketplace', pkg.version, '.claude-plugin', 'marketplace.json')))
    assert.ok(!fs.existsSync(path.join(s.home, '.claude', 'plugins')), 'no debe escribir en ~/.claude/plugins')
    const callsBefore = state.calls.length
    const second = s.run()
    assert.equal(second.status, 0, second.stdout + second.stderr)
    const again = s.readState()
    assert.equal(again.plugins.length, 1)
    assert.equal(again.markets.length, 1)
    const added = again.calls.slice(callsBefore).join('\n')
    assert.doesNotMatch(added, /marketplace add|plugin install/)
    assert.match(added, /marketplace update equipo-dev/)
    assert.match(added, /plugin update equipo-dev@equipo-dev --scope user/)
  })

  test(`instalador ${variant}: rechaza SHA256 incorrecto antes de extraer`, opts, t => {
    const s = scenario(t, variant)
    const wrong = 'a'.repeat(64)
    const result = s.run({ sha: wrong })
    assert.notEqual(result.status, 0)
    assert.match(result.stdout + result.stderr, /SHA256/)
    assert.ok(!fs.existsSync(path.join(s.home, '.equipo-dev', 'marketplace', pkg.version)))
    assert.ok(!fs.existsSync(s.env.CLAUDE_STUB_STATE) || s.readState().plugins.length === 0)
  })

  test(`instalador ${variant}: rechaza entradas con traversal en el ZIP`, opts, t => {
    const s = scenario(t, variant)
    const evil = path.join(s.base, 'evil.zip')
    zipEntries(new Map([['.claude-plugin/marketplace.json', Buffer.from('{}')], ['plugins/../../escape.txt', Buffer.from('x')]]), evil)
    const result = s.run({ zip: evil, sha: sha256(fs.readFileSync(evil)) })
    assert.notEqual(result.status, 0)
    assert.match(result.stdout + result.stderr, /no permitida/)
    assert.ok(!fs.existsSync(path.join(s.home, '.equipo-dev', 'escape.txt')))
  })

  test(`instalador ${variant}: rechaza ZIPs con enlaces simbolicos`, opts, t => {
    const s = scenario(t, variant)
    const evil = path.join(s.base, 'symlink.zip')
    zipEntries(new Map([['.claude-plugin/marketplace.json', Buffer.from('{}')], ['plugins/equipo-dev/link', Buffer.from('/etc/passwd')]]), evil)
    // Marca la entrada como symlink Unix: version-made-by = 3 (Unix) y atributos externos S_IFLNK.
    const buf = fs.readFileSync(evil)
    let offset = buf.readUInt32LE(buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06])) + 16)
    for (let i = 0; i < 2; i++) {
      const nameLength = buf.readUInt16LE(offset + 28)
      if (buf.toString('utf8', offset + 46, offset + 46 + nameLength) === 'plugins/equipo-dev/link') {
        buf.writeUInt16LE(0x0314, offset + 4)
        buf.writeUInt32LE(((0o120777 << 16) >>> 0), offset + 38)
      }
      offset += 46 + nameLength + buf.readUInt16LE(offset + 30) + buf.readUInt16LE(offset + 32)
    }
    fs.writeFileSync(evil, buf)
    const result = s.run({ zip: evil, sha: sha256(buf) })
    assert.notEqual(result.status, 0)
    assert.match(result.stdout + result.stderr, /enlaces simbolicos/)
    assert.ok(!fs.existsSync(path.join(s.home, '.equipo-dev', 'marketplace', pkg.version)))
  })

  test(`instalador ${variant}: acepta nombres con .. interno (a..b.md) en la inspeccion`, opts, t => {
    const s = scenario(t, variant)
    const odd = path.join(s.base, 'dots.zip')
    zipEntries(new Map([['.claude-plugin/marketplace.json', Buffer.from('{}')], ['plugins/equipo-dev/a..b.md', Buffer.from('x')]]), odd)
    const result = s.run({ zip: odd, sha: sha256(fs.readFileSync(odd)) })
    assert.doesNotMatch(result.stdout + result.stderr, /no permitida|inesperada/)
  })

  test(`instalador ${variant}: si el add tras remove falla, restaura el origen anterior`, opts, t => {
    const s = scenario(t, variant)
    const root = path.join(s.home, '.equipo-dev', 'marketplace')
    const old = path.join(root, '0.0.1')
    fs.mkdirSync(path.join(old, '.claude-plugin'), { recursive: true })
    fs.writeFileSync(path.join(old, '.claude-plugin', 'marketplace.json'), JSON.stringify({ name: 'equipo-dev', plugins: [{ name: 'equipo-dev', version: '0.0.1' }] }))
    fs.writeFileSync(s.env.CLAUDE_STUB_STATE, JSON.stringify({ markets: [{ name: 'equipo-dev', source: { source: 'directory', path: old } }], plugins: [], calls: [] }))
    s.env.CLAUDE_STUB_FAIL_ADD = pkg.version
    const result = s.run()
    assert.notEqual(result.status, 0)
    assert.match(result.stdout + result.stderr, /restauro el origen anterior/)
    const state = s.readState()
    assert.equal(state.markets.length, 1)
    assert.equal(path.resolve(state.markets[0].source.path), path.resolve(old))
    assert.equal(state.plugins.length, 0)
  })

  test(`instalador ${variant}: valida versión y raíz de instalación`, opts, t => {
    const s = scenario(t, variant)
    assert.notEqual(s.run({ version: '1.0.0; rm -rf /' }).status, 0)
    assert.notEqual(s.run({ root: isWin ? 'relativa\ruta' : 'C:/temp/x' }).status, 0)
  })
}

// ---------- Firma Authenticode y atestación de procedencia ----------

const workflow = read('.github/workflows/release.yml')
const jobBlock = name => {
  const match = new RegExp(`^  ${name}:\\n([\\s\\S]*?)(?=^  [a-z][\\w-]*:\\n|(?![\\s\\S]))`, 'm').exec(workflow)
  assert.ok(match, `falta el job ${name}`)
  return match[1]
}

test('workflow: la firma corre en windows-latest con Set-AuthenticodeSignature SHA256 y sello de tiempo', () => {
  const sign = jobBlock('sign')
  assert.match(sign, /runs-on: windows-latest/)
  assert.match(sign, /Set-AuthenticodeSignature .*-HashAlgorithm SHA256 .*-TimestampServer http:\/\/timestamp\.digicert\.com/)
  assert.match(sign, /Get-AuthenticodeSignature/)
  assert.match(sign, /SignerCertificate\.Thumbprint -ne \$thumbprint/)
  assert.match(sign, /Import-PfxCertificate/)
  assert.match(sign, /\$env:RUNNER_TEMP/)
  assert.match(sign, /HashMismatch|'Valid', 'UnknownError', 'NotTrusted'/)
  assert.match(workflow, /sign:\n\s+needs: build/)
  assert.match(jobBlock('publish'), /needs: \[build, sign\]/)
})

test('workflow: falla con mensaje claro si faltan los secretos de firma y nunca publica sin firma', () => {
  const sign = jobBlock('sign')
  assert.match(sign, /Faltan los secretos requeridos para firmar/)
  assert.match(sign, /exit 1/)
  assert.match(sign, /IsNullOrWhiteSpace/)
  const publish = jobBlock('publish')
  assert.match(publish, /SIG # Begin signature block/)
  assert.match(publish, /install-claude\.ps1 no esta firmado/)
})

test('workflow: los secretos solo se pasan por env: y nunca se interpolan en run:', () => {
  const lines = workflow.split(/\r?\n/)
  const secretLines = lines.map((line, i) => ({ line, i })).filter(({ line }) => /secrets\.CODESIGN_/.test(line))
  assert.equal(secretLines.length, 2)
  for (const { line } of secretLines) assert.match(line, /^\s+CODESIGN_PFX_(BASE64|PASSWORD): \$\{\{ secrets\.CODESIGN_PFX_(BASE64|PASSWORD) \}\}$/)
  const sign = jobBlock('sign')
  const step = sign.slice(sign.indexOf('- name: Sign install-claude.ps1'))
  assert.ok(step.indexOf('env:') < step.indexOf('run: |'), 'env: debe preceder a run:')
  const runBody = step.slice(step.indexOf('run: |'))
  assert.doesNotMatch(runBody, /\$\{\{/)
  assert.doesNotMatch(runBody, /Write-Host[^\n]*\$env:CODESIGN_PFX_(BASE64|PASSWORD)/)
  assert.ok(lines.filter(l => /^\s*(- )?run:/.test(l)).every(l => !l.includes('secrets.')), 'run: no debe usar secrets')
  assert.doesNotMatch(jobBlock('build') + jobBlock('publish'), /CODESIGN_PFX/)
})

test('workflow: el PFX temporal se borra siempre (finally e if: always())', () => {
  const sign = jobBlock('sign')
  assert.match(sign, /finally \{[\s\S]*Remove-Item -LiteralPath \$pfx -Force/)
  assert.match(sign, /if: always\(\)\n\s+shell: pwsh[\s\S]*Remove-Item -LiteralPath \$pfx -Force/)
  assert.match(sign, /Cert:\\CurrentUser\\My\\/)
})

test('workflow: se exporta el certificado público (.cer) y se publica su huella en log y notas', () => {
  const sign = jobBlock('sign')
  assert.match(sign, /Export-Certificate -Cert \$cert -FilePath \$cer -Type CERT/)
  assert.doesNotMatch(workflow, /Export-PfxCertificate/)
  assert.match(sign, /Write-Host "Thumbprint \(SHA1\): \$thumbprint"/)
  assert.match(sign, /Get-FileHash -Algorithm SHA256/)
  const publish = jobBlock('publish')
  assert.match(publish, /SIGN_THUMBPRINT/)
  assert.match(publish, /SIGN_CER_SHA256/)
  assert.match(publish, /equipo-dev-codesign\.cer/)
  assert.match(publish, /ASSETS=\([^\n]*equipo-dev-codesign\.cer\)/)
})

test('workflow: attest-build-provenance fijado por SHA cubre ZIP, sha256, instaladores y .cer, con permisos mínimos', () => {
  assert.match(workflow, /actions\/attest-build-provenance@[0-9a-f]{40} # v\d+\.\d+\.\d+/)
  const publish = jobBlock('publish')
  const subjects = /subject-path: \|\n((?:\s+dist\/release\/\S+\n)+)/.exec(publish)
  assert.ok(subjects, 'falta subject-path')
  const list = subjects[1].trim().split(/\s+/)
  assert.deepEqual(list, [
    'dist/release/equipo-dev-claude-code-v*.zip',
    'dist/release/equipo-dev-claude-code-v*.zip.sha256',
    'dist/release/install-claude.ps1',
    'dist/release/install-claude.sh',
    'dist/release/equipo-dev-codesign.cer'
  ])
  assert.ok(publish.indexOf('attest-build-provenance') < publish.indexOf('gh release create'), 'la atestación debe preceder a la publicación')
  assert.match(publish, /permissions:\n\s+contents: write\n\s+id-token: write\n\s+attestations: write/)
  for (const name of ['build', 'sign']) {
    const block = jobBlock(name)
    assert.match(block, /permissions:\n\s+contents: read/)
    assert.doesNotMatch(block, /id-token|attestations|contents: write/)
  }
  assert.match(workflow, /^permissions:\n  contents: read$/m)
})

test('workflow: el job publish (sin checkout) fija GH_REPO a nivel de job para todos los comandos gh', () => {
  const publish = jobBlock('publish')
  assert.doesNotMatch(publish, /actions\/checkout/, 'publish no debe depender de un checkout')
  const header = publish.slice(0, publish.indexOf('steps:'))
  assert.match(header, /^\s+env:\n(?:\s+\w+: .*\n)*?\s+GH_REPO: \$\{\{ github\.repository \}\}\s*$/m)
  assert.ok(/\bgh (release|attestation) /.test(publish))
  assert.doesNotMatch(publish.replace(/^\s*printf .*$/gm, ''), /(^|[\s;|&(])git\s/m, 'publish no debe invocar git')
})

test('workflow: todas las acciones externas están fijadas por SHA de 40 caracteres', () => {
  const uses = workflow.split(/\r?\n/).filter(line => /^\s*(- )?uses:/.test(line))
  assert.ok(uses.length >= 7)
  for (const line of uses) assert.match(line, /uses: [\w.-]+\/[\w.-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/, line)
})

test('workflow: el ZIP y su .sha256 no se regeneran tras la firma', () => {
  const sign = jobBlock('sign')
  const publish = jobBlock('publish')
  assert.doesNotMatch(sign + publish, /release:artifacts|sha256sum|Compress-Archive|zip -/)
  assert.match(sign, /\$after\.StartsWith\(\$before, \[StringComparison\]::Ordinal\)/)
})

for (const file of ['README.md', 'README.es.md']) {
  test(`${file}: documenta verificación (gh attestation, Authenticode, thumbprint) y alta del certificado`, () => {
    const text = read(file)
    assert.match(text, /gh attestation verify \S+ -R GeboArt-Dev\/Equipo-Dev/)
    assert.match(text, /Get-AuthenticodeSignature \.\\install-claude\.ps1/)
    assert.match(text, /equipo-dev-codesign\.cer/)
    assert.match(text, /Thumbprint/)
    assert.match(text, /UnknownError/)
    assert.match(text, /New-SelfSignedCertificate -Type CodeSigningCert -Subject 'CN=GeboArt\.Dev'/)
    assert.match(text, /Cert:\\CurrentUser\\My/)
    assert.match(text, /Export-PfxCertificate/)
    assert.match(text, /ToBase64String/)
    assert.match(text, /gh secret set CODESIGN_PFX_BASE64/)
    assert.match(text, /gh secret set CODESIGN_PFX_PASSWORD/)
    assert.doesNotMatch(text, /CODESIGN_PFX_PASSWORD\s+--body|--body\s+\S|-AsPlainText/)
  })
}

test('versión consistente en changelogs, READMEs y enlaces de descarga', () => {
  const v = pkg.version
  const ve = v.replace(/\./g, '\\.')
  assert.match(v, /^\d+\.\d+\.\d+$/)
  for (const file of ['CHANGELOG.md', 'CHANGELOG.es.md']) assert.match(read(file), new RegExp(`^## \\[${ve}\\] - `, 'm'))
  for (const file of ['README.md', 'README.es.md']) {
    const text = read(file)
    assert.match(text, new RegExp(`releases/download/v${ve}/equipo-dev-claude-code-v${ve}\\.zip`))
    const linked = [...text.matchAll(/releases\/download\/v(\d+\.\d+\.\d+)\//g)].map((m) => m[1])
    assert.deepEqual(linked.filter((x) => x !== v), [])
    const badges = [...text.matchAll(/badge\/(?:version|versión)-(\d+\.\d+\.\d+)/g)].map((m) => m[1])
    assert.deepEqual(badges.filter((x) => x !== v), [])
  }
})
