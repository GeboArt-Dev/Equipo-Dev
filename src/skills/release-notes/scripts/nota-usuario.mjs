// Módulo puro (sin I/O) del validador editorial de notas de versión para usuario final.

export const CATEGORIAS = ['✅ Corregido', '✨ Mejorado', '🆕 Nuevo', '⚡ Optimizado']
export const MAX_GRAFEMAS = 120
export const MAX_LINEAS_PUNTO = 2
export const MARCA_PIE_INICIO = '<!-- pie-tecnico:inicio -->'
export const MARCA_PIE_FIN = '<!-- pie-tecnico:fin -->'

const ETIQUETAS = {
  'nota-sin-contenido': 'nota sin contenido',
  'cabecera-version': 'cabecera de versión',
  'version-no-coincide': 'versión no coincide',
  'categoria-no-permitida': 'categoría no permitida',
  'orden-categorias': 'orden de categorías',
  'seccion-vacia': 'sección vacía',
  'punto-fuera-de-categoria': 'punto fuera de categoría',
  'punto-demasiado-largo': 'punto demasiado largo',
  longitud: 'longitud',
  'termino-prohibido': 'término prohibido',
  'identificador-tecnico': 'identificador técnico',
  'identificador-ticket': 'identificador de ticket',
  'stack-trace': 'stack trace',
  'pie-tecnico-mal-delimitado': 'pie técnico mal delimitado',
}

const SEMVER = '\\d+\\.\\d+\\.\\d+(?:-[0-9A-Za-z.-]+)?'
const RE_CABECERA = new RegExp(`^(?:#{1,6} )?Versión (${SEMVER})$`, 'u')
const RE_SEMVER = new RegExp(`^${SEMVER}$`)
const B_IZQ = '(?<![\\p{L}\\p{N}_])'
const B_DER = '(?![\\p{L}\\p{N}_])'

const TERMINOS_BASE = [
  new RegExp(`${B_IZQ}github${B_DER}`, 'giu'),
  new RegExp(`${B_IZQ}pull\\s+requests?${B_DER}`, 'giu'),
  new RegExp(`${B_IZQ}commits?${B_DER}`, 'giu'),
  new RegExp(`${B_IZQ}patch(?:es)?${B_DER}`, 'giu'),
]

