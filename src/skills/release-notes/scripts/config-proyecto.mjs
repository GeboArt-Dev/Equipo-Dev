// Carga de configuración y lista privada por proyecto desde el vault. Solo lectura, sin dependencias.
import fs from 'node:fs'
import path from 'node:path'

const DISPOSITIVOS = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i
const RESERVADOS = /[<>:"|?*\\/\u0000-\u001f]/u

export const DEFECTOS = Object.freeze({
  schemaVersion: 1,
  tipoProyecto: 'cliente',
  idioma: 'es',
  changelogRuta: '',
  changelogFormato: 'detectar',
  destinoUsuario: 'chat-vault',
  destinoUsuarioRuta: '',
  fuenteVersion: '',
  bloqueoCi: false,
  bloqueoCiActivadoPor: '',
  bloqueoCiFecha: '',
})

const ENUMS = {
  tipoProyecto: ['cliente', 'propio'],
  changelogFormato: ['detectar', 'keep-a-changelog', 'propio'],
  destinoUsuario: ['chat-vault', 'release-github', 'release-gitlab', 'archivo', 'comunicado'],
}

/** Error de configuración con código de salida del CLI. */
export class ErrorConfig extends Error {
  /** @param {number} codigo @param {string} mensaje */
  constructor(codigo, mensaje) {
    super(mensaje)
    this.name = 'ErrorConfig'
    this.codigo = codigo
  }
}

/**
 * Rechaza nombres de proyecto u organización con separadores, `..`, caracteres reservados o dispositivos.
 * @param {string} nombre
 * @param {string} etiqueta
 * @returns {string}
 */
export function validarNombre(nombre, etiqueta) {
  const n = typeof nombre === 'string' ? nombre : ''
  if (!n.trim() || n !== n.trim() || n.includes('..') || RESERVADOS.test(n) || /[. ]$/.test(n) || DISPOSITIVOS.test(n) || n.length > 120) {
    throw new ErrorConfig(2, `${etiqueta} no válido: no puede estar vacío ni contener separadores, "..", caracteres reservados o nombres de dispositivo`)
  }
  return n
}

function escalar(valor) {
  const v = valor.trim()
  if (v === '') return ''
  const dq = /^"((?:[^"\\]|\\.)*)"\s*(?:#.*)?$/.exec(v)
  if (dq) return dq[1].replace(/\\(.)/g, '$1')
  const sq = /^'([^']*)'\s*(?:#.*)?$/.exec(v)
  if (sq) return sq[1]
  const sinComentario = v.replace(/\s+#.*$/, '').trim()
  if (sinComentario === 'true') return true
  if (sinComentario === 'false') return false
  if (/^-?\d+$/.test(sinComentario)) return Number(sinComentario)
  if (sinComentario.startsWith('[') && sinComentario.endsWith(']')) {
    const interior = sinComentario.slice(1, -1).trim()
    return interior === '' ? [] : interior.split(',').map(x => escalar(x))
  }
  if (/^[\[\]{}|>&*!%@`]/.test(sinComentario) && !sinComentario.startsWith('[')) throw new ErrorConfig(5, `Frontmatter con valor no soportado: ${sinComentario.slice(0, 30)}`)
  return sinComentario
}

/**
 * Parser mínimo de frontmatter plano: escalares, listas en línea y listas en bloque.
 * @param {string} texto
 * @returns {Record<string, unknown>}
 */
export function parsearFrontmatter(texto) {
  const lineas = String(texto).replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n')
  if (lineas[0].trim() !== '---') throw new ErrorConfig(5, 'Frontmatter ausente: la nota debe empezar con ---')
  const fin = lineas.findIndex((l, i) => i > 0 && l.trim() === '---')
  if (fin === -1) throw new ErrorConfig(5, 'Frontmatter sin cierre ---')
  const datos = {}
  let lista = null
  for (const linea of lineas.slice(1, fin)) {
    if (linea.trim() === '' || linea.trim().startsWith('#')) continue
    if (/\t/.test(linea)) throw new ErrorConfig(5, 'Frontmatter con tabulaciones no soportadas')
    const item = /^\s+-\s+(.*)$/.exec(linea)
    if (item) {
      if (!lista) throw new ErrorConfig(5, 'Frontmatter con elemento de lista sin clave')
      datos[lista].push(escalar(item[1]))
      continue
    }
    const par = /^([A-Za-z][A-Za-z0-9_-]*):(?:\s+(.*))?$/.exec(linea)
    if (!par) throw new ErrorConfig(5, `Frontmatter ilegible: ${linea.slice(0, 40)}`)
    if (par[2] === undefined || par[2].trim() === '') { datos[par[1]] = []; lista = par[1] } else { datos[par[1]] = escalar(par[2]); lista = null }
  }
  return datos
}

function listaDeTextos(valor, campo) {
  if (valor === undefined || valor === '') return []
  if (!Array.isArray(valor) || valor.some(x => typeof x !== 'string' || x.trim() === '')) throw new ErrorConfig(5, `Campo "${campo}" fuera de esquema: se espera una lista de textos`)
  return valor
}

/**
 * Resuelve la ruta del vault: argumento explícito y luego variable de entorno.
 * @param {object} entrada [campos: vault: string, env: Record<string,string|undefined>]
 * @returns {string|null}
 */
export function resolverVault({ vault, env = process.env } = {}) {
  const candidato = vault || env.OBSIDIAN_VAULT_PATH
  return candidato ? path.resolve(candidato) : null
}

function verificarSinEnlaces(raiz, destino) {
  let actual = raiz
  for (const parte of path.relative(raiz, destino).split(path.sep).filter(Boolean)) {
    actual = path.join(actual, parte)
    let st
    try { st = fs.lstatSync(actual) } catch (e) { if (e.code === 'ENOENT') return false; throw new ErrorConfig(4, `Vault no legible: ${e.code ?? 'error de lectura'}`) }
    if (st.isSymbolicLink()) throw new ErrorConfig(4, 'Ruta del vault rechazada: contiene un enlace simbólico')
  }
  return true
}

function leerNota(archivo) {
  try {
    const st = fs.lstatSync(archivo)
    if (st.isSymbolicLink() || !st.isFile()) throw new ErrorConfig(4, 'Archivo del vault rechazado: debe ser un archivo normal, no un enlace simbólico')
    return fs.readFileSync(archivo, 'utf8')
  } catch (e) {
    if (e instanceof ErrorConfig) throw e
    if (e.code === 'ENOENT') return null
    throw new ErrorConfig(4, `Vault no legible: ${e.code ?? 'error de lectura'}`)
  }
}

/**
 * Carga la configuración y la lista privada de un proyecto (solo lectura).
 * @param {object} entrada [campos: vault: string, env: object, organizacion: string, proyecto: string, repoDir: string]
 * @returns {object} [campos: config: object, valoresPorDefecto: string[], avisos: string[], terminos: string[], permitidos: string[], listaPrivada: 'cargada'|'ausente', configEncontrada: boolean]
 */
export function cargarConfigProyecto({ vault, env, organizacion = 'GeboArt.Dev', proyecto, repoDir } = {}) {
  validarNombre(proyecto, 'Proyecto')
  validarNombre(organizacion, 'Organización')
  const raiz = resolverVault({ vault, env })
  if (!raiz) throw new ErrorConfig(4, 'Vault no disponible: indique --vault o defina OBSIDIAN_VAULT_PATH')
  let st
  try { st = fs.lstatSync(raiz) } catch { throw new ErrorConfig(4, 'Vault no disponible: la ruta no existe') }
  if (!st.isDirectory()) throw new ErrorConfig(4, 'Vault no disponible: la ruta no es un directorio')
  const carpeta = path.join(raiz, organizacion, 'Proyectos', proyecto, 'Release Notes')
  const dentro = path.relative(path.join(raiz, organizacion, 'Proyectos'), carpeta)
  if (dentro.startsWith('..') || path.isAbsolute(dentro)) throw new ErrorConfig(2, 'Proyecto no válido: la ruta sale del vault')
  const existe = verificarSinEnlaces(raiz, carpeta)
  const textoConfig = existe ? leerNota(path.join(carpeta, `Config - Release Notes ${proyecto}.md`)) : null
  const textoTerminos = existe ? leerNota(path.join(carpeta, `Terminos privados - Release Notes ${proyecto}.md`)) : null

  const avisos = []
  const valoresPorDefecto = []
  let config = { ...DEFECTOS }
  if (textoConfig === null) {
    valoresPorDefecto.push(...Object.entries(DEFECTOS).filter(([k]) => k !== 'schemaVersion').map(([k, v]) => `${k}: ${v === '' ? '(vacío)' : v}`))
    avisos.push('Sin configuración de notas de versión para el proyecto: se aplican los valores por defecto')
  } else {
    const datos = parsearFrontmatter(textoConfig)
    if (datos.tipo !== undefined && datos.tipo !== 'config-release-notes') throw new ErrorConfig(5, 'Campo "tipo" fuera de esquema: se espera config-release-notes')
    if (datos.schemaVersion !== undefined && datos.schemaVersion !== 1) throw new ErrorConfig(5, 'Campo "schemaVersion" fuera de esquema: se espera 1')
    for (const campo of Object.keys(DEFECTOS)) {
      if (datos[campo] === undefined) continue
      const v = datos[campo]
      if (campo === 'bloqueoCi') { if (typeof v !== 'boolean') throw new ErrorConfig(5, 'Campo "bloqueoCi" fuera de esquema: se espera true o false'); config.bloqueoCi = v; continue }
      if (campo === 'schemaVersion') continue
      if (typeof v !== 'string') throw new ErrorConfig(5, `Campo "${campo}" fuera de esquema: se espera texto`)
      if (ENUMS[campo] && !ENUMS[campo].includes(v)) throw new ErrorConfig(5, `Campo "${campo}" fuera de esquema: valores aceptados ${ENUMS[campo].join(', ')}`)
      config[campo] = v
    }
    if (/^(?:[\\/]|[A-Za-z]:)/.test(config.changelogRuta) || config.changelogRuta.split(/[\\/]/).includes('..')) throw new ErrorConfig(5, 'Campo "changelogRuta" fuera de esquema: debe ser relativa al repo y sin ".."')
    if (config.idioma !== 'es') { avisos.push(`Idioma "${config.idioma}" no soportado en esta iteración: se usa "es"`); config.idioma = 'es' }
    if (config.bloqueoCi && (config.bloqueoCiActivadoPor !== 'dueño' || !/^\d{4}-\d{2}-\d{2}$/.test(config.bloqueoCiFecha))) {
      config.bloqueoCi = false
      avisos.push('bloqueoCi ignorado (se trata como false): solo el dueño puede activar el bloqueo, con bloqueoCiActivadoPor: dueño y bloqueoCiFecha AAAA-MM-DD')
    }
    if (config.changelogRuta && repoDir && !fs.existsSync(path.join(repoDir, config.changelogRuta))) {
      avisos.push(`Discrepancia: la ruta de CHANGELOG configurada (${config.changelogRuta}) no existe en el repo; se aplican los valores por defecto`)
      config.changelogRuta = DEFECTOS.changelogRuta
      config.changelogFormato = DEFECTOS.changelogFormato
    }
  }
  let terminos = []
  let permitidos = []
  if (textoTerminos !== null) {
    const datos = parsearFrontmatter(textoTerminos)
    terminos = listaDeTextos(datos.terminos, 'terminos')
    permitidos = listaDeTextos(datos.permitidos, 'permitidos')
  }
  return { config, valoresPorDefecto, avisos, terminos, permitidos, listaPrivada: textoTerminos === null ? 'ausente' : 'cargada', configEncontrada: textoConfig !== null }
}
