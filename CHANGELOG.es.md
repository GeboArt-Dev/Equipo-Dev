# Historial de Cambios (Changelog)

Todos los cambios notables de este proyecto se documentan en este archivo.

El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto se adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.11.0] - 2026-12-28

### Añadido
- **Reglas centralizadas de trabajo en desarrollo (SSoT)**: nuevo archivo `src/skills/dev-rules/references/reglas-trabajo-dev.md` que unifica comunicación, flujos del equipo, convenciones de ramas, higiene de autoría, orden de pruebas, límites de base de datos, coordinación de sesiones, propiedades de issues y novedades segmentadas.
- **Modo de ejecución continua (`--total`)**: añadido a `/dev`, `/feature`, `/devfix` y `dev-rules` para resolver decisiones no críticas por consenso entre roles, manteniendo bloqueantes las aprobaciones de Nivel 3.
- **Prioridad de diseño visual**: las guías de UX, frontend y revisión priorizan propuestas visuales aprobadas en Google Stitch antes de implementar, con herramientas de respaldo alineadas al stack del proyecto.
- **Tests**: `tests/dev-work-rules.test.mjs` verifica la fuente única de verdad, los punteros desde roles y skills, y la alineación de plantillas.

### Cambiado
- Los siete roles, los skills principales (`dev-rules`, `dev`, `devfix`, `feature`, `release-notes`), el registro de Codex (`scripts/codex.mjs`) y las plantillas de editor (Cursor, Copilot) ahora apuntan a `reglas-trabajo-dev.md` sin duplicar reglas.
- Actualizados `tests/approval-control.test.mjs`, `tests/codex.test.mjs` y `tests/fix-skill.test.mjs` según el contrato centralizado.
- La versión pasa a 0.11.0.

**Qué significa esta versión**: comercialmente, calidad de entrega homogénea y comunicación más clara en cada proyecto; metodológicamente, una sola guía compartida que regula flujos, aprobación visual, higiene de autoría y ejecución continua; técnicamente, reglas centralizadas verificadas con tests automatizados en todos los destinos soportados.

---

## [0.10.0] - 2026-12-07

### Añadido
- **Release Notes Writer**: nuevo skill `release-notes` y comando `/release-notes` que distinguen dos audiencias (`tecnica` y `usuario`) y redactan notas para usuario final con la cabecera fija `Versión X.Y.Z` y las categorías `✅ Corregido`, `✨ Mejorado`, `🆕 Nuevo`, `⚡ Optimizado`. Resuelve proyecto destino, audiencia, versión y rango, y guarda cada nota en el vault del proyecto.
- **Validador determinista**: `src/skills/release-notes/scripts/` incluye un módulo puro (`nota-usuario.mjs`), un cargador de configuración del vault de solo lectura (`config-proyecto.mjs`) y un CLI sin dependencias (`validar-nota.mjs`) con los subcomandos `validar` y `escanear`, 14 reglas editoriales y códigos de salida 0 a 5. El modo `--ci` aplica solo las reglas base y nunca lee el vault.
- **Lista privada de términos por proyecto**: vive solo en el vault, en `Proyectos/<Proyecto>/Release Notes/` (`exportable: false`), aislada entre proyectos y nunca copiada al repositorio.
- **Regla obligatoria para todos los roles**: nueva sección "Comunicación para usuario final" en `dev-rules`, más reglas condensadas en las plantillas de Copilot y Cursor; el skill se registra en Codex (`equipo-dev-release-notes`, con sus referencias y scripts) y llega a las demás plataformas por el build existente. Prompt sugerido añadido al manifiesto.
- **Tests**: `tests/release-notes.test.mjs` cubre cada regla con casos que pasan y que fallan, los códigos de salida del CLI, la configuración, `escanear`, la distribución y el contrato del workflow de release.

### Cambiado
- Workflow de release: el job `build` bloquea el release si `notas-de-version/v<versión>.md` falta o es inválida (validador en modo `--ci`); la entrada del CHANGELOG pasa a ser solo una compuerta. El job `publish` compone el texto del release como la nota de usuario seguida del bloque de integridad como pie técnico delimitado por `<!-- pie-tecnico:inicio -->` y `<!-- pie-tecnico:fin -->`, con un enlace al historial técnico.
- El procedimiento de exportación de `dev-rules` excluye las notas marcadas `exportable: false`.
- Codex instala ahora siete skills (19 recursos); las listas de verificación de los hosts reportan ocho skills.
- La versión pasa a 0.10.0.

