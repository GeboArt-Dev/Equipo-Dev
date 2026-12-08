#!/usr/bin/env node
// CLI del validador editorial: subcomandos `validar` y `escanear`. Solo lee; nunca escribe.
import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'
import { validarNota, esSemver, regexTerminoLiteral } from './nota-usuario.mjs'
import { cargarConfigProyecto, ErrorConfig } from './config-proyecto.mjs'

const MAX_BYTES = 64 * 1024
const MAX_ARCHIVO_ESCANEO = 2 * 1024 * 1024
const OMITIR_DIRS = new Set(['.git', 'node_modules'])

const OPCIONES = {
  archivo: { type: 'string' },
  stdin: { type: 'boolean' },
  audiencia: { type: 'string' },
  version: { type: 'string' },
  proyecto: { type: 'string' },
  vault: { type: 'string' },
  organizacion: { type: 'string' },
  ci: { type: 'boolean' },
  permitir: { type: 'string', multiple: true },
  formato: { type: 'string' },
  dir: { type: 'string' },
}

class ErrorUso extends Error {
  constructor(codigo, mensaje) { super(mensaje); this.codigo = codigo }
}

function globARegex(patron) {
  const cuerpo = patron.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]').replace(/\u0000/g, '.*')
  return new RegExp(`^${cuerpo}$`)
}

function cargarIgnorados(dir) {
  let texto = ''
  try { texto = fs.readFileSync(path.join(dir, '.gitignore'), 'utf8') } catch { return () => false }
  const reglas = texto.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#') && !l.startsWith('!')).map(l => {
    const soloDir = l.endsWith('/')
    const anclado = l.startsWith('/') || l.replace(/\/$/, '').includes('/')
    const limpio = l.replace(/^\//, '').replace(/\/$/, '')
    return { soloDir, anclado, re: globARegex(limpio) }
  })
  return (rel, esDir) => reglas.some(r => (!r.soloDir || esDir) && (r.anclado ? r.re.test(rel) : r.re.test(rel.split('/').pop())))
}

function recorrer(dir, ignorado, base = dir, acumulado = []) {
  const entradas = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  for (const e of entradas) {
    const completa = path.join(dir, e.name)
    const rel = path.relative(base, completa).split(path.sep).join('/')
    if (e.isSymbolicLink()) continue
    if (e.isDirectory()) {
      if (OMITIR_DIRS.has(e.name) || ignorado(rel, true)) continue
      recorrer(completa, ignorado, base, acumulado)
    } else if (e.isFile() && !ignorado(rel, false)) acumulado.push({ completa, rel })
  }
  return acumulado
}

function escanear(opts, io) {
  if (!opts.dir) throw new ErrorUso(2, 'escanear requiere --dir')
  if (!opts.proyecto) throw new ErrorUso(2, 'escanear requiere --proyecto')
  let cfg
  try { cfg = cargarConfigProyecto({ vault: opts.vault, env: io.env, organizacion: opts.organizacion, proyecto: opts.proyecto }) } catch (e) {
    if (e instanceof ErrorConfig) throw new ErrorUso(e.codigo, e.message)
    throw e
  }
  const dir = path.resolve(opts.dir)
  let archivos
  try { archivos = recorrer(dir, cargarIgnorados(dir)) } catch { throw new ErrorUso(3, 'Directorio no encontrado o ilegible') }
  const regexes = cfg.terminos.map(t => ({ t, re: regexTerminoLiteral(t) }))
  const coincidencias = []
  if (regexes.length) {
    for (const { completa, rel } of archivos) {
      let datos
      try { if (fs.statSync(completa).size > MAX_ARCHIVO_ESCANEO) continue; datos = fs.readFileSync(completa) } catch { continue }
      if (datos.subarray(0, 8000).includes(0)) continue
      datos.toString('utf8').split(/\r?\n/).forEach((linea, i) => {
        for (const { t, re } of regexes) if (re.test(linea)) coincidencias.push({ archivo: rel, linea: i + 1, termino: t })
      })
    }
  }
  coincidencias.sort((a, b) => (a.archivo < b.archivo ? -1 : a.archivo > b.archivo ? 1 : 0) || a.linea - b.linea || (a.termino < b.termino ? -1 : 1))
  if (opts.formato === 'json') io.out(JSON.stringify({ schemaVersion: 1, proyecto: opts.proyecto, listaPrivada: cfg.listaPrivada, total: coincidencias.length, coincidencias }, null, 2))
  else {
    io.out(`Proyecto destino: ${opts.proyecto}`)
    io.out(`Lista privada: ${cfg.listaPrivada}`)
    for (const c of coincidencias) io.out(`${c.archivo}:${c.linea} ${c.termino}`)
    io.out(coincidencias.length ? `Escaneo: ${coincidencias.length} coincidencia(s)` : 'Escaneo: 0 coincidencias')
  }
  return coincidencias.length ? 1 : 0
}

