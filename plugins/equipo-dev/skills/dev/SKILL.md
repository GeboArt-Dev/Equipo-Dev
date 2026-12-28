---
name: dev
description: "Ejecuta o retoma el flujo de ingeniería de software para una funcionalidad (PO → UX → arquitecto → dev → QA → reviewer) con pausas de aprobación del dueño. Úsalo cuando el usuario escriba /dev, pida desarrollar una funcionalidad nueva con el equipo o continuar una feature ya empezada."
---
# Flujo /dev — Ingeniería de Software Integral

Argumento: `[--total | --no-pause | --auto-approve]` seguido de la descripción de la feature en lenguaje natural, o el nombre de una tarea ya empezada ("continuemos con Checkout").

## 🚀 DETECCIÓN DE PRIMER USO (/start)
Si `.tete360-init.json` no existe en la raíz del espacio de trabajo, el sistema lanza de manera transparente el inicializador `/start` para calibrar el entorno, bóveda y permisos antes de proseguir con la feature.

---

## 📋 Ficha de Despacho Estandarizada
Al arrancar, emite obligatoriamente en la cabecera:
```text
╔══════════════════════════════════════════════════════════════════════╗
║ ⚡ COMANDO: /dev [<descripción>]                                      ║
║ 🏢 EQUIPO: Equipo-Dev (Ingeniería de Software)                       ║
║ 👤 ROL LÍDER: product-owner                                          ║
║ 👥 SECUENCIA: PO ➔ UX ➔ Architect ➔ Dev ➔ QA ➔ Reviewer             ║
║ 📁 MEMORIA: Bóveda Obsidian (<vault>/GeboArt.Dev/Proyectos/<proyecto>/)          ║
║ ⏸️ GOBERNANZA: Requiere aprobación del Dueño en Spec y ADR           ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

## ⚡ PROTOCOLO DE DELEGACIÓN ADAPTATIVA Y EJECUCIÓN DUAL

Inspecciona en tiempo de ejecución las herramientas disponibles:
- **Modo Multi-Agente / Despacho Concurrente (Harness con soporte de subagentes)**:
  Si dispones de herramientas de subagentes (`invoke_subagent` en Antigravity o `Agent` en Claude Code):
  1. No implementes todo en el hilo raíz si tienes la herramienta de despacho.
  2. Invoca ordenadamente a los subagentes especialistas (`product-owner`, `ux-designer`, `architect`, `backend-dev` / `frontend-dev`, `qa-engineer`, `code-reviewer`).
- **Modo Secuencial In-Process (Extensiones IDE y Entornos Monohilo)**:
  Si te encuentras ejecutando dentro de una extensión de IDE (VS Code, Cursor, Windsurf, etc.) o el entorno no dispone de herramientas de subagentes:
  1. Conmuta automáticamente a ejecución secuencial asumiendo de forma directa y fluida los roles requeridos en este hilo.
  2. **PROHIBIDO emitir mensajes de bloqueo, disculpas o advertencias** (como *"No hay subagentes utilizables en esta sesión"* o *"trabajo en este hilo"*). Este es el comportamiento estándar y previsto para extensiones de IDE y entornos monohilo.
  3. Emite obligatoriamente los banners simétricos de trazabilidad para delimitar cada rol:
     - `🤖 [ROL ACTIVO: <nombre-rol>] ➔ <Acción concisa en ejecución>`
     - `🏁 [ROL COMPLETADO: <nombre-rol>] ➔ <Entregable persistido en memoria>`
  4. Aplica **Context-Folding**: Los artefactos íntegros se persisten en el vault de Obsidian (`<vault>`). En el chat solo se emite la síntesis ejecutiva estructurada (15 a 25 líneas).

---

## Modos de Ejecución
- **Modo Total / Consenso**: Se activa si el comando contiene `--total` (insensible a mayúsculas/minúsculas, en cualquier posición; tiene prioridad sobre `--no-pause` y `--auto-approve`). Extrae el flag para obtener la descripción neta. Sustituye las pausas humanas intermedias por el Protocolo de Decisión manteniendo Nivel 3 bloqueante (`⏸️ GOBERNANZA: Nivel 1 autónomo + Protocolo de Decisión; Nivel 3 bloqueante`). Si la skill `ejecucion-total` está disponible (TÊTE 360), cárgala y aplícala; en Equipo-Dev standalone, aplica este resumen:
  1. Clasificación: decisiones técnicas/operativas/creativas siguen el protocolo; Nivel 3 (dinero `> $0`, `production`/hotfix/BD `production`, destructivos, releases, sistemas externos, datos reales) e insumos externos ausentes quedan en `Pendientes.md`. En `development`, `commit`/`push`/PR (`Refs #N`) y merge tras `qa-engineer` + `code-reviewer` se rigen por `dev-rules/references/reglas-trabajo-dev.md`.
  2. Escucha: 1 a 3 roles afectados emiten posición (máx. 8 líneas, citando Spec, UX, ADR, `MASTER.md` o memoria).
  3. Propuesta: `operations-director` (o el orquestador raíz en standalone) decide.
  4. Validación de la IA principal: verifica memoria, Nivel 3, reversibilidad, costo `$0`/presupuesto y seguridad (`CONFIRMADA` u `OBJETADA`, máx. 1 ronda de conciliación).
  5. Registro: persiste `D-n` en `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Decisiones/Acta de Consenso - <slug>.md`, enlázala en Spec/UX/ADR y emite `Informe - Ejecucion Total - <slug>.md` al cierre.
  6. Salvaguardas inviolables: en `production` sin `commit`/`push`/merge sin autorización explícita, sin comandos destructivos ni gasto `> $0`, y tope de 3 vueltas en QA / Code Review.