**Qué significa esta versión**: comercialmente, una comunicación de versiones que habla el idioma del usuario final; metodológicamente, una sola regla editorial y un solo validador compartidos por todos los roles, proyectos y plataformas, con compuerta bloqueante en este repositorio; técnicamente, un validador Node.js 22 sin dependencias con salida determinista, términos privados solo en el vault y un contrato de CI.

---

## [0.9.1] - 2026-12-04

### Añadido
- **Instalador firmado**: el workflow de release firma con Authenticode `install-claude.ps1` en un runner Windows con un certificado autofirmado `CN=GeboArt.Dev` (digest SHA256, sello de tiempo DigiCert) y verifica la huella del firmante, el sello de tiempo y que el contenido del script no cambió. El certificado público se publica como `equipo-dev-codesign.cer`; su huella y SHA256 figuran en las notas del release.
- **Atestaciones de procedencia**: el ZIP, su `.sha256`, ambos instaladores y el `.cer` se atestan con `actions/attest-build-provenance`. Verifique con `gh attestation verify <archivo> -R GeboArt-Dev/Equipo-Dev`.
- **Documentación**: sección de verificación de la descarga para usuarios y de creación del certificado y secretos para mantenedores (README y README.es).
- **Tests**: contrato estático de la firma, manejo de secretos, atestación y documentación en `tests/release.test.mjs`.

### Cambiado
- Workflow de release dividido en tres jobs con permisos mínimos: `build` (solo lectura, tests y artefactos), `sign` (Windows, custodia los secretos de firma) y `publish` (atestación, release y retención). El release falla, y no se publica nada, si faltan `CODESIGN_PFX_BASE64` o `CODESIGN_PFX_PASSWORD`.
- Acciones actualizadas a versiones con Node 24 fijadas por SHA de commit: `actions/checkout` v7.0.1 y `actions/setup-node` v7.2.0.
- La versión pasa a 0.9.1.

**Qué significa esta versión**: comercialmente, una distribución más confiable para usuarios finales; metodológicamente, sin cambios en el flujo del equipo; técnicamente, una cadena de suministro firmada y atestada para los scripts del release (autofirmado: la garantía real es la atestación).

---

## [0.9.0] - 2026-12-03

### Agregado
- **Marketplace en GitHub**: el repositorio es ahora un marketplace de Claude Code. Se instala con `claude plugin marketplace add GeboArt-Dev/Equipo-Dev` y luego `claude plugin install equipo-dev@equipo-dev --scope user`. El catálogo está en `.claude-plugin/marketplace.json` y apunta a `plugins/equipo-dev/`, una copia compilada generada con `npm run build:marketplace`.
- **Instaladores del release**: `scripts/release/install-claude.ps1` (Windows) e `install-claude.sh` (macOS/Linux). Descargan o reciben el ZIP del release, verifican SHA256, extraen en `~/.equipo-dev/marketplace/<versión>`, ejecutan `claude plugin validate`, registran el marketplace e instalan o actualizan el plugin en alcance `user`, y confirman el resultado con `claude plugin list --json`. Validan la entrada de forma estricta, rechazan entradas de ZIP inseguras y son idempotentes.
- **Artefactos del release**: `npm run release:artifacts` genera un `dist/release/equipo-dev-claude-code-v<versión>.zip` determinista (marketplace listo para usar), su `.sha256` y ambos instaladores.
- **Workflow de release**: `.github/workflows/release.yml` se ejecuta con cada tag `v*` (Node 22), verifica que tag y `package.json` coincidan, ejecuta los tests y la verificación de sincronía del marketplace, publica el release con notas tomadas de este changelog y depura releases antiguos conservando el anterior y el nuevo.
- **Tests**: `tests/release.test.mjs` cubre la sincronía del marketplace con `src/`, artefactos deterministas, el contrato estático de instaladores y workflow, y ejecuta los instaladores contra un CLI `claude` simulado.

### Cambiado
- La versión pasa a 0.9.0 (`package.json`, `src/manifest.json` y manifiestos generados).
- Normalización de texto (LF) en los archivos generados del plugin para que los hashes sean estables entre sistemas operativos.
- Los mensajes de `host-plugins` informan siete skills y `/devfix`.

### Corregido
- Suite de tests de nuevo en verde: expectativas de Codex actualizadas a seis skills y 13 recursos trazables, tests del contrato `/fix` migrados a `/devfix` (salvaguardas verificadas vía `dev-rules`), el test de ZIP lee el directorio central en Node sin depender del `tar` de la plataforma y se restaura en `architect.md` la línea de cierre "ADR listo para aprobación del dueño".

