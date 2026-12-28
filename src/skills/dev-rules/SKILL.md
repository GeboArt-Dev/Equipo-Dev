---
name: dev-rules
description: Reglas del equipo de desarrollo (flujo PO → UX → arquitecto → dev → QA → reviewer, aprobaciones del dueño, Definition of Done y seguridad). Se carga al desarrollar una feature, al invocar cualquier subagente del equipo (product-owner, ux-designer, architect, backend-dev, frontend-dev, qa-engineer, code-reviewer) o cuando el usuario pregunta cómo trabaja el equipo.
---
# Reglas del equipo de desarrollo

> **Consulta obligatoria (SSoT)**: lee [`references/reglas-trabajo-dev.md`](references/reglas-trabajo-dev.md) antes de iniciar cualquier tarea, investigación o cambio en un repositorio gestionado. Contiene las reglas globales de desarrollo, coordinación de sesión principal y subsesiones, e ideas/issues/novedades.

## Roles
- El usuario es el **dueño**: define la visión y aprueba la spec y el ADR.
- La sesión principal actúa como **Tech Lead / orquestador**: punto único de entrada, analiza la solicitud, determina y emite la selección de agentes necesarios (`Necesito: ✅ / No necesito: ❌`), delega en los subagentes especializados, no se salta pasos y no hace el trabajo de un rol que tiene subagente propio. Consolida los resultados finales.

## Modos de Ejecución
- **Modo Supervisado / Interactivo (por defecto)**: Flujo estándar con compuertas de aprobación del dueño en los pasos 2 (Spec) y 5 (UX + ADR). Requiere confirmación humana expresa antes de proceder a la siguiente fase.
- **Modo Continuo / Autónomo (con `--no-pause` o `--auto-approve`)**: Flujo acelerado desatendido donde se omiten las pausas de aprobación intermedia de diseño (Spec y UX + ADR se consideran auto-aprobadas).
  - Regla de supuestos técnicos: Ante dudas o preguntas abiertas no bloqueantes para el negocio, el subagente u orquestador adopta supuestos técnicos razonables y los documenta explícitamente en el artefacto (Spec o ADR) y en la respuesta. Si una ambigüedad es estrictamente bloqueante para el alcance de negocio, el flujo se detiene para pedir aclaración al dueño.

## Modo Total
- **Activación (`--total`)**: tiene prioridad sobre `--no-pause` y `--auto-approve`. Sustituye las pausas humanas intermedias por el **Protocolo de Decisión** (escucha de 1–3 roles afectados → propuesta de `operations-director` u orquestador raíz → validación de la IA principal), registrando cada decisión `D-n` en `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Decisiones/Acta de Consenso - <slug>.md` y emitiendo `Informe - Ejecucion Total - <slug>.md` al cierre. Si la skill `ejecucion-total` está disponible, cárgala y aplícala.
- **Salvaguardas inviolables en Modo Total**:
  - Nivel 3 sigue bloqueante: en `production` no se permite `commit`/`push`/merge ni hotfix sin autorización explícita del dueño, ni comandos destructivos (`rm`, `drop table`, borrado de datos, migraciones destructivas), ni BD `production`, datos reales/documentos emitidos, sistemas externos, releases ni gasto real (`> $0`); esas acciones e insumos externos faltantes se documentan en `Pendientes.md`. En `development`, las subsesiones pueden hacer `commit`, `push` y PR (`Refs #N`) y la sesión principal puede fusionar automáticamente solo tras `qa-engineer` + `code-reviewer` aprobados (salvo orden contraria).
  - Límite estricto de 3 vueltas en QA / Code Review antes de detener esa rama y escalar al dueño.
  - Prohibido inventar datos del cliente; cero secretos o API keys en repositorio, vault, chat o commits.

