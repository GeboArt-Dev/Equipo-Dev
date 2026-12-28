import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

const SSOT = 'src/skills/dev-rules/references/reglas-trabajo-dev.md'

test('SSoT reglas-trabajo-dev.md existe con sus 4 secciones, sin tokens ni rutas Windows ni datos reales', () => {
  const content = read(SSOT)
  for (const heading of [
    '## 1. Reglas Globales de Desarrollo',
    '## 2. Sesión Principal (Coordinadora)',
    '## 3. Subsesiones (Ejecución por Issue)',
    '## 4. Ideas, Issues y Novedades'
  ]) {
    assert.ok(content.includes(heading), `Falta sección obligatoria: ${heading}`)
  }
  assert.doesNotMatch(content, /\{\{[^}]+\}\}/, 'No deben quedar tokens sin resolver')
  assert.doesNotMatch(content, /[A-Za-z]:\\/, 'No deben existir rutas absolutas de Windows')
  assert.doesNotMatch(content, /\b(?:Kelor|Maya)\b|#478|#386|empresas\/personal interno\/mensajeros/i, 'Sin nombres o tickets de clientes reales')
  assert.match(content, /Refs #N/)
  assert.match(content, /no usar `Closes #N`/)
  assert.match(content, /README\.md/)
  assert.match(content, /sugerir al dueño crearlo/)
  assert.match(content, /únicamente si ya existe en el proyecto/)
  assert.match(content, /8 propiedades|Ocho propiedades obligatorias/)
  assert.match(content, /Co-Authored-By/)
})

test('Skills y agentes enlazan SSoT y cumplen decisiones A3, A4 y A5', () => {
  for (const skill of ['dev-rules', 'dev', 'feature', 'devfix', 'release-notes']) {
    const content = read(`src/skills/${skill}/SKILL.md`)
    assert.match(content, /reglas-trabajo-dev\.md/, `${skill}/SKILL.md debe referenciar reglas-trabajo-dev.md`)
  }

  const ux = read('src/agents/ux-designer.md')
  assert.match(ux, /Google Stitch.*aprobadas por el dueño/i)
  assert.match(ux, /apoyo o fallback/i)

  const reviewer = read('src/agents/code-reviewer.md')
  assert.match(reviewer, /Higiene de autoría y privacidad \(A5\)/)
  assert.match(reviewer, /Duplicación evitable \/ violación de SSoT/)
  assert.match(reviewer, /no imponer Bento Grid/)

  const qa = read('src/agents/qa-engineer.md')
  assert.match(qa, /sugiere al dueño crearlo/)
  assert.match(qa, /no rechaces por ausencia de Bento Grid/)

  const devRules = read('src/skills/dev-rules/SKILL.md')
  assert.match(devRules, /en `development` se permite `commit`, `push`, PR \(`Refs #N`\) y merge automático tras `qa-engineer` \+ `code-reviewer`/)
  assert.match(devRules, /`production`.*releases permanecen bloqueados en Nivel 3 sin autorización explícita/)
  assert.match(devRules, /prohibido escribir `Proyecto en memoria:`/)
})

test('Distribución incluye reglas-trabajo-dev.md sin tokens en los targets compilados', () => {
  const targets = [
    'dist/claude-code/equipo-dev/skills/dev-rules/references/reglas-trabajo-dev.md',
    'dist/antigravity/equipo-dev/skills/dev-rules/references/reglas-trabajo-dev.md',
    'dist/vscode-agent/equipo-dev/skills/dev-rules/references/reglas-trabajo-dev.md',
    'dist/cursor/skills/dev-rules/references/reglas-trabajo-dev.md',
    'dist/copilot/skills/dev-rules/references/reglas-trabajo-dev.md',
    'dist/codex/equipo-dev/skills/equipo-dev-dev-rules/references/reglas-trabajo-dev.md'
  ]
  for (const rel of targets) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Falta en dist: ${rel}`)
    assert.doesNotMatch(read(rel), /\{\{[^}]+\}\}/, `Token pendiente en ${rel}`)
  }
})