**Qué representa esta versión**: a nivel comercial, instalación y actualización con un solo comando para usuarios finales; a nivel metodológico, sin cambios en el flujo del equipo; a nivel técnico, una cadena de distribución versionada y reproducible.

---

## [0.8.0] - 2026-10-22

### Agregado
- **Host de plugins de agentes de VS Code**: paquete nativo para VS Code Agent Plugins, separado de la extensión oficial de Claude, con la entrada `chat.pluginLocations` combinable y sin mutar el perfil.
- **Gestión del marketplace de Claude**: `scripts/host-plugins.mjs` (diagnose, install, update) construye el marketplace local y usa el gestor oficial de Claude, con detección de conflictos de origen y verificación posterior.
- **Paquetes ZIP reproducibles** con SHA256 e inventario oculto de compilación por host.
- **Memoria de largo plazo (Obsidian)**: `/memoria-setup`, cliente dual de bóveda, exportación de solo lectura y Obsidian como fuente única de verdad para specs, ADR, QA y fixes.
- **Modo dual RESPIRA, skills `/dev` y `/devfix`**, banners simétricos de rol, delegación adaptativa para IDE y entornos monohilo, playbooks canónicos y directiva de ejecución quirúrgica.

### Cambiado
- `/fix` fue reemplazado por `/devfix`; los artefactos viven en la bóveda (`Fixes/Fix - <slug>.md`).

---

## [0.7.0] - 2026-10-20

### Agregado
- **Habilidad Canónica de Remediación Rápida (`/fix`)**: Incorporación del comando `/fix <descripción o traza>` para la corrección quirúrgica de bugs, excepciones y regresiones (ADR 006). Ahorro de entre 60% y 75% de tokens y reducción de latencia en ≥50% al suprimir etapas de PO, UX, Arquitecto y pausas de diseño.
- **Test de Regresión Obligatorio**: Requisito innegociable de formulación de Causa Raíz (RCA ≤ 5 líneas), test automatizado que reproduce el fallo (rojo a verde) y parche de código mínimo indispensable.
- **Documentación Liviana de Defectos**: Generación automática de artefactos sintéticos en `docs/fixes/<slug>.md` con registro de RCA, archivos modificados y verificación de no-regresión.
- **Filtrado Dinámico en `/dev-report`**: Ocultación completa de las filas de Product Owner, Diseñador UX y Arquitecto y compuertas `⏸` de diseño en flujos de tipo `FIX`, mostrando únicamente el circuito técnico activo (`Dev`, `QA`, `Reviewer`).
- **Soporte de Panel en Vivo para Claude Code**: Tipos extendidos con `FlowKind = 'feature' | 'fix'` y renderizado en `register.tsx` de un panel compacto de 3 roles técnicos para remediaciones FIX.
- **Empaquetado de Plugins (`--package`)**: Soporte para generación automática de paquetes `.zip` y `.plugin` (`npm run package:claude`, `npm run package:all`) compatibles con la interfaz gráfica de Claude Desktop y cargadores de extensiones.
- **Sincronización Automática Multi-IDE (Git Hooks)**: Incorporación de `scripts/setup-hooks.mjs` y comando `npm run setup:hooks` para instalar hooks de `post-commit` y `post-merge`, manteniendo Antigravity, Claude Code y Codex actualizados automáticamente tras cada commit o pull.
- **Cobertura de Pruebas Ampliada**: Suite `tests/fix-skill.test.mjs` y validación de hooks, elevando la cobertura a 67 pruebas automatizadas (`67/67 aprobadas`).

---

## [0.6.0] - 2026-10-16

