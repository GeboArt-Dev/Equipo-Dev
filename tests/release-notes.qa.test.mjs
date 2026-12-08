// QA adicional (caja negra por CLI) del skill release-notes. Solo identificadores ficticios y vault temporal.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { inferirAudiencia } from '../src/skills/release-notes/scripts/nota-usuario.mjs'
import { cargarConfigProyecto } from '../src/skills/release-notes/scripts/config-proyecto.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(RAIZ, 'src', 'skills', 'release-notes', 'scripts', 'validar-nota.mjs')

function cli(args, input) {
  const env = { ...process.env }
  delete env.OBSIDIAN_VAULT_PATH
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', input, env })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const validar = (nota, extra = []) => cli(['validar', '--stdin', '--audiencia', 'usuario', '--formato', 'json', ...extra], nota)
const reglas = r => JSON.parse(r.out).infracciones.map(i => i.regla)

function vaultTemporal(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-vault-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}
function escribir(vault, proyecto, archivo, contenido) {
  const carpeta = path.join(vault, 'GeboArt.Dev', 'Proyectos', proyecto, 'Release Notes')
  fs.mkdirSync(carpeta, { recursive: true })
  fs.writeFileSync(path.join(carpeta, archivo), contenido)
}
function instantanea(dir) {
  const salida = []
  const rec = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); salida.push(`${p}:${e.isFile() ? fs.statSync(p).size : 'd'}`); if (e.isDirectory()) rec(p) } }
  rec(dir)
  return salida.sort().join('\n')
}

const OK = 'Versión 1.0.0\n\n✅ Corregido\n- Mayor estabilidad al procesar pedidos\n'

test('QA H3 término prohibido sin distinguir mayúsculas ni plural', () => {
  for (const t of ['PATCH', 'pAtCh', 'GITHUB', 'Pull REQUEST', 'COMMITS']) {
    const r = validar(`Versión 1.0.0\n\n✅ Corregido\n- Se aplicó ${t} al registro\n`)
    assert.equal(r.code, 1, t)
    assert.ok(reglas(r).includes('termino-prohibido'), t)
  }
  assert.equal(validar(OK).code, 0)
})

test('QA H3 longitud: 120 grafemas con emoji y viñeta pasa; 121 falla con longitud 121', () => {
  const base = '- ✅ '
  const l120 = base + 'a'.repeat(120 - [...base].length)
  const l121 = l120 + 'a'
  const nota = l => `Versión 1.0.0\n\n✅ Corregido\n${l}\n`
  assert.equal(validar(nota(l120)).code, 0)
  const r = validar(nota(l121))
  assert.equal(r.code, 1)
  const inf = JSON.parse(r.out).infracciones.find(i => i.regla === 'longitud')
  assert.match(inf.detalle, /121/)
  assert.equal(inf.linea, 4)
})

test('QA H3 categoría no permitida, orden incorrecto y sección repetida', () => {
  assert.ok(reglas(validar('Versión 1.0.0\n\n🔒 Seguridad\n- Acceso más seguro\n')).includes('categoria-no-permitida'))
  assert.ok(reglas(validar('Versión 1.0.0\n\nAdded\n- Algo nuevo\n')).includes('categoria-no-permitida'))
  const fuera = validar('Versión 1.0.0\n\n🆕 Nuevo\n- Reportes\n\n✅ Corregido\n- Mayor estabilidad\n')
  assert.equal(fuera.code, 1)
  assert.deepEqual(reglas(fuera), ['orden-categorias'])
})

test('QA H3 sección vacía, cabecera inválida y nota sin contenido', () => {
  assert.ok(reglas(validar('Versión 1.0.0\n\n✅ Corregido\n- Mayor estabilidad\n\n⚡ Optimizado\n')).includes('seccion-vacia'))
  assert.ok(reglas(validar('Release v1.2\n\n✅ Corregido\n- Mayor estabilidad\n')).includes('cabecera-version'))
  assert.ok(reglas(validar('✅ Corregido\n- Mayor estabilidad\n')).includes('cabecera-version'))
  assert.deepEqual(reglas(validar('')), ['nota-sin-contenido'])
  assert.ok(reglas(validar('Versión 1.0.0\n')).includes('nota-sin-contenido'))
})

