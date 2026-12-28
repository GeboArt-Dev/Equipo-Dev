---
name: feature
description: Ejecuta o retoma el flujo del equipo para una feature (PO → UX → arquitecto → dev → QA → reviewer) con pausas de aprobación del dueño. Úsalo cuando el usuario escriba /feature, pida desarrollar una funcionalidad nueva con el equipo o quiera continuar una feature ya empezada.
---
# Flujo /feature

Argumento: `[--total | --no-pause | --auto-approve]` seguido de la descripción de la feature en lenguaje natural, o el nombre de una feature ya empezada ("continuemos con user-authentication").

## ⚡ PROTOCOLO DE DELEGACIÓN ADAPTATIVA Y EJECUCIÓN DUAL

Inspecciona en tiempo de ejecución las herramientas disponibles:
- **Modo Multi-Agente / Despacho Concurrente (Harness con soporte de subagentes)**:
  Si dispones de herramientas de subagentes (`invoke_subagent` en Antigravity o `Agent` en Claude Code):
  1. No implementes todo en el hilo raíz si dispones de la herramienta de despacho.
  2. Invoca inmediatamente al subagente correspondiente (`product-owner`, `ux-designer`, `architect`, `backend-dev` / `frontend-dev`, `qa-engineer`, `code-reviewer`).
  3. Cede el control del paso a cada subagente especialista.
- **Modo Secuencial In-Process (Extensiones IDE y Entornos Monohilo)**:
  Si te encuentras ejecutando dentro de una extensión de IDE (VS Code, Cursor, Windsurf, etc.) o el entorno no dispone de herramientas de subagentes:
  1. Conmuta automáticamente a ejecución secuencial asumiendo de forma directa y fluida los roles requeridos en este hilo.
  2. **PROHIBIDO emitir mensajes de bloqueo, disculpas o advertencias** (como *"No hay subagentes utilizables en esta sesión"* o *"trabajo en este hilo"*). Este es el comportamiento estándar y previsto para extensiones de IDE y entornos monohilo.
  3. Emite obligatoriamente los banners simétricos de trazabilidad para delimitar cada rol:
     - `🤖 [ROL ACTIVO: <nombre-rol>] ➔ <Acción concisa en ejecución>`
     - `🏁 [ROL COMPLETADO: <nombre-rol>] ➔ <Entregable persistido en memoria>`
  4. Aplica **Context-Folding**: persiste los documentos en la memoria Obsidian (`<vault>`) y emite en el chat la síntesis ejecutiva estructurada (15 a 25 líneas).

## Modos de Ejecución
- **Modo Total / Consenso**: Se activa si el comando contiene `--total` (insensible a mayúsculas/minúsculas, en cualquier posición; tiene prioridad sobre `--no-pause` y `--auto-approve`). Extrae el flag de la descripción para obtener la descripción neta. Sustituye las pausas humanas intermedias por el Protocolo de Decisión manteniendo Nivel 3 bloqueante (`⏸️ GOBERNANZA: Nivel 1 autónomo + Protocolo de Decisión; Nivel 3 bloqueante`). Si la skill `ejecucion-total` está disponible (TÊTE 360), cárgala y aplícala; en Equipo-Dev standalone, aplica este resumen:
  1. Clasificación: decisiones técnicas/operativas/creativas siguen el protocolo; Nivel 3 (dinero `> $0`, `production`/hotfix/BD `production`, destructivos, releases, sistemas externos, datos reales) e insumos externos ausentes quedan en `Pendientes.md`. En `development`, `commit`/`push`/PR (`Refs #N`) y merge tras `qa-engineer` + `code-reviewer` se rigen por `dev-rules/references/reglas-trabajo-dev.md`.
  2. Escucha: 1 a 3 roles afectados emiten posición (máx. 8 líneas, citando Spec, UX, ADR, `MASTER.md` o memoria).
  3. Propuesta: `operations-director` (o el orquestador raíz en standalone) decide.
  4. Validación de la IA principal: verifica memoria, Nivel 3, reversibilidad, costo `$0`/presupuesto y seguridad (`CONFIRMADA` u `OBJETADA`, máx. 1 ronda de conciliación).
  5. Registro: persiste `D-n` en `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Decisiones/Acta de Consenso - <slug>.md`, enlázala en Spec/UX/ADR y emite `Informe - Ejecucion Total - <slug>.md` al cierre.
  6. Salvaguardas inviolables: en `production` sin `commit`/`push`/merge sin autorización explícita, sin comandos destructivos ni gasto `> $0`, y tope de 3 vueltas en QA / Code Review.