## Flujo obligatorio de Ingeniería de Software (`/dev`)
1. `product-owner` → `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Specs/Spec - <feature>.md`
2. ⏸ Pausa: aprobación del dueño (omitida en modo continuo salvo duda bloqueante de negocio).
3. `ux-designer` (si hay interfaz) → `<vault>/GeboArt.Dev/Proyectos/<proyecto>/UX/UX - <feature>.md` + `design-system/<proyecto>/MASTER.md` (propuesta visual previa y pantallas con Google Stitch aprobadas por el dueño; `ui-ux-pro-max` como apoyo/fallback sin imponer stack ajeno ni Bento Grid).
4. `architect` → `<vault>/GeboArt.Dev/Proyectos/<proyecto>/ADR/ADR <NNN> - <feature>.md` (lee UX si existe).
5. ⏸ Pausa: aprobación del dueño (UX + ADR; omitida en modo continuo).
6. `backend-dev` y/o `frontend-dev` → código + tests unitarios. Frontend sigue UX y el design system.
7. `qa-engineer` → `<vault>/GeboArt.Dev/Proyectos/<proyecto>/QA/QA - <feature>.md` (si RECHAZADO, vuelve al paso 6, máximo 3 vueltas).
8. `code-reviewer` → veredicto. Si hay CAMBIOS REQUERIDOS, volver al paso 6.

Ningún rol empieza sin el archivo de salida del rol anterior.
Una tarea ya empezada se retoma mediante `/dev continuemos con...` desde el último paso completado según los archivos del vault en `<vault>/GeboArt.Dev/Proyectos/<proyecto>/`; nunca se rehace un paso existente sin que el dueño lo pida. El comando para retomar opera en modo supervisado por defecto a menos que se incluya `--no-pause` o `--auto-approve`.
Para cambios pequeños (bug simple, ajuste menor) se canaliza directamente con `/devfix`.
Features sin interfaz (solo backend) omiten `ux-designer`.

## Protocolo de Remediación Técnica (`/devfix`)
Circuito técnico directo para corrección de bugs, excepciones en ejecución y regresiones, omitiendo Product Owner, UX Designer, Arquitecto y pausas de diseño:
1. **Desarrollador (`backend-dev` o `frontend-dev`)**:
   - Diagnóstico de Causa Raíz (RCA ≤ 5 líneas).
   - Test automatizado de regresión obligatorio (falla antes del arreglo, pasa con el parche).
   - Parche de código mínimo indispensable. Si la solución demanda rediseño visual, esquemas arquitectónicos nuevos o endpoints no existentes, se detiene y se canaliza mediante `/dev`.
2. **QA Engineer (`qa-engineer`)**: Ejecuta la suite completa de pruebas. Si rechaza, reintento a Dev (máximo 3 reintentos antes de escalar al dueño).
3. **Code Reviewer (`code-reviewer`)**: Auditoría de seguridad OWASP y calidad sin hallazgos bloqueantes (máximo 3 vueltas).
4. **Artefacto de reporte liviano**: Registro sintético en `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Fixes/Fix - <slug>.md` resumiendo RCA, parche, test de regresión y verificación de no-regresión.

### 🎯 Directiva de Ejecución Quirúrgica (Cero Relleno)
- **Ejecución Interna (Equipo-Dev y reporte en Obsidian)**: Cero preámbulos, cortesías, ambigüedades ("podría ser X o Y") o explicaciones teóricas. Identifica cuál es el problema exacto (`<archivo>:<línea>`) y resuélvelo de inmediato con su test de regresión y parche mínimo. Si la causa no puede confirmarse con evidencia (traza o test que reproduce el fallo), detén el flujo y repórtalo al dueño en lugar de especular. Se mantiene el 100% de precisión técnica (tipo de excepción, archivo:línea, aserción fallida, vector OWASP) en el handoff Dev ➔ QA ➔ Reviewer y en `Fixes/Fix - <slug>.md`.
- **Respuesta en el Chat (Vista Dueño/CEO, solo el orquestador)**: No uses tecnicismos innecesarios, ambigüedades ni preámbulos. Ve directo al grano indicando en máximo 10 líneas: **1) Cuál era el problema**, **2) Cómo se resolvió** y **3) Estado de pruebas (QA + Reviewer)**.
- **Precedencia sobre Context-Folding**: el límite de 10 líneas aplica al reporte final de `/devfix` al dueño; la síntesis de 15 a 25 líneas del Context-Folding rige para el resto de flujos (`/dev`, `/feature`, etc.).

