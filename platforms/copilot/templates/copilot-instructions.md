# Instrucciones de Equipo Dev para GitHub Copilot

Este repositorio utiliza el sistema de trabajo `equipo-dev` con flujo multi-rol.

## Modos de Ejecución
- **Modo Supervisado / Interactivo (por defecto)**: Flujo estándar con pausas de aprobación en pasos 2 (Spec) y 5 (Diseño UX + ADR).
- **Modo Continuo / Autónomo (`--no-pause` o `--auto-approve`)**: Omite las pausas de aprobación intermedia de diseño, adoptando supuestos técnicos razonables documentados en artefactos salvo dudas bloqueantes de negocio.

## Flujo por Feature (/feature)
1. **Product Owner (`product-owner`)**: Especificación con historias de usuario, criterios de aceptación en Gherkin (Dado/Cuando/Entonces) y priorización MoSCoW en `docs/specs/<feature>.md`.
2. **Pausa**: Aprobación del dueño de la especificación (omitida en modo continuo salvo duda bloqueante).
3. **Diseñador UI/UX (`ux-designer`)**: Si la feature incluye pantallas o interfaz de usuario, define flujos, estados, diseño y design system con tokens en `docs/ux/<feature>.md`.
4. **Arquitecto (`architect`)**: Diseño técnico, contratos de API/datos, seguridad y plan de tareas ordenado en `docs/adr/<NNN>-<feature>.md`.
5. **Pausa**: Aprobación del dueño del diseño técnico y contratos (omitida en modo continuo).
6. **Desarrollo Backend / Frontend (`backend-dev` / `frontend-dev`)**: Implementación estricta de las tareas del ADR y pruebas unitarias/componentes correspondientes.
7. **QA Engineer (`qa-engineer`)**: Validación de cada criterio de aceptación con tests en `docs/qa/<feature>.md`.
8. **Code Reviewer (`code-reviewer`)**: Revisión final de seguridad (OWASP Top 10), calidad y verificación de cumplimiento del ADR antes del cierre.

## Protocolo de Remediación Rápida (`/fix`)
Circuito técnico directo para bugs, excepciones y regresiones (`/fix <descripción o traza>`):
1. Omite etapas de Product Owner, UX Designer y Arquitecto y pausas de diseño.
2. **Desarrollador (`backend-dev` / `frontend-dev`)**: Formulación de Causa Raíz (RCA ≤ 5 líneas), test automatizado de regresión obligatorio (rojo a verde) y parche mínimo indispensable.
3. **QA Engineer**: Valida con la suite completa de pruebas (máximo 3 reintentos antes de escalar al dueño).
4. **Code Reviewer**: Auditoría de seguridad OWASP y calidad (máximo 3 reintentos).
5. **Artefacto sintético**: Registro documental ligero en `<vault>/Proyectos/<proyecto>/Fixes/Fix - <slug>.md` (sustituye a `docs/fixes/<slug>.md`).

## Memoria (Obsidian): fuente de verdad
- `<vault>` = Resuelto dinámicamente (`$OBSIDIAN_VAULT_PATH` o `.tete360-init.json`). Toda la documentación de todos los proyectos vive ahí, nunca en el repo.
- `<proyecto>`: valor de `Proyecto en memoria:` en `.github/copilot-instructions.md`; si no existe, nombre de la carpeta del proyecto (crear `Proyectos/<proyecto>/` + nota índice, enlazarla desde `Proyectos` y añadir la línea a `.github/copilot-instructions.md` avisando al dueño).
- Consultar siempre: al empezar cualquier tarea, el orquestador y cada subagente consultan la memoria del proyecto y las carpetas compartidas `Decisiones/` y `Aprendizajes/`.
- Guardar siempre: nombre único con prefijo de tipo (`Spec - `, `UX - `, `ADR <NNN> - `, `QA - `, `Fix - `), frontmatter `tags: [<proyecto>, <tipo>]`, enlace `[[<proyecto>]]` y entrada en la nota índice del proyecto. Al terminar, refrescar memoria (`graph_refresh`).
- Si Obsidian no responde: avisar al dueño y no escribir documentación hasta resolverlo.
- Exportar al repo solo bajo pedido del dueño: copia de solo lectura a `docs/` con fecha y origen (no se edita en el repo, se modifica en el vault y se vuelve a exportar).

## Comunicación para usuario final
- Al redactar notas de versión, changelogs para usuarios, comunicados de despliegue o novedades, aplica la regla editorial del skill `release-notes` (no aplica a CHANGELOG técnico, ADR, QA ni Fix).
- Formato: cabecera `Versión X.Y.Z`; categorías `✅ Corregido`, `✨ Mejorado`, `🆕 Nuevo`, `⚡ Optimizado` en ese orden; secciones vacías omitidas; cada punto de 1 o 2 líneas de 120 caracteres como máximo.
- Prohibido en la nota de usuario: nombres de clases, tablas, endpoints, métodos, stack traces, excepciones, tickets y los términos GitHub, Pull Request, Commit y Patch.
- Procedimiento obligatorio: redactar, ejecutar `validar-nota.mjs` (skill `release-notes`), reescribir hasta 0 infracciones y entregar; nunca entregues una nota de usuario inválida. La lista privada de términos vive solo en el vault del proyecto.

## Reglas de Ejecución y Seguridad
- **Reglas transversales (SSoT)**: consulta `skills/dev-rules/references/reglas-trabajo-dev.md` antes de trabajar en cualquier issue o cambio.
- **Salvaguardas críticas inviolables y política `development` vs `production` (A3)**: en `development` se permite `commit`, `push`, PR (`Refs #N`) y merge tras `qa-engineer` + `code-reviewer` aprobados (salvo orden contraria). `production`, hotfix en `production`, BD `production`, datos reales, sistemas externos, comandos destructivos y releases permanecen bloqueados sin autorización explícita del dueño.
- **UI/UX prioritario (A4)**: todo cambio visual requiere propuesta visual previa y pantallas con Google Stitch aprobadas por el dueño; `ui-ux-pro-max` actúa como apoyo/fallback sin imponer stack ajeno.
- **Autoría y privacidad (A5)**: autoría exclusiva del usuario del repo; `0` menciones a IA, modelos, agentes, `Co-Authored-By` de IA, bóveda u Obsidian en commits, PRs, issues, ramas, código o docs del repo. Prohibido leer carpetas de otro proyecto.
- **Novedades y `README.md`**: actualizar archivo de novedades solo si existe (no inventarlo); actualizar `README.md` si existe o sugerir al dueño crearlo si falta; releases solo bajo pedido explícito.
- Sigue siempre las convenciones de código y el stack especificado en el proyecto; no realices cambios fuera de lo aprobado en la spec y el ADR.
- Seguridad: nunca almacenes secretos ni tokens en código, valida toda entrada externa, BD `development` escribible solo si el proyecto lo autoriza sin correos/mensajería real, y escala tras 3 fallos consecutivos en QA.