### Añadido
- **Modos de Ejecución Autónomo y Supervisado**: Incorporación de modificadores `--no-pause` y `--auto-approve` para el comando `/feature`, permitiendo ejecuciones continuas desatendidas sin pausas en las compuertas de diseño, preservando de manera inviolable las compuertas de seguridad (`git commit`, `git push`, comandos destructivos) (ADR 005).
- **Instalación Simultánea Multi-Plataforma**: Comando CLI `--install-all` en `scripts/build.mjs` y script `npm run install:all` para compilar e instalar al mismo tiempo en Google Antigravity, Claude Code y OpenAI Codex.
- **Adaptador para OpenAI Codex**: Soporte nativo para OpenAI Codex vía `scripts/codex.mjs`, empaquetado determinista, instalación transaccional automatizada en `~/.agents/skills`, rollback y suite de pruebas dedicadas (ADR 004).
- **Optimización de Prompts y Ahorro de Tokens**: Rediseño integral de los 7 prompts canónicos en `src/agents/`, reduciendo el consumo de tokens (~15-30%), exigiendo diagnóstico directo en 1ª frase y calibración epistémica con `[Seguro]`, `[Probable]`, `[Especulando]` para PO y Architect (ADR 002).
- **Rol de DevOps Integrado en Backend Dev**: Generación automática de Dockerfiles multi-stage y pipelines CI/CD en YAML completos con instrucciones operativas directas (≤ 3 oraciones).
- **Rol de Documentador Integrado en QA Engineer**: Mantenimiento automático del `README.md` del proyecto y documentación técnica de nuevas funciones y hooks en una sola frase corta al verificar tareas.
- **Enfoque Mobile-First y Accesibilidad WCAG 2.1 AA**: Reglas de maquetación prioritarias para móviles (< 640px), enlace estricto a tokens del design system y checklist WCAG 2.1 AA (contraste ≥ 4.5:1, áreas de toque ≥ 44x44px, foco visible y navegación por teclado) en `ux-designer` y `frontend-dev`.
- **Filtro Exclusivo de Hallazgos Críticos**: `code-reviewer` restringe observaciones al 100% en defectos bloqueantes de seguridad, contratos o lógica, eliminando debates subjetivos de estilo.
- **Ampliación de Pruebas Automatizadas**: Cobertura expandida a 58 pruebas automatizadas nativas (`58/58 passed`), incorporando `tests/agent-optimization.test.mjs`, `tests/codex.test.mjs` y `tests/approval-control.test.mjs`.

### Cambiado
- **Renombrado de Habilidad Canónica**: Renombrado de `equipo-panel` a `dev-report` (`/dev-report`) en definiciones canónicas, adaptadores de plataforma, pruebas y documentación (ADR 003).
- **Actualización Integral de Documentación**: Sincronización completa de las guías en inglés y español con especificaciones de modos de ejecución, instalación multi-plataforma y tablas de referencia.

---

## [0.5.0] - 2026-10-14

### Añadido
- **Arquitectura Multi-IA**: Reestructuración de `equipo-dev` bajo el patrón Source-Adapter-Target (`src/`, `platforms/`, `dist/`), separando la lógica agnóstica de los adaptadores de cada host de IA (ADR 001).
- **Compilador Nativo sin Dependencias**: Compilador CLI nativo en Node.js 18+ (`scripts/build.mjs`) compatible con Google Antigravity, Claude Code, Cursor y GitHub Copilot.
- **Protección contra Path Traversal**: Validación estricta de rutas con `assertWithin` y verificación de destinos de instalación autorizados (`isAuthorizedInstallTarget`).
- **Suites de Pruebas del Compilador**: Añadidas `tests/build.test.mjs` y `tests/qa-verification.test.mjs`.

---

## [0.4.1] - 2026-10-13

### Cambiado
- Migración de las herramientas de estado y reinicio a habilidades estándar (`equipo-panel`, `equipo-reiniciar`).
- Soporte de salida en texto estructurado como fallback para entornos sin panel gráfico lateral.

---

## [0.4.0] - 2026-10-12

### Añadido
- Reanudación de funcionalidades en curso: `/feature continuemos con <nombre>` escanea automáticamente artefactos en `docs/specs/`, `docs/ux/`, `docs/adr/` y `docs/qa/` para retomar el flujo desde el último paso sin repetir trabajo completado.

---

## [0.3.0] - 2026-10-10

### Añadido
- **Rol de Diseñador UI/UX**: Incorporación del subagente `ux-designer` integrado con `ui-ux-pro-max`, generando `docs/ux/<feature>.md` y tokens en `design-system/`.
- Expansión del equipo de desarrollo a 7 roles de ingeniería especializados.

---

## [0.2.0] - 2026-10-08

### Añadido
- Panel lateral en vivo para Claude Code y bitácora de sesión (`bitacora.mjs`) para seguimiento de subagentes y compuertas de aprobación del dueño.
- Creación de los comandos `/equipo-panel` y `/equipo-reiniciar`.

---

## [0.1.0] - 2026-10-05

### Añadido
- Versión inicial del equipo de desarrollo de software `equipo-dev` con ciclo ágil: Product Owner, Arquitecto, Backend Developer, Frontend Developer, QA Engineer y Code Reviewer.
- Dos compuertas obligatorias de aprobación humana (Especificación y Arquitectura).