test('QA H3 stack trace e identificadores técnicos ficticios', () => {
  const st = validar('Versión 1.0.0\n\n✅ Corregido\n- Mayor estabilidad\n  at Orders.Process (OrderService.cs:42)\n')
  assert.ok(reglas(st).includes('stack-trace'))
  // Con viñeta también se etiqueta como stack trace (corrección de D-01)
  const conViñeta = validar('Versión 1.0.0\n\n✅ Corregido\n- at Orders.Process (OrderService.cs:42)\n')
  assert.equal(conViñeta.code, 1)
  assert.ok(reglas(conViñeta).includes('stack-trace'))
  for (const id of ['OrderController', 'SP_Ejemplo', 'SQL_00_Ejemplo', '/api/orders', 'validate()', 'NullReferenceException']) {
    const r = validar(`Versión 1.0.0\n\n✅ Corregido\n- Se ajustó ${id} para mayor estabilidad\n`)
    assert.ok(reglas(r).includes('identificador-tecnico'), id)
  }
})

test('QA H3 pie técnico: bien delimitado se exime; mal delimitado falla; término fuera del pie falla', () => {
  const pie = '<!-- pie-tecnico:inicio -->\n---\n- GitHub SHA256 abc1234567\n<!-- pie-tecnico:fin -->\n'
  assert.equal(validar(`${OK}\n${pie}`).code, 0)
  const sinFin = validar(`${OK}\n<!-- pie-tecnico:inicio -->\n- GitHub\n`)
  assert.ok(reglas(sinFin).includes('pie-tecnico-mal-delimitado'))
  const finPrimero = validar(`${OK}\n<!-- pie-tecnico:fin -->\n<!-- pie-tecnico:inicio -->\n`)
  assert.ok(reglas(finPrimero).includes('pie-tecnico-mal-delimitado'))
  const textoDespues = validar(`${OK}\n${pie}\nTexto posterior con patch\n`)
  assert.equal(textoDespues.code, 1)
  assert.ok(reglas(textoDespues).includes('pie-tecnico-mal-delimitado'))
  const doble = validar(`${OK}\n${pie}${pie}`)
  assert.ok(reglas(doble).includes('pie-tecnico-mal-delimitado'))
  assert.equal(validar(`${OK}\n- GitHub fuera del pie\n\n${pie}`).code, 1)
})

test('QA H6 lista privada desde vault ficticio: aplica, aislamiento, ausente no falla y no escribe en el vault', t => {
  const vault = vaultTemporal(t)
  escribir(vault, 'Proyecto X', 'Terminos privados - Release Notes Proyecto X.md', '---\ntipo: terminos-release-notes\nterminos:\n  - CN_Ejemplo\n  - Zafiro\npermitidos: [MarcaDemo]\n---\n')
  escribir(vault, 'Proyecto Y', 'Config - Release Notes Proyecto Y.md', '---\ntipo: config-release-notes\nschemaVersion: 1\n---\n')
  const antes = instantanea(vault)
  const nota = c => `Versión 1.0.0\n\n✅ Corregido\n- Mayor estabilidad en ${c}\n`
  const x = validar(nota('zafiro'), ['--proyecto', 'Proyecto X', '--vault', vault])
  assert.equal(x.code, 1)
  assert.ok(reglas(x).includes('termino-prohibido'))
  assert.equal(JSON.parse(x.out).listaPrivada, 'cargada')
  assert.equal(validar(nota('zafiro'), ['--proyecto', 'Proyecto Y', '--vault', vault]).code, 0)
  const sin = validar(nota('zafiro'), ['--proyecto', 'Proyecto Z', '--vault', vault])
  assert.equal(sin.code, 0)
  assert.equal(JSON.parse(sin.out).listaPrivada, 'ausente')
  assert.equal(validar(nota('MarcaDemo'), ['--proyecto', 'Proyecto X', '--vault', vault]).code, 0)
  assert.equal(instantanea(vault), antes, 'el CLI no debe escribir en el vault')
})