- **Modo Continuo / Autónomo**: Se activa si el comando contiene los modificadores `--no-pause` o `--auto-approve` (insensible a mayúsculas/minúsculas, en cualquier posición). Extrae el flag de la descripción para obtener la descripción neta de la feature. Omite las pausas de aprobación de diseño humano de Spec (Pausa 1) y de Diseño UX + ADR (Pausa 2).
- **Modo Supervisado / Interactivo**: Es el comportamiento predeterminado si no se incluye ninguno de los flags anteriores. Requiere confirmación humana en el paso 1 (Spec) y en el paso 3 (UX + ADR).

Al arrancar, emite obligatoriamente en la cabecera (primera o segunda línea):
- Modo total: `Modo: Total / Consenso (aprobaciones sustituidas por Protocolo de Decisión; Nivel 3 sigue bloqueante)`
- Modo continuo: `Modo: Continuo / Autónomo (aprobaciones de diseño desactivadas)`
- Modo supervisado: `Modo: Supervisado / Interactivo (aprobaciones estándar activadas)`

Antes de empezar, carga la skill `dev-rules` y aplícala (junto con su SSoT `dev-rules/references/reglas-trabajo-dev.md`: mensajes mínimos en español sin duplicación, autoría exclusiva y política `development` vs `production`). Actúa como orquestador. Delega cada paso en su subagente y respeta las pausas.

0. **Retomar antes de empezar** (siempre, antes de lanzar ningún subagente):
   - Al retomar (`/feature continuemos con...`), el flujo opera en **Modo Supervisado** por defecto, a menos que el usuario incluya explícitamente `--no-pause`, `--auto-approve` o `--total`.
   - Busca archivos de la feature por nombre, sin distinguir mayúsculas ni guiones (`userauth`, `user-auth`, `user_auth`), en el vault `<vault>/GeboArt.Dev/Proyectos/<proyecto>/` (subcarpetas `Specs/`, `UX/`, `ADR/` y `QA/`) o en `docs/specs/`, `docs/ux/`, `docs/adr/` y `docs/qa/`. Revisa también los cambios pendientes con `git status`.
   - Si no hay nada: es una feature nueva, sigue en el paso 1.
   - Si hay archivos, determina el último paso completado:
     - Hay spec y nada más: falta la aprobación de la spec (en modo continuo se asume auto-aprobada salvo duda bloqueante; en modo total se aplica el Protocolo de Decisión si hay preguntas abiertas; en modo supervisado se espera confirmación).
     - Hay spec + UX sin ADR: sigue en el paso 3.
     - Hay ADR: revisa su plan de tareas contra el código y los cambios pendientes para ver qué tareas faltan; sigue en el paso 4 solo con esas tareas.
     - Hay informe en `QA/` o `docs/qa/` RECHAZADO: sigue en el paso 4 con los bugs del informe. APROBADO: sigue en el paso 6.
   - Muestra al dueño en 3-5 líneas: qué archivos encontraste, en qué paso está la feature y desde dónde propones seguir. En modo supervisado: **Detente y espera aprobación** o confirmación del dueño. En modo continuo o modo total: procede directamente a menos que falte información bloqueante (en modo total, registra insumos externos faltantes o Nivel 3 en `Pendientes.md`).
   - Si hay varias features con nombre parecido, pregunta cuál es. Nunca relances el `product-owner` sobre una spec existente salvo que el dueño pida cambiarla: en ese caso pásale la spec actual y los cambios pedidos.

