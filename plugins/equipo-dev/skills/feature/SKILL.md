---
name: feature
description: Ejecuta o retoma el flujo del equipo para una feature (PO → UX → arquitecto → dev → QA → reviewer) con pausas de aprobación del dueño. Úsalo cuando el usuario escriba /feature, pida desarrollar una funcionalidad nueva con el equipo o quiera continuar una feature ya empezada.
---
# Flujo /feature

Argumento: `[--no-pause | --auto-approve]` seguido de la descripción de la feature en lenguaje natural, o el nombre de una feature ya empezada ("continuemos con user-authentication").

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
- **Modo Continuo / Autónomo**: Se activa si el comando contiene los modificadores `--no-pause` o `--auto-approve` (insensible a mayúsculas/minúsculas, en cualquier posición). Extrae el flag de la descripción para obtener la descripción neta de la feature. Omite las pausas de aprobación de diseño humano de Spec (Pausa 1) y de Diseño UX + ADR (Pausa 2).
- **Modo Supervisado / Interactivo**: Es el comportamiento predeterminado si no se incluye ninguno de los flags anteriores. Requiere confirmación humana en el paso 1 (Spec) y en el paso 3 (UX + ADR).

Al arrancar, emite obligatoriamente en la cabecera (primera o segunda línea):
- Modo continuo: `Modo: Continuo / Autónomo (aprobaciones de diseño desactivadas)`
- Modo supervisado: `Modo: Supervisado / Interactivo (aprobaciones estándar activadas)`

Antes de empezar, carga la skill `dev-rules` y aplícala. Actúa como orquestador. Delega cada paso en su subagente y respeta las pausas.

0. **Retomar antes de empezar** (siempre, antes de lanzar ningún subagente):
   - Al retomar (`/feature continuemos con...`), el flujo opera en **Modo Supervisado** por defecto, a menos que el usuario incluya explícitamente `--no-pause` o `--auto-approve`.
   - Busca archivos de la feature por nombre, sin distinguir mayúsculas ni guiones (`userauth`, `user-auth`, `user_auth`), en el vault `<vault>/GeboArt.Dev/Proyectos/<proyecto>/` (subcarpetas `Specs/`, `UX/`, `ADR/` y `QA/`) o en `docs/specs/`, `docs/ux/`, `docs/adr/` y `docs/qa/`. Revisa también los cambios pendientes con `git status`.
   - Si no hay nada: es una feature nueva, sigue en el paso 1.
   - Si hay archivos, determina el último paso completado:
     - Hay spec y nada más: falta la aprobación de la spec (en modo continuo se asume auto-aprobada salvo duda bloqueante; en modo supervisado se espera confirmación).
     - Hay spec + UX sin ADR: sigue en el paso 3.
     - Hay ADR: revisa su plan de tareas contra el código y los cambios pendientes para ver qué tareas faltan; sigue en el paso 4 solo con esas tareas.
     - Hay informe en `QA/` o `docs/qa/` RECHAZADO: sigue en el paso 4 con los bugs del informe. APROBADO: sigue en el paso 6.
   - Muestra al dueño en 3-5 líneas: qué archivos encontraste, en qué paso está la feature y desde dónde propones seguir. En modo supervisado: **Detente y espera aprobación** o confirmación del dueño. En modo continuo: procede directamente a menos que falte información bloqueante.
   - Si hay varias features con nombre parecido, pregunta cuál es. Nunca relances el `product-owner` sobre una spec existente salvo que el dueño pida cambiarla: en ese caso pásale la spec actual y los cambios pedidos.

1. **Especificación**: lanza `product-owner` con la descripción neta.
   - Salida: `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Specs/Spec - <feature>.md`.
   - **Modo Supervisado**: Muestra al dueño un resumen de `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Specs/Spec - <feature>.md` (o `docs/specs/<feature>.md`) y las preguntas abiertas. **Detente y espera aprobación.** Si pide cambios, vuelve a lanzar `product-owner` con ellos.
   - **Modo Continuo**: Revisa las preguntas abiertas de la spec. Si existen dudas bloqueantes para el alcance de negocio, detén el flujo y solicita aclaración (`⏸ Esperando aclaración de alcance...`). Si no hay dudas o son decisiones técnicas no bloqueantes, adopta supuestos técnicos razonables más simples, documéntalos en la respuesta y en la spec, y avanza inmediatamente al paso 2 (o al paso 3 si no hay interfaz) sin detenerte.