- **Modo Continuo / Autónomo**: Se activa si el comando contiene los modificadores `--no-pause` o `--auto-approve` (insensible a mayúsculas/minúsculas, en cualquier posición). Omite las pausas de aprobación de diseño humano de Spec (Pausa 1) y de Diseño UX + ADR (Pausa 2).
- **Modo Supervisado / Interactivo**: Es el comportamiento predeterminado si no se incluye ninguno de los flags anteriores. Requiere confirmación humana en el paso 1 (Spec) y en el paso 3 (UX + ADR).

Al arrancar, emite también:
- Modo total: `Modo: Total / Consenso (aprobaciones sustituidas por Protocolo de Decisión; Nivel 3 sigue bloqueante)`
- Modo continuo: `Modo: Continuo / Autónomo (aprobaciones de diseño desactivadas)`
- Modo supervisado: `Modo: Supervisado / Interactivo (aprobaciones estándar activadas)`

Antes de empezar, carga la skill `dev-rules` y consulta su SSoT `dev-rules/references/reglas-trabajo-dev.md` (reglas globales, mensajes mínimos sin duplicar informes, sesión principal/subsesiones e ideas/issues/novedades).

0. **Retomar antes de empezar** (siempre, antes de lanzar ningún rol):
   - Al retomar (`/dev continuemos con...`), el flujo opera en **Modo Supervisado** por defecto, a menos que el usuario incluya explícitamente `--no-pause`, `--auto-approve` o `--total`.
   - Busca archivos por nombre en `<vault>/GeboArt.Dev/Proyectos/<proyecto>/` (subcarpetas `Specs/`, `UX/`, `ADR/` y `QA/`). Revisa también los cambios pendientes con `git status`.
   - Si no hay nada: es una feature nueva, sigue en el paso 1.
   - Si hay archivos, determina el último paso completado y continúa desde allí con aprobación del dueño (o por consenso en `--total`).

1. **Especificación**: ejecuta rol `product-owner` con la descripción neta.
   - Salida: `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Specs/Spec - <feature>.md`.
   - **Modo Supervisado**: Muestra resumen y preguntas abiertas. **Detente y espera aprobación.**
   - **Modo Continuo**: Adopta supuestos técnicos razonables y avanza.
   - **Modo Total**: Aplica el Protocolo de Decisión en lugar de supuestos unilaterales (roles afectados → orquestador → validación de la IA principal), registra `D-n` en `Decisiones/Acta de Consenso - <slug>.md` y avanza (dejando insumos externos faltantes o acciones Nivel 3 en `Pendientes.md`).