1. **Especificación**: lanza `product-owner` con la descripción neta.
   - Salida: `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Specs/Spec - <feature>.md`.
   - **Modo Supervisado**: Muestra al dueño un resumen de `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Specs/Spec - <feature>.md` (o `docs/specs/<feature>.md`) y las preguntas abiertas. **Detente y espera aprobación.** Si pide cambios, vuelve a lanzar `product-owner` con ellos.
   - **Modo Continuo**: Revisa las preguntas abiertas de la spec. Si existen dudas bloqueantes para el alcance de negocio, detén el flujo y solicita aclaración (`⏸ Esperando aclaración de alcance...`). Si no hay dudas o son decisiones técnicas no bloqueantes, adopta supuestos técnicos razonables más simples, documéntalos en la respuesta y en la spec, y avanza inmediatamente al paso 2 (o al paso 3 si no hay interfaz) sin detenerte.
   - **Modo Total**: En lugar de adoptar supuestos unilaterales, aplica el Protocolo de Decisión sobre cualquier pregunta abierta técnica/operativa/creativa (roles afectados → orquestador → validación de la IA principal), registra `D-n` en `Decisiones/Acta de Consenso - <slug>.md`, deja insumos externos o acciones Nivel 3 en `Pendientes.md` y avanza al paso 2 (o al paso 3 si no hay interfaz).

2. **Diseño UX** (solo si la feature tiene interfaz):
   - **2.0 Oferta Stitch** (una vez por proyecto y solo si hay interfaz):
     - Lee `<vault>/GeboArt.Dev/Proyectos/<proyecto>/UX/Preferencias-Diseno.md` (`aceptado | rechazado | pendiente`; si falta o no tiene campo `stitch`, cuenta como `pendiente`) y detecta si Stitch MCP está conectado en la sesión.
     - **Conectado**: pasa `Stitch: disponible` (y `projectId` si existe) en el prompt de `ux-designer` y, si devuelve un `Prompt Pack Stitch`, el orquestador lo ejecuta y anexa las referencias y capturas en `<vault>/GeboArt.Dev/Proyectos/<proyecto>/UX/Bocetos/<feature>/`.
     - **No conectado y `pendiente` en Modo Supervisado**: muestra al dueño la Oferta Stitch con 2 opciones (conectar con el comando de su harness usando `TU-CLAVE` / seguir sin Stitch) y guarda `aceptado` o `rechazado` con fecha en `Preferencias-Diseno.md`.
     - **Con `--no-pause`, `--auto-approve` o `--total`**: no pregunta, continúa sin bloquear con `ui-ux-pro-max` y lo menciona una sola vez en el informe final.
     - **`rechazado`**: no se vuelve a ofrecer en el proyecto.
     - **`aceptado` pero no conectado**: recordatorio de una línea y continúa sin bloquear.
   - Lanza `ux-designer` con la ruta de la spec aprobada.
   Propuesta visual previa y pantallas con Google Stitch prioritarias con aprobación del dueño (`ui-ux-pro-max` como apoyo/fallback sin imponer stack ajeno ni Bento Grid cuando no aplique). Produce `<vault>/GeboArt.Dev/Proyectos/<proyecto>/UX/UX - <feature>.md` (o `docs/ux/<feature>.md`) (+ `design-system/<proyecto>/MASTER.md` si no existía).
   Si deja preguntas abiertas: en modo supervisado muéstralas al dueño antes de seguir; en modo continuo, adopta supuestos técnicos razonables y documéntalos; en modo total, aplica el Protocolo de Decisión en lugar de supuestos y registra `D-n` en `Acta de Consenso - <slug>.md`.

3. **Diseño técnico**: lanza `architect` con la spec aprobada y, si existe, el diseño UX.
   Salida: `<vault>/GeboArt.Dev/Proyectos/<proyecto>/ADR/ADR <NNN> - <feature>.md` (o `docs/adr/<NNN>-<feature>.md`). Formaliza el stack visual, layout shell y autoriza expresamente las dependencias de interfaz y gráficos.
   - **Modo Supervisado**: Muestra al dueño el resumen UX (flujos, pantallas, design system) junto a la decisión, los contratos y el plan de tareas. **Detente y espera aprobación** (cubre UX + ADR). Si pide cambios de UX, vuelve a lanzar `ux-designer` y luego `architect`.
   - **Modo Continuo**: Omite la pausa (UX y ADR auto-aprobados) y avanza inmediatamente al paso 4 (implementación). Documenta cualquier supuesto técnico adoptado en el ADR y en el mensaje.
   - **Modo Total**: Aplica el Protocolo de Decisión en lugar de supuestos ante decisiones técnicas abiertas, registra `D-n` en `Acta de Consenso - <slug>.md`, deja acciones Nivel 3 en `Pendientes.md` y avanza a implementación sin pausa.

