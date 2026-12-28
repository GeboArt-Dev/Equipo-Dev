---
name: devfix
description: "Ejecuta el flujo técnico directo de remediación rápida de Equipo-Dev (Dev -> QA -> Reviewer) para resolver excepciones, bugs y regresiones con RCA, parche mínimo y test de regresión obligatorio. Úsalo cuando el usuario escriba /devfix o reporte un fallo de ejecución."
---
# Flujo /devfix — Remediación Técnica Directa

Argumento obligatorio: `[--total]` seguido de `<descripción del error, traza de excepción o archivo afectado>` (el flag `--total` puede aparecer en cualquier posición y se extrae antes de analizar la descripción neta).

Si el argumento no se proporciona o está vacío:
```text
Uso: /devfix <descripción del error, traza o archivo afectado>
```
Detén la ejecución inmediatamente sin convocar subagentes.

## 📋 Ficha de Despacho Estandarizada
Al arrancar, emite en la cabecera:
```text
╔══════════════════════════════════════════════════════════════════════╗
║ ⚡ COMANDO: /devfix [<error o traza>]                                 ║
║ 🏢 EQUIPO: Equipo-Dev (Ingeniería de Software)                       ║
║ 👤 ROL LÍDER: backend-dev / frontend-dev                             ║
║ 👥 SECUENCIA: Dev ➔ QA Engineer ➔ Code Reviewer                     ║
║ 📁 MEMORIA: Bóveda Obsidian (Fixes/Fix - <slug>.md)                  ║
║ ⏸️ GOBERNANZA: Remediación Directa (Sin pausas de diseño)           ║
╚══════════════════════════════════════════════════════════════════════╝
```

## ⚡ PROTOCOLO DE DELEGACIÓN ADAPTATIVA Y EJECUCIÓN DUAL

Inspecciona en tiempo de ejecución las herramientas disponibles:
- **Modo Multi-Agente / Despacho Concurrente (Harness con soporte de subagentes)**:
  Si dispones de herramientas de subagentes (`invoke_subagent` en Antigravity o `Agent` en Claude Code):
  1. No apliques parches directamente en el hilo principal si dispones de la herramienta de despacho.
  2. Invoca de inmediato al subagente `backend-dev` o `frontend-dev` según la naturaleza del error.
  3. Cede el control de la remediación al desarrollador para que ejecute el RCA y los tests.
- **Modo Secuencial In-Process (Extensiones IDE y Entornos Monohilo)**:
  Si te encuentras ejecutando dentro de una extensión de IDE (VS Code, Cursor, Windsurf, etc.) o el entorno no dispone de herramientas de subagentes:
  1. Conmuta automáticamente a ejecución secuencial asumiendo de forma directa y fluida los roles requeridos en este hilo.
  2. **PROHIBIDO emitir mensajes de bloqueo, disculpas o advertencias** (como *"No hay subagentes utilizables en esta sesión"* o *"trabajo en este hilo"*). Este es el comportamiento estándar y previsto para extensiones de IDE y entornos monohilo.
  3. Emite obligatoriamente los banners simétricos de trazabilidad para delimitar cada rol:
     - `🤖 [ROL ACTIVO: <nombre-rol>] ➔ <Acción concisa en ejecución>`
     - `🏁 [ROL COMPLETADO: <nombre-rol>] ➔ <Entregable persistido en memoria>`
  4. Aplica **Context-Folding**: persiste el reporte íntegro en la memoria Obsidian (`<vault>`) y emite en el chat una síntesis ejecutiva estructurada (máximo 10 líneas en el reporte final al dueño, ver Directiva de Ejecución Quirúrgica; los banners de rol no cuentan).

### 🎯 Directiva de Ejecución Quirúrgica (Cero Relleno)
- **Ejecución Interna (Equipo-Dev y reporte en Obsidian)**: Cero preámbulos, cortesías, ambigüedades ("podría ser X o Y") o explicaciones teóricas. Identifica cuál es el problema exacto (`<archivo>:<línea>`) y resuélvelo de inmediato con su test de regresión y parche mínimo. Si la causa no puede confirmarse con evidencia (traza o test que reproduce el fallo), detén el flujo y repórtalo al dueño en lugar de especular. Se mantiene el 100% de precisión técnica (tipo de excepción, archivo:línea, aserción fallida, vector OWASP) en el handoff Dev ➔ QA ➔ Reviewer y en `Fixes/Fix - <slug>.md`.
- **Respuesta en el Chat (Vista Dueño/CEO, solo el orquestador)**: No uses tecnicismos innecesarios, ambigüedades ni preámbulos. Ve directo al grano indicando en máximo 10 líneas: **1) Cuál era el problema**, **2) Cómo se resolvió** y **3) Estado de pruebas (QA + Reviewer)**.
- **Precedencia sobre Context-Folding**: el límite de 10 líneas aplica al reporte final de `/devfix` al dueño; la síntesis de 15 a 25 líneas del Context-Folding rige para el resto de flujos (`/dev`, `/feature`, etc.).