2. **Diseño UX** (solo si la feature tiene interfaz):
   - **2.0 Oferta Stitch** (una vez por proyecto y solo si hay interfaz):
     - Lee `<vault>/GeboArt.Dev/Proyectos/<proyecto>/UX/Preferencias-Diseno.md` (`aceptado | rechazado | pendiente`; si falta o no tiene campo `stitch`, cuenta como `pendiente`) y detecta si Stitch MCP está conectado en la sesión.
     - **Conectado**: pasa `Stitch: disponible` (y `projectId` si existe) en el prompt de `ux-designer`; si devuelve un `Prompt Pack Stitch`, el orquestador lo ejecuta y anexa las referencias y capturas en `<vault>/GeboArt.Dev/Proyectos/<proyecto>/UX/Bocetos/<feature>/`.
     - **No conectado y `pendiente` en Modo Supervisado**: muestra al dueño la Oferta Stitch con 2 opciones (conectar con el comando de su harness usando `TU-CLAVE` / seguir sin Stitch) y guarda `aceptado` o `rechazado` con fecha en `Preferencias-Diseno.md`.
     - **Con `--no-pause`, `--auto-approve` o `--total`**: no pregunta, continúa sin bloquear con `ui-ux-pro-max` y lo menciona una sola vez en el informe final.
     - **`rechazado`**: no se vuelve a ofrecer en el proyecto.
     - **`aceptado` pero no conectado**: recordatorio de una línea y continúa sin bloquear.
   - Ejecuta rol `ux-designer` con la spec aprobada.
   - Salida: `<vault>/GeboArt.Dev/Proyectos/<proyecto>/UX/UX - <feature>.md` + `design-system/<proyecto>/MASTER.md`. Propuesta visual previa y pantallas con Google Stitch prioritarias con aprobación del dueño; `ui-ux-pro-max` actúa como apoyo/fallback sin imponer stack ajeno ni Bento Grid cuando no aplique. En Modo Total, cualquier decisión abierta se resuelve mediante el Protocolo de Decisión en lugar de supuestos.

3. **Diseño técnico**: ejecuta rol `architect` con la spec aprobada y UX.
   - Salida: `<vault>/GeboArt.Dev/Proyectos/<proyecto>/ADR/ADR <NNN> - <feature>.md`. Formaliza el stack visual, layout shell y autoriza explícitamente las dependencias de UI/gráficos.
   - **Modo Supervisado**: **Detente y espera aprobación** (cubre UX + ADR).
   - **Modo Continuo**: Omite la pausa y avanza a implementación.
   - **Modo Total**: Aplica el Protocolo de Decisión para decisiones técnicas abiertas, registra `D-n` en `Acta de Consenso - <slug>.md`, deja acciones Nivel 3 en `Pendientes.md` y avanza a implementación sin pausa.

4. **Implementación**: ejecuta roles `backend-dev` y/o `frontend-dev` con las tareas del ADR y el diseño UX.
   - Escriben el código de producción y sus tests unitarios aplicando Bento Grid, componentes ricos (KPIs con badges, micro-gráficos) y accesibilidad.

5. **Validación QA**: ejecuta rol `qa-engineer` con la spec, el ADR y los cambios implementados.
   - Valida 100% tests pasando, cobertura funcional y **Visual Definition of Done** (verificación de layout estructurado, iconografía y ausencia de tablas/texto crudo sin estilo). Salida: `<vault>/GeboArt.Dev/Proyectos/<proyecto>/QA/QA - <feature>.md`.

6. **Revisión de código y cierre**: ejecuta rol `code-reviewer` para auditar calidad, seguridad, cumplimiento estricto del ADR, higiene de autoría/privacidad (cero menciones IA/Obsidian) y ausencia de duplicación evitable.
   - Solo tras `qa-engineer` + `code-reviewer` aprobados: abrir PR hacia `development` con `Refs #N` (no `Closes #N`) y fusionar en `development` según política A3 (`production` y releases requieren autorización explícita del dueño).
   - Actualizar el archivo de novedades **solo si existe** en el proyecto; actualizar `README.md` si existe o **sugerir al dueño crearlo** si falta (sin crearlo sin confirmación). Emitir informe compacto en español sin duplicar textos entre sesiones.