4. **Implementación**: lanza `backend-dev` y/o `frontend-dev` según el plan del ADR. `frontend-dev` recibe también el diseño UX.
   Implementan el código y sus tests unitarios aplicando Bento Grid, componentes ricos (tarjetas de KPI con badges, micro-gráficos) y accesibilidad.
   Si las tareas no comparten archivos, pueden ir en paralelo; si dependen entre sí, backend primero.

5. **QA**: lanza `qa-engineer`.
   Salida: `<vault>/GeboArt.Dev/Proyectos/<proyecto>/QA/QA - <feature>.md` (o `docs/qa/<feature>.md`).
   Valida tests pasando y el **Visual Definition of Done** (verificación de layout estructurado, iconografía y ausencia de tablas/texto crudo sin estilo).
   Si el veredicto es RECHAZADO, devuelve los bugs al dev correspondiente y repite QA (máximo 3 vueltas; luego escala al dueño).

6. **Revisión**: lanza `code-reviewer`.
   Audita calidad, seguridad, cumplimiento estricto del ADR y ausencia de interfaces sin maquetación profesional.
   Si hay hallazgos Bloqueantes, devuelve al dev y repite la revisión (máximo 3 vueltas; luego escala al dueño).

7. **Cierre y Definición de Terminado (DoD)**:
   - Tras `qa-engineer` + `code-reviewer` aprobados: abrir PR hacia `development` con `Refs #N` (no `Closes #N`) y fusionar según política A3 (`production` intocable sin autorización explícita del dueño).
   - Actualizar el archivo de novedades **solo si existe** en el proyecto (no inventarlo). Actualizar `README.md` si existe; si falta, **sugerir al dueño crearlo** antes de crearlo. No subir versión en `package.json` ni crear releases salvo pedido explícito del dueño.
   - En la memoria (Obsidian, privada local): añade enlace a la nota índice `[[<proyecto>]]`, agrega tags `[<proyecto>, feature]` y ejecuta `graph_refresh`. Si Obsidian no responde, avisa al dueño y no escribas documentación en el repo.
   - Entrega al dueño un resumen compacto (máx. 5 líneas, sin duplicar informes de otras sesiones): qué se hizo, archivos clave, tests, qué no se probó y riesgos pendientes.

Reglas y Salvaguardas:
- No avances sin el archivo de salida del paso anterior.
- Al retomar, nunca rehagas un paso cuyo archivo ya existe sin que el dueño lo pida.
- Salvaguardas críticas de seguridad (inviolables en modo supervisado y en modo continuo):
  - Política A3: en `development` se permite `commit`, `push`, PR (`Refs #N`) y merge tras `qa-engineer` + `code-reviewer`; en `production` nunca hagas commit ni push sin autorización explícita del dueño.
  - Nunca ejecutes comandos destructivos (borrado de datos, rm, drop table, migraciones destructivas) sin confirmación humana previa.
  - Al 3er fallo consecutivo de QA o hallazgos bloqueantes reiterados en Code Reviewer, detén el flujo y escala inmediatamente al dueño.

## Memoria (Obsidian): fuente de verdad
- `<vault>` = Resuelto dinámicamente (--vault > $OBSIDIAN_VAULT_PATH > .tete360-init.json > default del OS). Toda la documentación de todos los proyectos vive ahí, nunca en el repo.
- `<proyecto>`: identificador interno en memoria local/vault (desde `.tete360-init.json` gitignored o nombre de carpeta; **prohibido** escribir `Proyecto en memoria:` o mencionar Obsidian/IA en archivos versionados del repo).
- Consultar siempre: al empezar cualquier tarea, el orquestador y cada subagente consultan la memoria del proyecto (`graph_query_related` sobre `<proyecto>`) y las carpetas compartidas `Decisiones/` y `Aprendizajes/`.
- Guardar siempre: nombre único con prefijo de tipo (`Spec - `, `UX - `, `ADR <NNN> - `, `QA - `), frontmatter `tags: [<proyecto>, <tipo>]`, enlace `[[<proyecto>]]` y entrada en la nota índice del proyecto. Al terminar, `graph_refresh`.
- Si Obsidian no responde, avisar al dueño y no escribir documentación hasta resolverlo.
- Exportar al repo solo bajo pedido del dueño: copia de solo lectura a `docs/` con fecha y origen (no se edita en el repo, se actualiza en el vault y se vuelve a exportar).