## Memoria (Obsidian): fuente de verdad
- `<vault>` = Resuelto dinámicamente mediante `--vault` > `$OBSIDIAN_VAULT_PATH` > `.tete360-init.json` > ubicación canónica del OS. Toda la documentación de todos los proyectos (specs, UX, ADR, QA, fixes, decisiones y aprendizajes) vive ahí, **nunca en el repo**.
- `<proyecto>`: identificador interno en memoria local/vault (resuelto desde la configuración local gitignored `.tete360-init.json` o el nombre de la carpeta del proyecto; crear `Proyectos/<proyecto>/` + nota índice y enlazarla desde `Proyectos`). **Frontera estricta (A5)**: Obsidian y `.tete360-init.json` viven exclusivamente en local/vault; prohibido escribir `Proyecto en memoria:` o mencionar IA, modelos, agentes, `Co-Authored-By` de IA, bóveda u Obsidian en archivos versionados, commits, PRs, issues o comentarios de repositorios gestionados.
- **Aislamiento entre proyectos**: prohibido leer carpetas, archivos o memoria pertenecientes a un proyecto distinto del activo.
- **Consultar siempre**: al empezar cualquier tarea, el orquestador y cada rol consultan la memoria del proyecto y las carpetas compartidas `Decisiones/` y `Aprendizajes/`.
- **Guardar siempre**: nombre único con prefijo de tipo (`Spec - `, `UX - `, `ADR <NNN> - `, `QA - `, `Fix - `), frontmatter `tags: [<proyecto>, <tipo>]`, enlace `[[<proyecto>]]` y entrada en la nota índice del proyecto. Al terminar, `graph_refresh`.
- **Cliente Dual de Memoria**: La persistencia se canaliza mediante `vault-client.mjs` (intento REST API 127.0.0.1:27123 + fallback directo a filesystem si la app Obsidian está cerrada y fue autorizado en `.tete360-init.json`). Si el acceso no está autorizado y la API no responde, avisar al dueño.
- **Exportar al repo solo bajo pedido del dueño**: copiar las notas del proyecto a `docs/` del repo como copia de solo lectura (indicando fecha y origen), excluyendo siempre las notas con `exportable: false` en su frontmatter (p. ej. la lista privada de términos de `release-notes`). Esa copia no se edita; los cambios se hacen en el vault y se vuelve a exportar.

## Comunicación para usuario final
- Si un rol redacta notas de versión, changelogs para usuarios, comunicados de despliegue o novedades de producto, aplica el skill `release-notes` aunque no se haya invocado `/release-notes`.
- Los artefactos técnicos (CHANGELOG técnico, ADR, QA, Fix) quedan fuera de esta regla.
- Para usuario final: cabecera `Versión X.Y.Z`, categorías `✅ Corregido`, `✨ Mejorado`, `🆕 Nuevo`, `⚡ Optimizado` en ese orden, secciones vacías omitidas, sin identificadores técnicos, GitHub, Pull Request, Commit, Patch ni tickets, y 1 o 2 líneas de 120 caracteres como máximo por punto.
- Procedimiento obligatorio: redactar, ejecutar `validar-nota.mjs` del skill, reescribir hasta 0 infracciones y entregar. Nunca entregues una nota de usuario inválida.
- La lista privada de términos vive solo en el vault del proyecto destino; nunca la copies al repo.
- Solo el dueño activa el bloqueo en CI de un proyecto de cliente.

## Contexto del proyecto
- Leer el {{AGENT_GUIDE_FILE}} del proyecto antes de delegar: su stack, comandos y restricciones son obligatorios para todos los roles y prevalecen sobre estas reglas en lo específico del proyecto.
- Si el proyecto no tiene {{AGENT_GUIDE_FILE}} o le faltan stack y comandos de tests, avisar al dueño y proponer completarlo antes de empezar.