function leerNota(opts, io) {
  let datos
  try { datos = opts.stdin ? io.leerStdin() : fs.readFileSync(opts.archivo) } catch {
    const msg = opts.ci && opts.version ? `falta la nota de usuario de la versión ${opts.version}` : 'nota no encontrada o ilegible'
    throw new ErrorUso(3, msg)
  }
  if (datos.length > MAX_BYTES) throw new ErrorUso(2, `La nota excede ${MAX_BYTES} bytes`)
  return datos.toString('utf8')
}

function validar(opts, io) {
  if (!opts.audiencia) throw new ErrorUso(2, 'Falta --audiencia; valores aceptados: tecnica, usuario')
  if (!['tecnica', 'usuario'].includes(opts.audiencia)) throw new ErrorUso(2, `Audiencia no válida "${opts.audiencia}"; valores aceptados: tecnica, usuario`)
  if (opts.version !== undefined && !esSemver(opts.version)) throw new ErrorUso(2, `Versión mal formada "${opts.version}"; se espera X.Y.Z`)
  if (opts.ci && opts.proyecto) throw new ErrorUso(2, '--ci es incompatible con --proyecto (el modo CI no usa el vault)')
  if (!!opts.archivo === !!opts.stdin) throw new ErrorUso(2, 'Indique exactamente una entrada: --archivo <ruta> o --stdin')
  const texto = leerNota(opts, io)
  const permitidos = [...(opts.permitir ?? [])]
  let terminosPrivados = []
  let listaPrivada = opts.ci ? 'omitida-ci' : 'no-solicitada'
  const avisos = []
  if (opts.audiencia === 'usuario' && opts.proyecto && !opts.ci) {
    let cfg
    try { cfg = cargarConfigProyecto({ vault: opts.vault, env: io.env, organizacion: opts.organizacion, proyecto: opts.proyecto }) } catch (e) {
      if (e instanceof ErrorConfig) throw new ErrorUso(e.codigo, e.message)
      throw e
    }
    terminosPrivados = cfg.terminos
    permitidos.push(...cfg.permitidos)
    listaPrivada = cfg.listaPrivada
    avisos.push(...cfg.avisos)
    if (cfg.listaPrivada === 'ausente') avisos.push('Lista privada ausente: solo se aplican las reglas base')
  }
  const resultado = validarNota(texto, { audiencia: opts.audiencia, version: opts.version, terminosPrivados, permitidos })
  resultado.proyecto = opts.proyecto ?? null
  if (opts.audiencia === 'usuario') resultado.listaPrivada = listaPrivada
  resultado.avisos.push(...avisos)
  if (opts.formato === 'json') io.out(JSON.stringify(resultado, null, 2))
  else {
    io.out(`Proyecto destino: ${resultado.proyecto ?? '(no indicado)'}`)
    io.out(`Lista privada: ${resultado.listaPrivada}`)
    io.out(`Audiencia: ${resultado.audiencia}`)
    for (const a of resultado.avisos) io.out(`Aviso: ${a}`)
    for (const i of resultado.infracciones) io.out(`L${i.linea}:${i.columna ?? 1} [${i.etiqueta}] "${i.fragmento}"${i.detalle ? ` ${i.detalle}` : ''}`)
    io.out(resultado.valida ? 'Resultado: válida' : `Resultado: inválida (${resultado.resumen.total} infracciones)`)
  }
  return resultado.valida ? 0 : 1
}

/**
 * Punto de entrada testeable del CLI.
 * @param {string[]} argv
 * @param {object} [entorno] campos: env, out, err, leerStdin
 * @returns {number} código de salida
 */
export function main(argv, entorno = {}) {
  const io = { env: entorno.env ?? process.env, out: entorno.out ?? (t => process.stdout.write(`${t}\n`)), err: entorno.err ?? (t => process.stderr.write(`${t}\n`)), leerStdin: entorno.leerStdin ?? (() => fs.readFileSync(0)) }
  try {
    const { values, positionals } = parseArgs({ args: argv, options: OPCIONES, allowPositionals: true, strict: true })
    if (positionals.length > 1 || (positionals[0] && !['validar', 'escanear'].includes(positionals[0]))) throw new ErrorUso(2, `Subcomando desconocido "${positionals[0]}"; use validar o escanear`)
    if (values.formato !== undefined && !['texto', 'json'].includes(values.formato)) throw new ErrorUso(2, 'Formato no válido; valores aceptados: texto, json')
    return positionals[0] === 'escanear' ? escanear(values, io) : validar(values, io)
  } catch (e) {
    if (e instanceof ErrorUso) { io.err(`Error: ${e.message}`); return e.codigo }
    if (e?.code?.startsWith('ERR_PARSE_ARGS')) { io.err(`Error de uso: ${e.message}`); return 2 }
    io.err('Error interno al ejecutar el validador')
    return 2
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = main(process.argv.slice(2))