2. **Diseño UX** (solo si la feature tiene interfaz): lanza `ux-designer` con la ruta de la spec aprobada.
   Usa los comandos de `ui-ux-pro-max` y produce `<vault>/GeboArt.Dev/Proyectos/<proyecto>/UX/UX - <feature>.md` (o `docs/ux/<feature>.md`) (+ `design-system/<proyecto>/MASTER.md` si no existía). Evalúa dinámicamente y propone el stack visual más conveniente (componentes, iconos, gráficos) y la arquitectura de layout (App Shell + Bento Grid para dashboards / analítica).
   Si deja preguntas abiertas: en modo supervisado muéstralas al dueño antes de seguir; en modo continuo, adopta supuestos técnicos razonables y documéntalos.

3. **Diseño técnico**: lanza `architect` con la spec aprobada y, si existe, el diseño UX.
   Salida: `<vault>/GeboArt.Dev/Proyectos/<proyecto>/ADR/ADR <NNN> - <feature>.md` (o `docs/adr/<NNN>-<feature>.md`). Formaliza el stack visual, layout shell y autoriza expresamente las dependencias de interfaz y gráficos.
   - **Modo Supervisado**: Muestra al dueño el resumen UX (flujos, pantallas, design system) junto a la decisión, los contratos y el plan de tareas. **Detente y espera aprobación** (cubre UX + ADR). Si pide cambios de UX, vuelve a lanzar `ux-designer` y luego `architect`.
   - **Modo Continuo**: Omite la pausa (UX y ADR auto-aprobados) y avanza inmediatamente al paso 4 (implementación). Documenta cualquier supuesto técnico adoptado en el ADR y en el mensaje.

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
   - Actualiza el `README.md` del proyecto y el número de versión en `package.json` aplicando SemVer (menor para `/feature`, mayor si hay cambios incompatibles).
   - En la memoria (Obsidian): añade enlace a la nota índice `[[<proyecto>]]`, agrega tags `[<proyecto>, feature]` y ejecuta `graph_refresh`. Si Obsidian no responde, avisa al dueño y no escribas documentación en el repo.
   - Entrega al dueño un resumen de 5 líneas: qué se hizo, archivos clave, tests, versión actualizada y riesgos pendientes.

Reglas y Salvaguardas:
- No avances sin el archivo de salida del paso anterior.
- Al retomar, nunca rehagas un paso cuyo archivo ya existe sin que el dueño lo pida.
- Salvaguardas críticas de seguridad (inviolables en modo supervisado y en modo continuo):
  - Nunca hagas commit ni push sin autorización explícita del dueño.
  - Nunca ejecutes comandos destructivos (borrado de datos, rm, drop table, migraciones destructivas) sin confirmación humana previa.
  - Al 3er fallo consecutivo de QA o hallazgos bloqueantes reiterados en Code Reviewer, detén el flujo y escala inmediatamente al dueño.

## Memoria (Obsidian): fuente de verdad
- `<vault>` = Resuelto dinámicamente (--vault > $OBSIDIAN_VAULT_PATH > .tete360-init.json > default del OS). Toda la documentación de todos los proyectos vive ahí, nunca en el repo.
- `<proyecto>`: valor de `Proyecto en memoria:` en `CLAUDE.md`; si no existe, nombre de la carpeta del proyecto (crear `Proyectos/<proyecto>/` + nota índice, enlazarla desde `Proyectos` y añadir la línea al `CLAUDE.md` avisando al dueño).
- Consultar siempre: al empezar cualquier tarea, el orquestador y cada subagente consultan la memoria del proyecto (`graph_query_related` sobre `<proyecto>`) y las carpetas compartidas `Decisiones/` y `Aprendizajes/`.
- Guardar siempre: nombre único con prefijo de tipo (`Spec - `, `UX - `, `ADR <NNN> - `, `QA - `), frontmatter `tags: [<proyecto>, <tipo>]`, enlace `[[<proyecto>]]` y entrada en la nota índice del proyecto. Al terminar, `graph_refresh`.
- Si Obsidian no responde, avisar al dueño y no escribir documentación hasta resolverlo.
- Exportar al repo solo bajo pedido del dueño: copia de solo lectura a `docs/` con fecha y origen (no se edita en el repo, se actualiza en el vault y se vuelve a exportar).