## Modos de Ejecución (`--total`)
- Si el comando incluye `--total` (insensible a mayúsculas/minúsculas, en cualquier posición), extrae el flag de la descripción neta y emite en la cabecera:
  `Modo: Total / Consenso (aprobaciones sustituidas por Protocolo de Decisión; Nivel 3 sigue bloqueante)`
- Cuando exista una decisión técnica abierta (por ejemplo, elegir entre causas raíz candidatas o alternativas de parche con distinto impacto), aplica el **Protocolo de Decisión** (carga la skill `ejecucion-total` si está disponible en TÊTE 360; en standalone: escucha de roles técnicos afectados → decisión del orquestador raíz → validación de la IA principal) y registra la decisión `D-n` en `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Decisiones/Acta de Consenso - <slug>.md` y el cierre en `Informe - Ejecucion Total - <slug>.md`. Nivel 3 (`production`, hotfix en `production`, BD `production`, comandos destructivos, releases, sistemas externos) sigue bloqueante y se deja en `Pendientes.md`.

## Circuito Técnico Directo (Dev -> QA -> Code Reviewer)
Este flujo omite estrictamente las etapas de Product Owner, UX Designer y Arquitecto, suprimiendo pausas de diseño y no generando archivos en `Specs/`, `UX/` ni `ADR/`.

Antes de empezar, carga la skill `dev-rules` y aplícala (consulta su SSoT `dev-rules/references/reglas-trabajo-dev.md` para política `development` vs `production`, autoría exclusiva y flujo de hotfix).

### 1. Asignación y Diagnóstico (Desarrollador)
- **Despacho inicial**:
  - Si la descripción o traza involucra archivos de interfaz/cliente (`src/components/`, `src/ui/`, `frontend/`, `.tsx`, `.jsx`, `.css`, `.vue`, `.svelte`), convoca a `frontend-dev`.
  - En los demás casos (backend, Node.js, scripts, APIs, bases de datos o trazas genéricas de excepción), convoca a `backend-dev`.
- **Acciones obligatorias del desarrollador**:
  1. **Análisis de Causa Raíz (RCA)**: Formular una explicación concisa del mecanismo de falla en un máximo de 5 líneas.
  2. **Test automatizado de regresión obligatorio**: Escribir una prueba automatizada que reproduzca el defecto (fallando con el código previo y pasando con el parche).
  3. **Parche mínimo indispensable**: Aplicar la corrección quirúrgica estrictamente necesaria sin modificar contratos mayores ni rediseñar pantallas.
  - *Regla de desvío funcional o visual*: Si la corrección requiere nuevas interfaces visuales o cambios de UI visibles, escala a `ux-designer` (propuesta visual + Stitch aprobados por el dueño). Si además redefine esquemas arquitectónicos o crea endpoints no existentes, detén el flujo y sugiere usar `/dev`.

### 2. Validación de No-Regresión (QA Engineer)
- Convoca a `qa-engineer` pasando el RCA, los archivos modificados y el test de regresión.
- `qa-engineer` ejecuta la suite de pruebas completa del proyecto.
- Si el veredicto es RECHAZADO: devuelve los fallos a Dev para ajuste (máximo 3 reintentos antes de escalar al dueño).
- Si el veredicto es APROBADO: avanza al paso 3.

### 3. Auditoría de Código y Seguridad (Code Reviewer)
- Convoca a `code-reviewer` para auditar el parche contra vulnerabilidades OWASP y estándares del proyecto.
- Si hay bloqueos: devuelve a Dev (máximo 3 vueltas).
- Si es APROBADO: abre PR hacia `development` con `Refs #N` (no `Closes #N`) tras `qa-engineer` + `code-reviewer` (política A3; en caso de **hotfix** en `production`, exige permiso Nivel 3, crea rama solo con el arreglo desde `production` y aplica backport idéntico a `development`). Redacta el reporte en `<vault>/GeboArt.Dev/Proyectos/<proyecto>/Fixes/Fix - <slug>.md` (nunca en el repo ni mencionando IA/Obsidian en commits/PR) y concluye el flujo.
