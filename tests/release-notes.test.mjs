import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import {
  validarNotaUsuario, validarNota, separarPieTecnico, medirLinea, inferirAudiencia, resolverProyectoDestino, esSemver,
} from '../src/skills/release-notes/scripts/nota-usuario.mjs'
import { cargarConfigProyecto, parsearFrontmatter, validarNombre, ErrorConfig } from '../src/skills/release-notes/scripts/config-proyecto.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(ROOT, 'src/skills/release-notes/scripts/validar-nota.mjs')
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8')

const OK = 'Versión 2.0.0\n\n✅ Corregido\n- Mayor estabilidad al procesar pedidos\n\n🆕 Nuevo\n- Ahora puede consultar sus pedidos desde una sola pantalla\n'
const nota = (...lineas) => lineas.join('\n') + '\n'
const reglas = r => [...new Set(r.infracciones.map(i => i.regla))].sort()
const con = (r, regla) => r.infracciones.filter(i => i.regla === regla)
const puntoEn = linea => nota('Versión 1.0.0', '', '✅ Corregido', linea)

function tmp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-test-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}

function vaultFicticio(t, proyectos) {
  const vault = tmp(t)
  for (const [nombre, { config, terminos }] of Object.entries(proyectos)) {
    const carpeta = path.join(vault, 'GeboArt.Dev', 'Proyectos', nombre, 'Release Notes')
    fs.mkdirSync(carpeta, { recursive: true })
    if (config !== undefined) fs.writeFileSync(path.join(carpeta, `Config - Release Notes ${nombre}.md`), config)
    if (terminos !== undefined) fs.writeFileSync(path.join(carpeta, `Terminos privados - Release Notes ${nombre}.md`), terminos)
  }
  return vault
}

const TERMINOS_X = '---\ntipo: terminos-privados-release-notes\ntags: [proyecto-x, release-notes, privado]\nexportable: false\nterminos:\n  - CN_Ejemplo\n  - Zafiro\npermitidos:\n  - NombreDeMarcaEjemplo\n---\n'
const TERMINOS_Y = '---\ntipo: terminos-privados-release-notes\ntags: [proyecto-y, release-notes, privado]\nexportable: false\nterminos:\n  - Granate\n---\n'