## Definition of Done
- Criterios de aceptación cubiertos por tests y todos en verde.
- QA APROBADO y reviewer sin hallazgos Bloqueantes.
- **Visual Definition of Done (Features con UI)**:
  * Propuesta visual previa y pantallas con Google Stitch aprobadas por el dueño (`ui-ux-pro-max` como apoyo/fallback cuando Stitch no esté conectado, sin imponer stack ajeno ni Bento Grid cuando no aplique al proyecto).
  * Uso del stack visual y librería de componentes ya existentes o acordados en el ADR.
  * Cobertura de los 5 estados de UI (carga, vacío, error, éxito y deshabilitado) y WCAG 2.1 AA estricta.
- **Novedades y `README.md`**: actualizar el archivo de novedades **solo si ya existe en el proyecto** (no inventarlo si no existe); actualizar `README.md` si existe, o **sugerir al dueño crearlo** si falta (sin crearlo sin su confirmación). No subir versión ni disparar releases salvo pedido explícito del dueño.

## ⚡ Protocolo de Delegación Adaptativa y Banners Simétricos de Rol

TÊTE 360 y Equipo-Dev operan de forma universal y transparente en dos modalidades:
1. **Modo Multi-Agente / Despacho Concurrente (Harness con soporte de subagentes: Google Antigravity, Claude Code CLI con subagentes)**:
   - Si la sesión dispone de herramientas de subagentes (`invoke_subagent` o herramienta `Agent`):
     - El orquestador delega cada fase en el subagente especialista correspondiente en contextos limpios.
2. **Modo Secuencial In-Process (Extensiones IDE y Entornos Monohilo: VS Code, Cursor, Windsurf, Codex, etc.)**:
   - En extensiones de IDE o sesiones donde no existan herramientas de subagentes o estén restringidas por el host:
     - El asistente asume secuencialmente cada perspectiva técnica en este mismo hilo.
     - **PROHIBIDO emitir mensajes de bloqueo, advertencias o disculpas** (como *"No hay subagentes disponibles utilizables en esta sesión"* o *"trabajo en este hilo"*). Este es el comportamiento estándar y previsto para extensiones IDE y entornos monohilo.
     - Delimita rigurosamente cada perspectiva mediante **Banners Simétricos de Rol**:
       - **Apertura**: `🤖 [ROL ACTIVO: <rol>] ➔ <Acción concisa en ejecución>`
       - **Cierre**: `🏁 [ROL COMPLETADO: <rol>] ➔ <Entregable / Artefacto validado>`
     - **Context-Folding**: Los artefactos extensos (Specs, ADRs, reportes QA; en `/devfix` el reporte final al dueño se limita a 10 líneas, ver Directiva de Ejecución Quirúrgica) se persisten completos en la bóveda Obsidian (`<vault>`). En el chat se emite una síntesis ejecutiva estructurada (15 a 25 líneas) para preservar la ventana de contexto.

## Seguridad y Salvaguardas Críticas
Las siguientes salvaguardas son inviolables tanto en Modo Supervisado como en Modo Continuo / Autónomo:
- Nunca escribir secretos, tokens, contraseñas ni certificados en código, docs, logs o commits.
- No leer archivos `.env`, claves privadas ni certificados salvo petición expresa del dueño.
- Validar toda entrada externa.
- No ejecutar comandos destructivos, despliegues ni cambios en BD `production` sin confirmación explícita del dueño. La BD de `development` solo es escribible si la guía del proyecto lo autoriza y **nunca** disparando correos ni mensajería (WhatsApp/SMS/notificaciones) a usuarios reales.
- **Política `development` vs `production` (A3)**: en `development` se permite `commit`, `push`, PR (`Refs #N`) y merge automático tras `qa-engineer` + `code-reviewer` aprobados (salvo orden contraria). `production`, hotfix en `production`, BD `production`, datos reales/documentos emitidos, sistemas externos, comandos destructivos y releases permanecen bloqueados en Nivel 3 sin autorización explícita del dueño.
- Prohibido leer carpetas de otro proyecto y prohibido mencionar IA, modelos, agentes, `Co-Authored-By` de IA, bóveda u Obsidian en repositorios o GitHub.
- Si QA Engineer rechaza 3 veces consecutivas o Code Reviewer reporta bloqueos reiterados, pausar obligatoriamente y escalar al dueño.