test('QA H6 vault ausente da código 4 y no crea nada; vault inexistente da 4', t => {
  const nota = OK
  assert.equal(validar(nota, ['--proyecto', 'Proyecto X']).code, 4)
  const dir = vaultTemporal(t)
  const r = validar(nota, ['--proyecto', 'Proyecto X', '--vault', path.join(dir, 'no-existe')])
  assert.equal(r.code, 4)
  assert.equal(fs.existsSync(path.join(dir, 'no-existe')), false)
})

test('QA H9 proyecto con ".." o separadores da código 2 y no sale del vault', t => {
  const vault = vaultTemporal(t)
  for (const p of ['..', '../Otro', 'A/../B', 'A\\B', 'CON']) {
    const r = validar(OK, ['--proyecto', p, '--vault', vault])
    assert.equal(r.code, 2, p)
  }
  assert.equal(validar(OK, ['--proyecto', 'X', '--organizacion', '..', '--vault', vault]).code, 2)
})

test('QA H0 audiencia inválida o ausente en el CLI da 2; inferirAudiencia cubre ambigüedad', () => {
  assert.equal(cli(['validar', '--stdin', '--audiencia', 'marketing'], OK).code, 2)
  assert.match(cli(['validar', '--stdin', '--audiencia', 'marketing'], OK).err, /tecnica, usuario/)
  assert.equal(cli(['validar', '--stdin'], OK).code, 2)
  assert.equal(cli(['validar', '--stdin', '--audiencia', 'TECNICA'], OK).code, 2)
  assert.equal(inferirAudiencia({}).preguntar, true)
  assert.equal(inferirAudiencia({ destino: 'desconocido' }).preguntar, true)
  assert.equal(inferirAudiencia({ modoContinuo: true }).audiencia, 'usuario')
  assert.equal(inferirAudiencia({ argAudiencia: 'marketing' }).error !== null, true)
  assert.ok(inferirAudiencia({ argAudiencia: 'usuario', destino: 'changelog' }).aviso)
})

test('QA H0 audiencia técnica conserva identificadores y no se valida editorialmente', () => {
  const r = cli(['validar', '--stdin', '--audiencia', 'tecnica', '--formato', 'json'], 'Fix OrderController en 3f2a9bc\n')
  assert.equal(r.code, 0)
  assert.equal(JSON.parse(r.out).aplicado, false)
})

test('QA H10 bloqueo de CI activado sin dueño se ignora; con dueño y fecha se respeta; por defecto desactivado', t => {
  const vault = vaultTemporal(t)
  const cfg = extra => `---\ntipo: config-release-notes\nschemaVersion: 1\nbloqueoCi: true\n${extra}---\n`
  escribir(vault, 'P1', 'Config - Release Notes P1.md', cfg(''))
  escribir(vault, 'P2', 'Config - Release Notes P2.md', cfg('bloqueoCiActivadoPor: agente\nbloqueoCiFecha: 2026-12-07\n'))
  escribir(vault, 'P3', 'Config - Release Notes P3.md', cfg('bloqueoCiActivadoPor: dueño\nbloqueoCiFecha: ayer\n'))
  escribir(vault, 'P4', 'Config - Release Notes P4.md', cfg('bloqueoCiActivadoPor: dueño\nbloqueoCiFecha: 2026-12-07\n'))
  for (const p of ['P1', 'P2', 'P3']) {
    const c = cargarConfigProyecto({ vault, env: {}, proyecto: p })
    assert.equal(c.config.bloqueoCi, false, p)
    assert.ok(c.avisos.some(a => /solo el dueño/.test(a)), p)
  }
  assert.equal(cargarConfigProyecto({ vault, env: {}, proyecto: 'P4' }).config.bloqueoCi, true)
  assert.equal(cargarConfigProyecto({ vault, env: {}, proyecto: 'Inexistente' }).config.bloqueoCi, false)
})

test('QA CLI: nota ausente da 3, determinismo byte a byte y exit 1 legible por automatización', t => {
  assert.equal(cli(['validar', '--archivo', path.join(os.tmpdir(), 'qa-no-existe.md'), '--audiencia', 'usuario', '--ci', '--version', '1.0.0']).code, 3)
  const mala = 'Release 1\n- patch GitHub\n'
  assert.equal(validar(mala).out, validar(mala).out)
  assert.equal(validar(mala).code, 1)
})