function cli(args, opciones = {}) {
  const env = { ...process.env, ...opciones.env }
  if (!opciones.conVault) delete env.OBSIDIAN_VAULT_PATH
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', input: opciones.input, env })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

// ---------- Reglas del validador (cada regla: casos que pasan y casos que fallan) ----------

test('nota válida completa: 0 infracciones y resultado estructurado', () => {
  const r = validarNotaUsuario(OK)
  assert.equal(r.valida, true)
  assert.deepEqual(r.infracciones, [])
  assert.equal(r.schemaVersion, 1)
  assert.equal(r.audiencia, 'usuario')
  assert.equal(r.aplicado, true)
  assert.equal(r.version, '2.0.0')
  assert.equal(r.resumen.total, 0)
})

test('regla nota-sin-contenido: pasa con una sección y un punto; falla con texto vacío o solo cabecera', () => {
  assert.equal(con(validarNotaUsuario(OK), 'nota-sin-contenido').length, 0)
  const vacio = validarNotaUsuario('   \n\n')
  assert.deepEqual(reglas(vacio), ['nota-sin-contenido'])
  assert.equal(vacio.infracciones[0].linea, 0)
  assert.equal(vacio.valida, false)
  assert.deepEqual(reglas(validarNotaUsuario('')), ['nota-sin-contenido'])
  assert.deepEqual(reglas(validarNotaUsuario('Versión 1.0.0\n')), ['nota-sin-contenido'])
})

test('regla cabecera-version: acepta Versión X.Y.Z con o sin #, y prelanzamientos; rechaza Release v1.2, Version sin tilde y ausencia', () => {
  for (const cab of ['Versión 1.4.0', '## Versión 1.4.0', 'Versión 1.4.0-beta.1']) {
    assert.equal(con(validarNotaUsuario(nota(cab, '', '✅ Corregido', '- Mayor estabilidad')), 'cabecera-version').length, 0, cab)
  }
  for (const cab of ['Release v1.2', 'Version 1.2.0', 'Versión 1.2']) {
    const r = validarNotaUsuario(nota(cab, '', '✅ Corregido', '- Mayor estabilidad'))
    assert.equal(con(r, 'cabecera-version').length, 1, cab)
    assert.equal(con(r, 'cabecera-version')[0].linea, 1)
  }
  const sin = validarNotaUsuario(nota('✅ Corregido', '- Mayor estabilidad'))
  assert.equal(con(sin, 'cabecera-version').length, 1)
  assert.equal(con(sin, 'seccion-vacia').length, 0, 'la sección no se consume como cabecera')
  assert.equal(esSemver('1.4.0'), true)
  assert.equal(esSemver('1.4'), false)
})

test('regla version-no-coincide: pasa si coincide; falla si difiere', () => {
  const texto = nota('Versión 1.4.0', '', '✅ Corregido', '- Mayor estabilidad')
  assert.equal(con(validarNotaUsuario(texto, { version: '1.4.0' }), 'version-no-coincide').length, 0)
  const r = validarNotaUsuario(texto, { version: '1.4.1' })
  assert.equal(con(r, 'version-no-coincide').length, 1)
  assert.match(con(r, 'version-no-coincide')[0].detalle, /1\.4\.1/)
})

test('regla categoria-no-permitida: acepta las 4 categorías (también con U+FE0F y con #); rechaza Seguridad y Added', () => {
  const todas = nota('Versión 1.0.0', '', '## ✅ Corregido', '- Uno', '', '✨️ Mejorado', '- Dos', '', '🆕 Nuevo', '- Tres', '', '⚡️ Optimizado', '- Cuatro')
  assert.equal(con(validarNotaUsuario(todas), 'categoria-no-permitida').length, 0)
  assert.equal(validarNotaUsuario(todas).valida, true)
  for (const seccion of ['🔒 Seguridad', 'Added']) {
    const r = validarNotaUsuario(nota('Versión 1.0.0', '', seccion, '- Uno'))
    assert.equal(con(r, 'categoria-no-permitida').length, 1, seccion)
    assert.equal(con(r, 'categoria-no-permitida')[0].fragmento, seccion)
    assert.equal(con(r, 'categoria-no-permitida')[0].linea, 3)
  }
})

test('regla orden-categorias: pasa en orden; falla Nuevo antes que Corregido y sección repetida', () => {
  const orden = nota('Versión 1.0.0', '', '✅ Corregido', '- Uno', '', '✨ Mejorado', '- Dos', '', '🆕 Nuevo', '- Tres')
  assert.equal(con(validarNotaUsuario(orden), 'orden-categorias').length, 0)
  const invertido = validarNotaUsuario(nota('Versión 1.0.0', '', '🆕 Nuevo', '- Tres', '', '✅ Corregido', '- Uno'))
  assert.equal(con(invertido, 'orden-categorias').length, 1)
  assert.equal(con(invertido, 'orden-categorias')[0].linea, 6)
  const repetida = validarNotaUsuario(nota('Versión 1.0.0', '', '✅ Corregido', '- Uno', '', '✅ Corregido', '- Dos'))
  assert.equal(con(repetida, 'orden-categorias').length, 1)
})

test('regla seccion-vacia: pasa si la sección se omite; falla Optimizado sin viñetas', () => {
  assert.equal(con(validarNotaUsuario(OK), 'seccion-vacia').length, 0)
  const r = validarNotaUsuario(nota('Versión 1.0.0', '', '✅ Corregido', '- Uno', '', '⚡ Optimizado'))
  assert.equal(con(r, 'seccion-vacia').length, 1)
  assert.equal(con(r, 'seccion-vacia')[0].fragmento, '⚡ Optimizado')
  const intermedia = validarNotaUsuario(nota('Versión 1.0.0', '', '✅ Corregido', '', '🆕 Nuevo', '- Uno'))
  assert.equal(con(intermedia, 'seccion-vacia').length, 1)
})

test('regla punto-fuera-de-categoria: pasa bajo sección; falla viñeta antes de la primera sección', () => {
  assert.equal(con(validarNotaUsuario(OK), 'punto-fuera-de-categoria').length, 0)
  const r = validarNotaUsuario(nota('Versión 1.0.0', '', '- Suelto', '', '✅ Corregido', '- Uno'))
  assert.equal(con(r, 'punto-fuera-de-categoria').length, 1)
  assert.equal(con(r, 'punto-fuera-de-categoria')[0].linea, 3)
})

test('regla punto-demasiado-largo: pasa con puntos de 1 y 2 líneas; falla con 3 líneas', () => {
  const dos = puntoEn('- Primera línea del punto\n  segunda línea del punto')
  assert.equal(con(validarNotaUsuario(dos), 'punto-demasiado-largo').length, 0)
  assert.equal(con(validarNotaUsuario(puntoEn('- Un punto corto')), 'punto-demasiado-largo').length, 0)
  const tres = validarNotaUsuario(puntoEn('- Primera línea\n  segunda línea\n  tercera línea'))
  assert.equal(con(tres, 'punto-demasiado-largo').length, 1)
  assert.equal(con(tres, 'punto-demasiado-largo')[0].linea, 4)
  assert.equal(con(tres, 'categoria-no-permitida').length, 0, 'las continuaciones no son secciones')
})

test('regla longitud: 120 grafemas exactos (con emoji y viñeta) es válido; 121 falla y el detalle incluye 121', () => {
  const base = '- 🆕 '
  const l120 = base + 'x'.repeat(120 - medirLinea(base))
  const l121 = l120 + 'x'
  assert.equal(medirLinea(l120), 120)
  assert.equal(medirLinea(l121), 121)
  assert.equal(con(validarNotaUsuario(puntoEn(l120)), 'longitud').length, 0)
  const r = validarNotaUsuario(puntoEn(l121))
  assert.equal(con(r, 'longitud').length, 1)
  assert.match(con(r, 'longitud')[0].detalle, /121/)
  assert.equal(con(r, 'longitud')[0].linea, 4)
  assert.equal(medirLinea('👨‍👩‍👧 ok'), 4, 'una secuencia ZWJ cuenta como un grafema')
})

test('regla termino-prohibido (base): texto limpio pasa; una infracción por aparición, sin distinguir mayúsculas', () => {
  assert.equal(con(validarNotaUsuario(puntoEn('- Mayor estabilidad al procesar pedidos')), 'termino-prohibido').length, 0)
  for (const [texto, esperado] of [['- Se aplicó un patch al formulario', 'patch'], ['- Un Patch urgente', 'Patch'], ['- Cambios en GitHub', 'GitHub'], ['- Revisión de un Pull Request', 'Pull Request'], ['- Varios commits recientes', 'commits']]) {
    const r = validarNotaUsuario(puntoEn(texto))
    assert.equal(con(r, 'termino-prohibido').length, 1, texto)
    assert.equal(con(r, 'termino-prohibido')[0].fragmento, esperado)
    assert.equal(con(r, 'termino-prohibido')[0].linea, 4)
  }
  const dos = validarNotaUsuario(puntoEn('- patch y otro PATCH junto a un commit'))
  assert.equal(con(dos, 'termino-prohibido').length, 3)
  assert.equal(con(validarNotaUsuario(puntoEn('- Mejor compromiso con la calidad y parches visuales')), 'termino-prohibido').length, 0, 'límites de palabra')
})

test('regla termino-prohibido (privado): se aplica el término del proyecto y no se mezcla entre proyectos', () => {
  const texto = puntoEn('- Mejoras en Zafiro durante el registro')
  const x = validarNotaUsuario(texto, { terminosPrivados: ['CN_Ejemplo', 'Zafiro'] })
  assert.equal(con(x, 'termino-prohibido').length, 1)
  assert.equal(con(x, 'termino-prohibido')[0].fragmento, 'Zafiro')
  const y = validarNotaUsuario(texto, { terminosPrivados: ['Granate'] })
  assert.equal(con(y, 'termino-prohibido').length, 0)
  const regexLiteral = validarNotaUsuario(puntoEn('- Texto cualquiera'), { terminosPrivados: ['.*', '(a+)+$'] })
  assert.equal(con(regexLiteral, 'termino-prohibido').length, 0, 'los términos son literales, no patrones')
  const permitidosNoEximen = validarNotaUsuario(puntoEn('- Mejoras en Zafiro'), { terminosPrivados: ['Zafiro'], permitidos: ['Zafiro'] })
  assert.equal(con(permitidosNoEximen, 'termino-prohibido').length, 1)
})

test('regla identificador-tecnico: texto de negocio y marcas permitidas pasan; los identificadores fallan', () => {
  assert.equal(con(validarNotaUsuario(puntoEn('- Validación de información más confiable durante el registro')), 'identificador-tecnico').length, 0)
  const permitido = validarNotaUsuario(puntoEn('- Integración con NombreDeMarcaEjemplo'), { permitidos: ['nombredemarcaejemplo'] })
  assert.equal(con(permitido, 'identificador-tecnico').length, 0)
  assert.equal(con(validarNotaUsuario(puntoEn('- Integración con NombreDeMarcaEjemplo')), 'identificador-tecnico').length, 1)
  for (const id of ['NullReferenceException', 'OrderController', 'SP_Ejemplo', 'SQL_00_Ejemplo', '/api/orders', 'validate()', 'validateUser', 'a1b2c3d', 'https://ejemplo.test/ruta', '`config`', 'OrderService.cs']) {
    const r = validarNotaUsuario(puntoEn(`- Se ajustó ${id} del sistema`))
    assert.ok(con(r, 'identificador-tecnico').some(i => i.fragmento === id), id)
  }
  assert.equal(con(validarNotaUsuario(puntoEn('- Pedidos 1234567 y fechas 2026-12-07 y y/o opciones')), 'identificador-tecnico').length, 0, 'números, fechas y y/o no son identificadores')
})

test('regla identificador-ticket: sin tickets pasa; #123 y PROJ-45 fallan', () => {
  assert.equal(con(validarNotaUsuario(OK), 'identificador-ticket').length, 0)
  const r = validarNotaUsuario(puntoEn('- Corrección del cierre de sesión (#123) y de PROJ-45'))
  assert.deepEqual(con(r, 'identificador-ticket').map(i => i.fragmento), ['#123', 'PROJ-45'])
})

test('regla stack-trace: texto normal pasa; at Orders.Process (OrderService.cs:42) falla', () => {
  assert.equal(con(validarNotaUsuario(OK), 'stack-trace').length, 0)
  const r = validarNotaUsuario(nota('Versión 1.0.0', '', '✅ Corregido', '- Uno', 'at Orders.Process (OrderService.cs:42)'))
  assert.equal(con(r, 'stack-trace').length, 1)
  assert.equal(con(r, 'stack-trace')[0].linea, 5)
  const py = validarNotaUsuario(nota('Versión 1.0.0', '', '✅ Corregido', '- Uno', '  File "pedidos.py", line 12'))
  assert.equal(con(py, 'stack-trace').length, 1)
})

test('regla pie-tecnico-mal-delimitado y exención D3', () => {
  const pie = '\n<!-- pie-tecnico:inicio -->\n---\n### Verificación de integridad y procedencia\n- Publicado en GitHub, huella 3f2a9c1b7d4e5f60a1b2c3d4e5f60718293a4b5c y SHA256 e3b0c44298fc1c149afbf4c8996fb924\n- Historial: https://github.com/Ejemplo/Repo/blob/v1.0.0/CHANGELOG.md\n<!-- pie-tecnico:fin -->\n'
  const valida = validarNotaUsuario(nota('Versión 1.0.0', '', '✅ Corregido', '- Mayor estabilidad') + pie)
  assert.equal(valida.valida, true, JSON.stringify(valida.infracciones))
  const sinFin = validarNotaUsuario(nota('Versión 1.0.0', '', '✅ Corregido', '- Mayor estabilidad') + pie.replace('<!-- pie-tecnico:fin -->\n', ''))
  assert.equal(con(sinFin, 'pie-tecnico-mal-delimitado').length, 1)
  assert.ok(con(sinFin, 'termino-prohibido').length >= 1, 'sin delimitación válida se valida todo el texto')
  const duplicado = validarNotaUsuario(nota('Versión 1.0.0', '', '✅ Corregido', '- Mayor estabilidad') + pie + pie)
  assert.equal(con(duplicado, 'pie-tecnico-mal-delimitado').length, 1)
  const desordenado = separarPieTecnico('x\n<!-- pie-tecnico:fin -->\n<!-- pie-tecnico:inicio -->\n')
  assert.equal(desordenado.error.regla, 'pie-tecnico-mal-delimitado')
  const textoDespues = separarPieTecnico('x\n<!-- pie-tecnico:inicio -->\ny\n<!-- pie-tecnico:fin -->\ntexto extra\n')
  assert.equal(textoDespues.error.regla, 'pie-tecnico-mal-delimitado')
  const separado = separarPieTecnico('nota\n<!-- pie-tecnico:inicio -->\ny\n<!-- pie-tecnico:fin -->  \n')
  assert.equal(separado.error, null)
  assert.equal(separado.lineaInicioPie, 2)
  assert.equal(separado.nota, 'nota')
  const externo = validarNotaUsuario(nota('Versión 1.0.0', '', '✅ Corregido', '- Mejora en GitHub') + pie)
  assert.equal(con(externo, 'termino-prohibido').length, 1, 'un término técnico fuera del pie sí infringe')
  assert.equal(con(externo, 'termino-prohibido')[0].linea, 4)
  assert.equal(separarPieTecnico(OK).pie, null)
})

test('escenario H0: jerga técnica en la nota de usuario produce identificador técnico y término prohibido', () => {
  const r = validarNotaUsuario(puntoEn('- Se refactorizó SP_Ejemplo para corregir el commit anterior'))
  assert.equal(r.valida, false)
  assert.ok(reglas(r).includes('identificador-tecnico'))
  assert.ok(reglas(r).includes('termino-prohibido'))
  assert.ok(con(r, 'identificador-tecnico').some(i => i.fragmento === 'SP_Ejemplo'))
  assert.ok(con(r, 'termino-prohibido').some(i => i.fragmento === 'commit'))
})

test('determinismo: dos validaciones producen JSON idéntico byte a byte y las infracciones salen ordenadas', () => {
  const texto = nota('Release v1', '', '🆕 Nuevo', '- patch en OrderController #5', '', '✅ Corregido', '- commit en SP_Ejemplo')
  const a = JSON.stringify(validarNotaUsuario(texto, { terminosPrivados: ['Zafiro'] }))
  const b = JSON.stringify(validarNotaUsuario(texto, { terminosPrivados: ['Zafiro'] }))
  assert.equal(a, b)
  const lineas = validarNotaUsuario(texto).infracciones.map(i => i.linea)
  assert.deepEqual(lineas, [...lineas].sort((x, y) => x - y))
  assert.doesNotMatch(a, /[A-Za-z]:\\\\|\/home\//)
})

test('CRLF y normalización NFC no alteran el resultado', () => {
  assert.equal(validarNotaUsuario(OK.replace(/\n/g, '\r\n')).valida, true)
  assert.equal(validarNotaUsuario(OK.replace('Versión', 'Versión')).valida, true)
})

test('audiencia técnica: no aplica el validador editorial (valida: true, aplicado: false)', () => {
  const r = validarNota('Se corrigió OrderController (commit a1b2c3d)', { audiencia: 'tecnica' })
  assert.equal(r.valida, true)
  assert.equal(r.aplicado, false)
  assert.equal(r.audiencia, 'tecnica')
  assert.match(r.avisos[0], /no se aplica a la nota técnica/)
  assert.equal(validarNota('Release v1', { audiencia: 'usuario' }).valida, false)
})

// ---------- inferirAudiencia y resolverProyectoDestino ----------

test('inferirAudiencia: explícita prevalece (con aviso), destino changelog es técnica, release es usuario, continuo sin pista es usuario con supuesto', () => {
  assert.equal(inferirAudiencia({ argAudiencia: 'tecnica' }).audiencia, 'tecnica')
  const aviso = inferirAudiencia({ argAudiencia: 'usuario', destino: 'changelog' })
  assert.equal(aviso.audiencia, 'usuario')
  assert.match(aviso.aviso, /no coincide/)
  assert.equal(inferirAudiencia({ argAudiencia: 'usuario', destino: 'release' }).aviso, null)
  const cl = inferirAudiencia({ destino: 'changelog' })
  assert.equal(cl.audiencia, 'tecnica')
  assert.match(cl.motivo, /changelog/)
  for (const destino of ['release', 'archivo', 'comunicado']) assert.equal(inferirAudiencia({ destino }).audiencia, 'usuario', destino)
  const continuo = inferirAudiencia({ modoContinuo: true })
  assert.equal(continuo.audiencia, 'usuario')
  assert.match(continuo.motivo, /supuesto/)
})

test('inferirAudiencia: valor no válido da error con tecnica y usuario; supervisado sin pista pregunta', () => {
  const malo = inferirAudiencia({ argAudiencia: 'marketing' })
  assert.equal(malo.audiencia, null)
  assert.match(malo.error, /tecnica, usuario/)
  const duda = inferirAudiencia({})
  assert.equal(duda.audiencia, null)
  assert.equal(duda.preguntar, true)
})

test('resolverProyectoDestino: --proyecto gana; rango del repo usa la sesión; entrada libre pregunta o detiene', () => {
  assert.deepEqual(resolverProyectoDestino({ argProyecto: 'Proyecto X', proyectoSesion: 'TETE360', origenEntrada: 'repo' }), { proyecto: 'Proyecto X', motivo: 'indicado', preguntar: false, detener: false })
  const repo = resolverProyectoDestino({ proyectoSesion: 'TETE360', origenEntrada: 'repo' })
  assert.equal(repo.proyecto, 'TETE360')
  assert.equal(repo.motivo, 'repo de la sesión')
  const libre = resolverProyectoDestino({ proyectoSesion: 'TETE360', origenEntrada: 'libre' })
  assert.equal(libre.proyecto, null)
  assert.equal(libre.preguntar, true)
  assert.equal(libre.detener, false)
  const continuo = resolverProyectoDestino({ proyectoSesion: 'TETE360', origenEntrada: 'libre', modoContinuo: true })
  assert.equal(continuo.detener, true)
  assert.equal(continuo.preguntar, false)
})

// ---------- Configuración en un vault temporal ----------

test('config: sin configuración se aplican y listan los valores por defecto; lista ausente no falla', t => {
  const vault = vaultFicticio(t, { 'Proyecto Z': {} })
  const r = cargarConfigProyecto({ vault, proyecto: 'Proyecto Z' })
  assert.equal(r.configEncontrada, false)
  assert.equal(r.listaPrivada, 'ausente')
  assert.deepEqual(r.terminos, [])
  assert.equal(r.config.bloqueoCi, false)
  assert.ok(r.valoresPorDefecto.some(v => v.startsWith('bloqueoCi: false')))
  assert.ok(r.valoresPorDefecto.some(v => v.startsWith('destinoUsuario: chat-vault')))
  const sinCarpeta = cargarConfigProyecto({ vault, proyecto: 'Proyecto Nuevo' })
  assert.equal(sinCarpeta.listaPrivada, 'ausente')
})

test('config: bloqueoCi sin dueño y fecha se trata como false con aviso; con dueño y fecha se respeta', t => {
  const cfg = extra => `---\ntipo: config-release-notes\nschemaVersion: 1\nbloqueoCi: true\n${extra}---\n`
  const vault = vaultFicticio(t, { A: { config: cfg('') }, B: { config: cfg('bloqueoCiActivadoPor: dueño\nbloqueoCiFecha: 2026-12-07\n') } })
  const a = cargarConfigProyecto({ vault, proyecto: 'A' })
  assert.equal(a.config.bloqueoCi, false)
  assert.ok(a.avisos.some(x => /solo el dueño/.test(x)))
  assert.equal(cargarConfigProyecto({ vault, proyecto: 'B' }).config.bloqueoCi, true)
})

test('config: idioma distinto de es avisa; ruta de CHANGELOG inexistente informa la discrepancia y usa defectos', t => {
  const vault = vaultFicticio(t, { P: { config: '---\ntipo: config-release-notes\nidioma: en\nchangelogRuta: "docs/CHANGELOG.md"   # no existe\nchangelogFormato: propio\n---\n' } })
  const repo = tmp(t)
  const r = cargarConfigProyecto({ vault, proyecto: 'P', repoDir: repo })
  assert.equal(r.config.idioma, 'es')
  assert.equal(r.config.changelogRuta, '')
  assert.equal(r.config.changelogFormato, 'detectar')
  assert.ok(r.avisos.some(x => /Idioma/.test(x)))
  assert.ok(r.avisos.some(x => /Discrepancia/.test(x)))
})

test('config: rechaza rutas peligrosas en proyecto y organización', t => {
  const vault = vaultFicticio(t, {})
  for (const malo of ['..', '../fuera', 'a/b', 'a\\b', 'CON', 'nul.txt', 'x:y', '', ' x', 'x.']) {
    assert.throws(() => cargarConfigProyecto({ vault, proyecto: malo }), e => e instanceof ErrorConfig && e.codigo === 2, `proyecto "${malo}"`)
  }
  assert.throws(() => cargarConfigProyecto({ vault, organizacion: '..', proyecto: 'P' }), e => e.codigo === 2)
  assert.doesNotThrow(() => validarNombre('Proyecto X', 'Proyecto'))
  assert.doesNotThrow(() => validarNombre('GeboArt.Dev', 'Organización'))
})

test('config: vault inexistente o no indicado da código 4; frontmatter roto o fuera de esquema da código 5', t => {
  assert.throws(() => cargarConfigProyecto({ vault: path.join(tmp(t), 'no-existe'), proyecto: 'P' }), e => e.codigo === 4)
  assert.throws(() => cargarConfigProyecto({ env: {}, proyecto: 'P' }), e => e.codigo === 4)
  const roto = vaultFicticio(t, { P: { config: '---\nesto no es: [un frontmatter\n' } })
  assert.throws(() => cargarConfigProyecto({ vault: roto, proyecto: 'P' }), e => e.codigo === 5)
  const fuera = vaultFicticio(t, { P: { config: '---\ntipo: config-release-notes\ntipoProyecto: otro\n---\n' } })
  assert.throws(() => cargarConfigProyecto({ vault: fuera, proyecto: 'P' }), e => e.codigo === 5)
  const listaMala = vaultFicticio(t, { P: { terminos: '---\nterminos: Zafiro\n---\n' } })
  assert.throws(() => cargarConfigProyecto({ vault: listaMala, proyecto: 'P' }), e => e.codigo === 5)
})

test('config: parser mínimo de frontmatter (escalares, listas en bloque y en línea, comentarios)', () => {
  const d = parsearFrontmatter('---\ntipo: x\nactivo: true\nn: 3\ntags: [a, b]\nlista:\n  - uno\n  - "dos"\nvacio: ""   # nota\n---\ncuerpo')
  assert.deepEqual(d, { tipo: 'x', activo: true, n: 3, tags: ['a', 'b'], lista: ['uno', 'dos'], vacio: '' })
})

test('config: un enlace simbólico en los archivos Config y Terminos privados se rechaza con código 4 (I-01)', t => {
  const vault = vaultFicticio(t, { P: {} })
  const carpeta = path.join(vault, 'GeboArt.Dev', 'Proyectos', 'P', 'Release Notes')
  const externo = path.join(tmp(t), 'externo.md')
  fs.writeFileSync(externo, TERMINOS_X)
  try { fs.symlinkSync(externo, path.join(carpeta, 'Terminos privados - Release Notes P.md')) } catch { return t.skip('sin privilegios para crear enlaces simbólicos') }
  assert.throws(() => cargarConfigProyecto({ vault, proyecto: 'P' }), e => e instanceof ErrorConfig && e.codigo === 4)
  fs.rmSync(path.join(carpeta, 'Terminos privados - Release Notes P.md'))
  fs.writeFileSync(path.join(carpeta, 'Terminos privados - Release Notes P.md'), TERMINOS_X)
  fs.writeFileSync(externo, '---\ntipo: config-release-notes\n---\n')
  fs.symlinkSync(externo, path.join(carpeta, 'Config - Release Notes P.md'))
  assert.throws(() => cargarConfigProyecto({ vault, proyecto: 'P' }), e => e instanceof ErrorConfig && e.codigo === 4)
  fs.rmSync(path.join(carpeta, 'Config - Release Notes P.md'))
  const ok = cargarConfigProyecto({ vault, proyecto: 'P' })
  assert.equal(ok.listaPrivada, 'cargada')
  assert.equal(ok.configEncontrada, false, 'ENOENT sigue devolviendo ausente')
})

test('regla stack-trace: también se detecta con viñeta (M-01)', () => {
  const r = validarNotaUsuario(puntoEn('- at Orders.Process (OrderService.cs:42)'))
  assert.equal(con(r, 'stack-trace').length, 1)
})

test('config: se rechazan los enlaces simbólicos dentro del vault', t => {
  const vault = vaultFicticio(t, {})
  const externo = tmp(t)
  try { fs.symlinkSync(externo, path.join(vault, 'GeboArt.Dev', 'Proyectos'), 'junction') } catch { fs.mkdirSync(path.join(vault, 'GeboArt.Dev'), { recursive: true }); try { fs.symlinkSync(externo, path.join(vault, 'GeboArt.Dev', 'Proyectos')) } catch { return t.skip('sin permisos para crear enlaces simbólicos') } }
  assert.throws(() => cargarConfigProyecto({ vault, proyecto: 'P' }), e => e.codigo === 4)
})

test('aislamiento entre proyectos con vault temporal: el término de X no aplica a Y (CLI)', t => {
  const vault = vaultFicticio(t, { 'Proyecto X': { terminos: TERMINOS_X }, 'Proyecto Y': { terminos: TERMINOS_Y } })
  const archivo = path.join(tmp(t), 'n.md')
  fs.writeFileSync(archivo, puntoEn('- Mejoras en Zafiro durante el registro'))
  const x = cli(['validar', '--archivo', archivo, '--audiencia', 'usuario', '--proyecto', 'Proyecto X', '--vault', vault])
  assert.equal(x.code, 1)
  assert.match(x.out, /Proyecto destino: Proyecto X/)
  assert.match(x.out, /Lista privada: cargada/)
  assert.match(x.out, /\[término prohibido\] "Zafiro"/)
  const y = cli(['validar', '--archivo', archivo, '--audiencia', 'usuario', '--proyecto', 'Proyecto Y', '--vault', vault])
  assert.equal(y.code, 0, y.out)
  const marca = path.join(tmp(t), 'm.md')
  fs.writeFileSync(marca, puntoEn('- Integración con NombreDeMarcaEjemplo'))
  assert.equal(cli(['validar', '--archivo', marca, '--audiencia', 'usuario', '--proyecto', 'Proyecto X', '--vault', vault]).code, 0)
})

// ---------- CLI: códigos de salida ----------

test('CLI códigos: 0 válida, 1 inválida, JSON con esquema y sin escritura', t => {
  const dir = tmp(t)
  const ok = path.join(dir, 'ok.md')
  const mal = path.join(dir, 'mal.md')
  fs.writeFileSync(ok, OK)
  fs.writeFileSync(mal, puntoEn('- Se aplicó un patch'))
  const antes = fs.readdirSync(dir).sort()
  const bueno = cli(['validar', '--archivo', ok, '--audiencia', 'usuario', '--version', '2.0.0'])
  assert.equal(bueno.code, 0)
  assert.match(bueno.out, /Resultado: válida/)
  assert.match(bueno.out, /Lista privada: no-solicitada/)
  const malo = cli(['--archivo', mal, '--audiencia', 'usuario'])
  assert.equal(malo.code, 1, 'validar es el subcomando por defecto')
  assert.match(malo.out, /L4:\d+ \[término prohibido\] "patch"/)
  const json = JSON.parse(cli(['validar', '--archivo', mal, '--audiencia', 'usuario', '--formato', 'json']).out)
  assert.equal(json.schemaVersion, 1)
  assert.equal(json.valida, false)
  assert.equal(json.resumen.porRegla['termino-prohibido'], 1)
  assert.deepEqual(fs.readdirSync(dir).sort(), antes)
  const stdin = cli(['validar', '--stdin', '--audiencia', 'usuario'], { input: OK })
  assert.equal(stdin.code, 0)
  assert.equal(cli(['validar', '--archivo', mal, '--audiencia', 'tecnica']).code, 0)
})

test('CLI código 2: audiencia no válida, --ci con --proyecto, argumento desconocido, versión mal formada, entrada ambigua y nota enorme', t => {
  const dir = tmp(t)
  const ok = path.join(dir, 'ok.md')
  fs.writeFileSync(ok, OK)
  const marketing = cli(['validar', '--archivo', ok, '--audiencia', 'marketing'])
  assert.equal(marketing.code, 2)
  assert.match(marketing.err, /valores aceptados: tecnica, usuario/)
  assert.equal(cli(['validar', '--archivo', ok, '--audiencia', 'usuario', '--ci', '--proyecto', 'Proyecto X']).code, 2)
  assert.equal(cli(['validar', '--archivo', ok, '--audiencia', 'usuario', '--desconocido']).code, 2)
  assert.equal(cli(['validar', '--archivo', ok, '--audiencia', 'usuario', '--version', '1.2']).code, 2)
  assert.equal(cli(['validar', '--audiencia', 'usuario']).code, 2)
  assert.equal(cli(['otro', '--archivo', ok, '--audiencia', 'usuario']).code, 2)
  assert.equal(cli(['validar', '--archivo', ok]).code, 2)
  const grande = path.join(dir, 'grande.md')
  fs.writeFileSync(grande, 'a'.repeat(64 * 1024 + 1))
  assert.equal(cli(['validar', '--archivo', grande, '--audiencia', 'usuario']).code, 2)
})

test('CLI código 3: nota ausente; en CI el mensaje indica la versión', t => {
  const dir = tmp(t)
  const r = cli(['validar', '--archivo', path.join(dir, 'no-existe.md'), '--audiencia', 'usuario', '--ci', '--version', '1.4.0'])
  assert.equal(r.code, 3)
  assert.match(r.err, /falta la nota de usuario de la versión 1\.4\.0/)
})

test('CLI código 4: vault inexistente o sin ruta con --proyecto; código 5: configuración inválida; --ci no lee el vault', t => {
  const dir = tmp(t)
  const ok = path.join(dir, 'ok.md')
  fs.writeFileSync(ok, OK)
  assert.equal(cli(['validar', '--archivo', ok, '--audiencia', 'usuario', '--proyecto', 'Proyecto X', '--vault', path.join(dir, 'no-existe')]).code, 4)
  assert.equal(cli(['validar', '--archivo', ok, '--audiencia', 'usuario', '--proyecto', 'Proyecto X']).code, 4)
  const roto = vaultFicticio(t, { 'Proyecto X': { config: '---\nbloqueoCi: quizas\n---\n' } })
  assert.equal(cli(['validar', '--archivo', ok, '--audiencia', 'usuario', '--proyecto', 'Proyecto X', '--vault', roto]).code, 5)
  assert.equal(cli(['validar', '--archivo', ok, '--audiencia', 'usuario', '--proyecto', '../fuera', '--vault', roto]).code, 2)
  const ci = cli(['validar', '--archivo', ok, '--audiencia', 'usuario', '--ci', '--vault', path.join(dir, 'no-existe')])
  assert.equal(ci.code, 0)
  assert.match(ci.out, /Lista privada: omitida-ci/)
})

test('CLI: --permitir exime solo de identificador técnico y sin proyecto la lista queda no-solicitada', t => {
  const archivo = path.join(tmp(t), 'n.md')
  fs.writeFileSync(archivo, puntoEn('- Integración con NombreDeMarcaEjemplo'))
  assert.equal(cli(['validar', '--archivo', archivo, '--audiencia', 'usuario', '--ci']).code, 1)
  assert.equal(cli(['validar', '--archivo', archivo, '--audiencia', 'usuario', '--ci', '--permitir', 'NombreDeMarcaEjemplo']).code, 0)
})

test('CLI escanear: directorio sin términos devuelve 0; con Zafiro devuelve 1 con archivo:línea; respeta .gitignore y omite node_modules', t => {
  const vault = vaultFicticio(t, { 'Proyecto X': { terminos: TERMINOS_X } })
  const repo = tmp(t)
  fs.mkdirSync(path.join(repo, 'src'))
  fs.mkdirSync(path.join(repo, 'node_modules'))
  fs.mkdirSync(path.join(repo, 'build'))
  fs.writeFileSync(path.join(repo, 'src', 'a.md'), 'línea uno\nlínea dos\n')
  const limpio = cli(['escanear', '--dir', repo, '--proyecto', 'Proyecto X', '--vault', vault])
  assert.equal(limpio.code, 0)
  assert.match(limpio.out, /0 coincidencias/)
  fs.writeFileSync(path.join(repo, 'src', 'a.md'), 'línea uno\nmención de zafiro aquí\n')
  fs.writeFileSync(path.join(repo, 'node_modules', 'b.md'), 'Zafiro\n')
  fs.writeFileSync(path.join(repo, 'build', 'c.md'), 'Zafiro\n')
  fs.writeFileSync(path.join(repo, '.gitignore'), 'build/\n')
  const sucio = cli(['escanear', '--dir', repo, '--proyecto', 'Proyecto X', '--vault', vault])
  assert.equal(sucio.code, 1)
  assert.match(sucio.out, /^src\/a\.md:2 Zafiro$/m)
  assert.doesNotMatch(sucio.out, /node_modules|build/)
  const json = JSON.parse(cli(['escanear', '--dir', repo, '--proyecto', 'Proyecto X', '--vault', vault, '--formato', 'json']).out)
  assert.equal(json.total, 1)
  assert.deepEqual(json.coincidencias, [{ archivo: 'src/a.md', linea: 2, termino: 'Zafiro' }])
  assert.equal(cli(['escanear', '--dir', repo, '--vault', vault]).code, 2)
  assert.equal(cli(['escanear', '--dir', path.join(repo, 'nada'), '--proyecto', 'Proyecto X', '--vault', vault]).code, 3)
  assert.equal(cli(['escanear', '--dir', repo, '--proyecto', 'Proyecto X', '--vault', path.join(repo, 'x')]).code, 4)
})

// ---------- Distribución, workflow y notas del piloto ----------

test('distribución (H7): tras build --target all el skill llega a las 6 plataformas con scripts y reglas', () => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs'), '--target', 'all'], { encoding: 'utf8', cwd: ROOT })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const destinos = {
    'claude-code': 'dist/claude-code/equipo-dev/skills/release-notes',
    antigravity: 'dist/antigravity/equipo-dev/skills/release-notes',
    'vscode-agent': 'dist/vscode-agent/equipo-dev/skills/release-notes',
    copilot: 'dist/copilot/skills/release-notes',
    cursor: 'dist/cursor/skills/release-notes',
    codex: 'dist/codex/equipo-dev/skills/equipo-dev-release-notes',
  }
  for (const [plataforma, base] of Object.entries(destinos)) {
    for (const f of ['SKILL.md', 'scripts/validar-nota.mjs', 'scripts/nota-usuario.mjs', 'scripts/config-proyecto.mjs', 'references/regla-editorial.md']) {
      assert.ok(fs.existsSync(path.join(ROOT, base, f)), `${plataforma}: falta ${f}`)
    }
    assert.match(fs.readFileSync(path.join(ROOT, base, 'SKILL.md'), 'utf8'), /\/release-notes/)
  }
  const copilot = read('dist/copilot/.github/copilot-instructions.md')
  const cursor = read('dist/cursor/.cursorrules')
  for (const texto of [copilot, cursor]) {
    assert.match(texto, /Comunicación para usuario final/)
    assert.match(texto, /release-notes/)
    assert.match(texto, /validar-nota\.mjs/)
    assert.match(texto, /✅ Corregido/)
  }
  assert.match(read('src/skills/dev-rules/SKILL.md'), /## Comunicación para usuario final/)
  assert.match(read('src/skills/dev-rules/SKILL.md'), /exportable: false/)
})

test('distribución: Codex registra release-notes en SKILLS y el manifiesto sugiere el comando', async () => {
  const codex = await import('../scripts/codex.mjs')
  assert.equal(codex.SKILLS['release-notes'], 'equipo-dev-release-notes')
  const manifest = JSON.parse(read('src/manifest.json'))
  assert.ok(manifest.suggestedPrompts.some(p => p.startsWith('/release-notes ')))
  assert.equal(manifest.version, JSON.parse(read('package.json')).version)
})

test('skill: description con disparadores explícitos y comando documentado', () => {
  const skill = read('src/skills/release-notes/SKILL.md')
  const descripcion = /^description: (.*)$/m.exec(skill)[1]
  for (const d of ['notas de versión', 'release notes', 'changelog para usuarios', 'novedades', 'comunicado de despliegue']) assert.ok(descripcion.includes(d), d)
  assert.match(skill, /^name: release-notes$/m)
  assert.match(skill, /--audiencia tecnica\|usuario/)
  assert.match(skill, /Proyecto destino/)
  assert.match(skill, /BORRADOR - no validado/)
  assert.ok(fs.existsSync(path.join(ROOT, 'src/skills/release-notes/references/bloqueo-ci-clientes.md')))
})

function bloque(texto, nombre) {
  const i = texto.indexOf(`\n  ${nombre}:\n`)
  const resto = texto.slice(i + 1)
  const sig = resto.slice(1).search(/\n  [a-z]+:\n/)
  return sig === -1 ? resto : resto.slice(0, sig + 1)
}

test('workflow Equipo-Dev: build valida con --ci antes de publicar y publish compone el pie técnico delimitado sin validar', () => {
  const wf = read('.github/workflows/release.yml').replace(/\r\n/g, '\n')
  const build = bloque(wf, 'build')
  const publish = bloque(wf, 'publish')
  assert.match(build, /validar-nota\.mjs validar --archivo "\$NOTE" --version "\$VERSION" --audiencia usuario --ci/)
  assert.match(build, /NOTE="notas-de-version\/v\$\{VERSION\}\.md"/)
  assert.match(build, /cp "\$NOTE" dist\/release\/release-notes\.md/)
  assert.ok(build.indexOf('Verify CHANGELOG entry exists') < build.indexOf('Validate user release note'))
  assert.ok(build.indexOf('Validate user release note') < build.indexOf('Upload unsigned artifacts'))
  assert.doesNotMatch(build, /release-notes\.md\n.*awk/)
  assert.match(publish, /<!-- pie-tecnico:inicio -->/)
  assert.match(publish, /<!-- pie-tecnico:fin -->/)
  assert.match(publish, /Historial tecnico de esta version: https:\/\/github\.com\/GeboArt-Dev\/Equipo-Dev\/blob\/v%s\/CHANGELOG\.md/)
  assert.ok(publish.indexOf('cat dist/release/release-notes.md') < publish.indexOf('pie-tecnico:inicio'))
  assert.doesNotMatch(publish, /validar-nota/)
  assert.doesNotMatch(wf, /generate_release_notes/)
})

test('composición del release: la nota válida más el pie técnico delimitado sigue siendo válida (simula los printf del workflow)', () => {
  const wf = read('.github/workflows/release.yml').replace(/\r\n/g, '\n')
  const compose = bloque(wf, 'publish').split('- name: Compose release notes')[1].split('- name: Attest')[0]
  const impresos = [...compose.matchAll(/printf (?:-- )?'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\n/g, '\n').replace(/%s/g, 'VALOR0123'))
  assert.ok(impresos.length >= 7)
  const texto = read('notas-de-version/v0.10.0.md') + impresos.join('')
  const r = validarNotaUsuario(texto, { version: '0.10.0' })
  assert.equal(r.valida, true, JSON.stringify(r.infracciones))
  assert.match(texto, /github\.com/)
  assert.equal(separarPieTecnico(texto).error, null)
})

test('nota de versión del piloto (A1): notas-de-version/v<versión>.md existe, pasa el validador y se valida por CLI en modo CI', () => {
  const version = JSON.parse(read('package.json')).version
  const archivo = path.join(ROOT, 'notas-de-version', `v${version}.md`)
  assert.ok(fs.existsSync(archivo))
  const r = validarNotaUsuario(fs.readFileSync(archivo, 'utf8'), { version })
  assert.equal(r.valida, true, JSON.stringify(r.infracciones))
  assert.equal(cli(['validar', '--archivo', archivo, '--version', version, '--audiencia', 'usuario', '--ci']).code, 0)
  const faltante = cli(['validar', '--archivo', path.join(ROOT, 'notas-de-version', 'v99.0.0.md'), '--version', '99.0.0', '--audiencia', 'usuario', '--ci'])
  assert.equal(faltante.code, 3, 'sin nota el release se bloquea')
})

test('fixtures y fuentes publicadas: solo identificadores ficticios aprobados (D4)', () => {
  const permitidos = new Set(['SP_Ejemplo', 'CN_Ejemplo', 'SQL_00_Ejemplo'])
  const archivos = []
  const recorrer = dir => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) recorrer(p); else archivos.push(p) } }
  recorrer(path.join(ROOT, 'src/skills/release-notes'))
  archivos.push(path.join(ROOT, 'tests/release-notes.test.mjs'), path.join(ROOT, 'notas-de-version', 'v0.10.0.md'))
  for (const archivo of archivos) {
    const texto = fs.readFileSync(archivo, 'utf8')
    for (const m of texto.matchAll(/\b(?:SP|CN|SQL|TB|VW|FN|TBL|USP)_[A-Za-z0-9_]+/g)) assert.ok(permitidos.has(m[0]), `${path.relative(ROOT, archivo)}: ${m[0]}`)
    assert.doesNotMatch(texto, /OBSIDIAN_API_KEY\s*=|sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}/)
  }
})