const HEURISTICAS_TECNICAS = [
  new RegExp(`${B_IZQ}\\p{Lu}\\p{Ll}+(?:\\p{Lu}\\p{Ll}+)+${B_DER}`, 'gu'),
  new RegExp(`${B_IZQ}\\p{Ll}+(?:\\p{Lu}\\p{Ll}*\\p{N}*)+${B_DER}`, 'gu'),
  new RegExp(`${B_IZQ}[\\p{L}\\p{N}]+(?:_[\\p{L}\\p{N}]+)+${B_DER}`, 'gu'),
  /(?<![\p{L}\p{N}_])[\p{L}_][\p{L}\p{N}_.]*\(\s*\)/gu,
  /(?<![\p{L}\p{N}_/])\/[\p{L}\p{N}_.-]+(?:\/[\p{L}\p{N}_.-]+)+/gu,
  /https?:\/\/[^\s)>\]]+/giu,
  /`[^`\n]+`/gu,
  new RegExp(`(?<![\\p{L}\\p{N}_-])[\\p{L}\\p{N}_-]+\\.(?:cs|js|mjs|ts|py|java|sql|json|yml)${B_DER}`, 'giu'),
]
const RE_HASH = new RegExp(`${B_IZQ}[0-9a-fA-F]{7,40}${B_DER}`, 'gu')
const RE_TICKET = [/#\d+/gu, /(?<![A-Za-z0-9_])[A-Z][A-Z0-9]{1,9}-\d+(?![A-Za-z0-9_])/gu]
const RE_STACK = [/^\s*(?:[-*]\s+)?at\s+\S[^()]*\([^()]*:\d+(?::\d+)?\)/u, /File "[^"\n]+", line \d+/u, /^\s*\S+\.\w+:\d+(?::\d+)?\s*$/u]

const segmentador = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

/**
 * Mide una línea en grafemas (un emoji cuenta 1; viñeta y sangría incluidas).
 * @param {string} linea
 * @returns {number}
 */
export function medirLinea(linea) {
  let n = 0
  for (const _ of segmentador.segment(String(linea))) n++
  return n
}

/**
 * Convierte un término literal en regex con límites de palabra Unicode, sin distinguir mayúsculas.
 * @param {string} termino
 * @returns {RegExp}
 */
export function regexTerminoLiteral(termino) {
  const escapado = String(termino).replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&')
  return new RegExp(`${B_IZQ}${escapado}${B_DER}`, 'giu')
}

const normalizar = texto => String(texto).normalize('NFC').replace(/\r\n?/g, '\n')
const sinSelector = texto => texto.replace(/️/gu, '')
const columnaDe = (linea, indice) => [...linea.slice(0, indice)].length + 1

function infraccion(linea, columna, regla, fragmento, detalle) {
  const base = { linea, columna, regla, etiqueta: ETIQUETAS[regla], fragmento }
  return detalle === undefined ? base : { ...base, detalle }
}

/**
 * Separa la nota de usuario del pie técnico delimitado por comentarios HTML.
 * @param {string} texto
 * @returns {object} [campos: nota: string, pie: string|null, lineaInicioPie: number|null, error: object|null]
 */
export function separarPieTecnico(texto) {
  const lineas = normalizar(texto).split('\n')
  const inicios = []
  const fines = []
  let mezclado = null
  lineas.forEach((l, i) => {
    const t = l.trim()
    if (t === MARCA_PIE_INICIO) inicios.push(i)
    else if (t === MARCA_PIE_FIN) fines.push(i)
    else if (l.includes('pie-tecnico:')) mezclado = mezclado ?? i
  })
  if (!inicios.length && !fines.length && mezclado === null) return { nota: lineas.join('\n'), pie: null, lineaInicioPie: null, error: null }
  const ok = mezclado === null && inicios.length === 1 && fines.length === 1 && inicios[0] < fines[0] && lineas.slice(fines[0] + 1).every(l => l.trim() === '')
  if (!ok) {
    const idx = mezclado ?? inicios[0] ?? fines[0]
    const detalle = 'se requiere exactamente un par inicio/fin, en orden y sin texto posterior al cierre'
    return { nota: lineas.join('\n'), pie: null, lineaInicioPie: null, error: infraccion(idx + 1, 1, 'pie-tecnico-mal-delimitado', lineas[idx].trim(), detalle) }
  }
  return { nota: lineas.slice(0, inicios[0]).join('\n'), pie: lineas.slice(inicios[0], fines[0] + 1).join('\n'), lineaInicioPie: inicios[0] + 1, error: null }
}

const esMarca = linea => { const t = linea.trim(); return t === MARCA_PIE_INICIO || t === MARCA_PIE_FIN }
const esViñeta = linea => /^[-*] /u.test(linea)
const normalizarSeccion = linea => sinSelector(linea.trim().replace(/^#{1,6} /u, '')).trim()
const CATEGORIAS_NORM = CATEGORIAS.map(sinSelector)

function buscarTerminos(linea, regexes, permitidos) {
  const hallazgos = []
  for (const re of regexes) {
    re.lastIndex = 0
    for (const m of linea.matchAll(re)) hallazgos.push({ indice: m.index, texto: m[0] })
  }
  return hallazgos
}

function identificadoresTecnicos(linea, permitidos) {
  const candidatos = buscarTerminos(linea, HEURISTICAS_TECNICAS)
  for (const m of linea.matchAll(RE_HASH)) if (/\d/.test(m[0]) && /[a-fA-F]/.test(m[0])) candidatos.push({ indice: m.index, texto: m[0] })
  const exentos = new Set(permitidos.map(p => p.toLowerCase()))
  const validos = candidatos.filter(c => !exentos.has(c.texto.toLowerCase()))
  validos.sort((a, b) => a.indice - b.indice || b.texto.length - a.texto.length)
  const finales = []
  for (const c of validos) {
    if (finales.some(k => c.indice >= k.indice && c.indice + c.texto.length <= k.indice + k.texto.length)) continue
    finales.push(c)
  }
  return finales
}

/**
 * Valida una nota de usuario final con reglas deterministas y medibles.
 * @param {string} texto
 * @param {object} [opciones] campos: version, terminosPrivados (string[]), permitidos (string[])
 * @returns {object} ResultadoValidacion (schemaVersion 1)
 */
export function validarNotaUsuario(texto, opciones = {}) {
  const terminosPrivados = (opciones.terminosPrivados ?? []).map(String).filter(t => t.trim() !== '')
  const permitidos = (opciones.permitidos ?? []).map(String)
  const completo = normalizar(texto)
  const infracciones = []
  let versionNota = null
  const resultado = () => {
    infracciones.sort((a, b) => a.linea - b.linea || (a.columna ?? 0) - (b.columna ?? 0) || (a.regla < b.regla ? -1 : a.regla > b.regla ? 1 : 0) || (a.fragmento < b.fragmento ? -1 : a.fragmento > b.fragmento ? 1 : 0))
    const porRegla = {}
    for (const i of infracciones) porRegla[i.regla] = (porRegla[i.regla] ?? 0) + 1
    const ordenado = Object.fromEntries(Object.keys(porRegla).sort().map(k => [k, porRegla[k]]))
    return { schemaVersion: 1, valida: infracciones.length === 0, audiencia: 'usuario', aplicado: true, version: versionNota, proyecto: null, listaPrivada: 'no-solicitada', avisos: [], infracciones, resumen: { total: infracciones.length, porRegla: ordenado } }
  }
  if (completo.trim() === '') {
    infracciones.push(infraccion(0, 1, 'nota-sin-contenido', ''))
    return resultado()
  }
  const pie = separarPieTecnico(completo)
  if (pie.error) infracciones.push(pie.error)
  const lineas = pie.nota.split('\n')
  const regexesPrivados = terminosPrivados.map(regexTerminoLiteral)

  let cabeceraVista = false
  let seccion = null
  let punto = null
  let ultimoIndice = -1
  const vistas = new Set()
  let viñetasEnSecciones = 0
  const cerrarPunto = () => {
    if (punto && punto.lineas > MAX_LINEAS_PUNTO) infracciones.push(infraccion(punto.inicio, 1, 'punto-demasiado-largo', punto.texto, `${punto.lineas} líneas > ${MAX_LINEAS_PUNTO}`))
    punto = null
  }
  const cerrarSeccion = () => {
    cerrarPunto()
    if (seccion && seccion.permitida && seccion.viñetas === 0) infracciones.push(infraccion(seccion.linea, 1, 'seccion-vacia', seccion.nombre))
    seccion = null
  }

  lineas.forEach((linea, idx) => {
    const n = idx + 1
    if (esMarca(linea)) return
    // reglas por línea
    const longitud = medirLinea(linea)
    if (longitud > MAX_GRAFEMAS) infracciones.push(infraccion(n, MAX_GRAFEMAS + 1, 'longitud', linea.trim().slice(0, 40), `longitud ${longitud} > ${MAX_GRAFEMAS}`))
    for (const re of [...TERMINOS_BASE, ...regexesPrivados]) {
      re.lastIndex = 0
      for (const m of linea.matchAll(re)) infracciones.push(infraccion(n, columnaDe(linea, m.index), 'termino-prohibido', m[0]))
    }
    for (const c of identificadoresTecnicos(linea, permitidos)) infracciones.push(infraccion(n, columnaDe(linea, c.indice), 'identificador-tecnico', c.texto))
    for (const re of RE_TICKET) { re.lastIndex = 0; for (const m of linea.matchAll(re)) infracciones.push(infraccion(n, columnaDe(linea, m.index), 'identificador-ticket', m[0])) }
    if (RE_STACK.some(re => re.test(linea))) infracciones.push(infraccion(n, 1, 'stack-trace', linea.trim()))

    // estructura
    if (linea.trim() === '') { cerrarPunto(); return }
    const noVacia = linea.trimEnd()
    if (!cabeceraVista) {
      cabeceraVista = true
      const m = RE_CABECERA.exec(noVacia)
      if (m) { versionNota = m[1]; if (opciones.version !== undefined && opciones.version !== m[1]) infracciones.push(infraccion(n, 1, 'version-no-coincide', m[1], `esperada ${opciones.version}`)); return }
      infracciones.push(infraccion(n, 1, 'cabecera-version', noVacia.trim()))
      if (!esViñeta(noVacia) && !CATEGORIAS_NORM.includes(normalizarSeccion(noVacia))) return
    }
    if (esViñeta(noVacia)) {
      cerrarPunto()
      if (!seccion) { infracciones.push(infraccion(n, 1, 'punto-fuera-de-categoria', noVacia)); return }
      seccion.viñetas++
      viñetasEnSecciones++
      punto = { inicio: n, lineas: 1, texto: noVacia.trim() }
      return
    }
    if (punto && /^ {2,}\S|^\t/u.test(noVacia)) { punto.lineas++; return }
    // encabezado de sección
    cerrarSeccion()
    const nombre = normalizarSeccion(noVacia)
    const indice = CATEGORIAS_NORM.indexOf(nombre)
    if (indice === -1) {
      infracciones.push(infraccion(n, 1, 'categoria-no-permitida', nombre))
      seccion = { nombre, linea: n, permitida: false, viñetas: 0 }
      return
    }
    if (vistas.has(indice) || indice < ultimoIndice) infracciones.push(infraccion(n, 1, 'orden-categorias', nombre, vistas.has(indice) ? 'sección repetida' : `debe ir antes de ${CATEGORIAS[ultimoIndice]}`))
    vistas.add(indice)
    ultimoIndice = Math.max(ultimoIndice, indice)
    seccion = { nombre, linea: n, permitida: true, viñetas: 0 }
  })
  cerrarSeccion()
  if (viñetasEnSecciones === 0) infracciones.push(infraccion(0, 1, 'nota-sin-contenido', ''))
  return resultado()
}

/**
 * Valida según la audiencia; la técnica no aplica reglas editoriales.
 * @param {string} texto
 * @param {object} opciones [campos: audiencia: 'usuario'|'tecnica', version: string, terminosPrivados: string[], permitidos: string[]]
 * @returns {object}
 */
export function validarNota(texto, opciones) {
  if (opciones.audiencia === 'tecnica') {
    return { schemaVersion: 1, valida: true, audiencia: 'tecnica', aplicado: false, version: opciones.version ?? null, proyecto: null, listaPrivada: 'no-solicitada', avisos: ['El validador editorial no se aplica a la nota técnica'], infracciones: [], resumen: { total: 0, porRegla: {} } }
  }
  return validarNotaUsuario(texto, opciones)
}

const AUDIENCIAS = ['tecnica', 'usuario']
const DESTINO_TECNICO = ['changelog']
const DESTINO_USUARIO = ['release', 'archivo', 'comunicado']

/**
 * Determina la audiencia: explícita, inferida por destino o supuesto restrictivo.
 * @param {object} entrada [campos: argAudiencia: string, destino: string, modoContinuo: boolean]
 * @returns {object} [campos: audiencia: string|null, motivo: string, preguntar: boolean, aviso: string|null, error: string|null]
 */
export function inferirAudiencia({ argAudiencia, destino, modoContinuo = false } = {}) {
  const habitual = DESTINO_TECNICO.includes(destino) ? 'tecnica' : DESTINO_USUARIO.includes(destino) ? 'usuario' : null
  if (argAudiencia !== undefined && argAudiencia !== null) {
    if (!AUDIENCIAS.includes(argAudiencia)) return { audiencia: null, motivo: 'valor no válido', preguntar: false, aviso: null, error: `Audiencia no válida "${argAudiencia}"; valores aceptados: tecnica, usuario` }
    const aviso = habitual && habitual !== argAudiencia ? `La audiencia indicada (${argAudiencia}) no coincide con la habitual del destino "${destino}" (${habitual})` : null
    return { audiencia: argAudiencia, motivo: 'indicada explícitamente', preguntar: false, aviso, error: null }
  }
  if (habitual) return { audiencia: habitual, motivo: `inferida por el destino "${destino}"`, preguntar: false, aviso: null, error: null }
  if (modoContinuo) return { audiencia: 'usuario', motivo: 'supuesto: sin audiencia ni destino inferible en modo continuo, se aplica la más restrictiva (usuario)', preguntar: false, aviso: null, error: null }
  return { audiencia: null, motivo: 'audiencia ambigua', preguntar: true, aviso: null, error: null }
}

/**
 * Resuelve el proyecto destino de la nota.
 * @param {object} entrada [campos: argProyecto: string, proyectoSesion: string, origenEntrada: 'repo'|'libre', modoContinuo: boolean]
 * @returns {object} [campos: proyecto: string|null, motivo: string, preguntar: boolean, detener: boolean]
 */
export function resolverProyectoDestino({ argProyecto, proyectoSesion, origenEntrada, modoContinuo = false } = {}) {
  const arg = typeof argProyecto === 'string' ? argProyecto.trim() : ''
  const sesion = typeof proyectoSesion === 'string' ? proyectoSesion.trim() : ''
  if (arg) return { proyecto: arg, motivo: 'indicado', preguntar: false, detener: false }
  if (origenEntrada === 'repo' && sesion) return { proyecto: sesion, motivo: 'repo de la sesión', preguntar: false, detener: false }
  if (modoContinuo) return { proyecto: null, motivo: 'proyecto destino ambiguo en modo continuo: se detiene para no aplicar una lista privada equivocada', preguntar: false, detener: true }
  return { proyecto: null, motivo: 'proyecto destino ambiguo', preguntar: true, detener: false }
}

/**
 * Valida el formato SemVer aceptado en cabeceras y argumentos.
 * @param {string} version
 * @returns {boolean}
 */
export const esSemver = version => RE_SEMVER.test(String(version))
