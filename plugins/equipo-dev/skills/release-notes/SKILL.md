---
name: release-notes
description: Redacta y valida notas de versión según la audiencia (técnica o usuario final no técnico). Úsalo con /release-notes y siempre que debas redactar notas de versión, release notes, changelog para usuarios, novedades o un comunicado de despliegue; aplica la regla editorial y el validador determinista antes de entregar.
---
# /release-notes

Distingue dos audiencias y nunca entrega una nota de usuario final inválida. La regla completa está en `references/regla-editorial.md` (léela antes de redactar para usuario final). Consulta también `dev-rules/references/reglas-trabajo-dev.md` para reglas de novedades, autoría y releases.

## Sintaxis
`/release-notes [--audiencia tecnica|usuario] [--proyecto "<Nombre>"] [--version X.Y.Z | --rango A..B] [--destino changelog|release|archivo|comunicado|chat] [--no-pause|--auto-approve] <entrada libre: commits, historias, tickets>`

Sin entrada ni rango: no generes nada e indica que se aceptan commits, historias de usuario, tickets o un rango de versiones.

## Algoritmo (en este orden)
1. **Proyecto destino**: `--proyecto` explícito; si no, y la entrada sale del repo de la sesión (`--rango` o historial git del directorio actual), el proyecto de la sesión (`Proyecto en memoria:` del archivo guía; si falta, el nombre de la carpeta); con entrada libre y sin `--proyecto`, **pregunta** "¿Para qué proyecto es la nota?" (en modo continuo, detente). Imprime siempre `Proyecto destino: <P>` y el motivo.
2. **Audiencia**: el valor explícito prevalece (avisa si no coincide con el destino habitual); destino `changelog` implica técnica; `release`, `archivo` o `comunicado` implican usuario; sin pista, pregunta "¿técnica o usuario final?" (en modo continuo aplica usuario y deja constancia del supuesto). Valores válidos: `tecnica` y `usuario`; cualquier otro, error sin generar nota.
3. **Versión**: `--version` > extremo superior de `--rango` > fuente canónica (`fuenteVersion` de la configuración o, en orden, `package.json`, `*.csproj` `<Version>`, `pyproject.toml`, `Cargo.toml`) > preguntar. Nunca emitas una cabecera sin número; en modo continuo sin versión, detente.
4. **Rango**: verifica que ambas versiones existen (tags o entradas del CHANGELOG) y que A < B; si no, error que nombra la versión faltante o "rango invertido".
5. **Configuración**: la carga el CLI desde el vault (solo lectura). Sin configuración, aplica y **lista** los valores por defecto (nota en chat y vault, nada en el repo, bloqueo desactivado, idioma es). Si la configuración contradice lo detectado, informa la discrepancia y usa los valores por defecto.
6. **Redacción**: técnica, en el formato del CHANGELOG existente del proyecto (Keep a Changelog si no hay) sin reescribir historial; usuario, con la regla editorial. Clasifica cada elemento de entrada en una categoría o descártalo con motivo. Si nada tiene valor para el usuario, no generes nota; puedes proponer un texto genérico solo si el dueño lo aprueba.
7. **Validación (obligatoria para usuario)**: ejecuta el CLI y reescribe hasta 0 infracciones (máximo 3 iteraciones; si no lo logras, entrega como BORRADOR NO VÁLIDO y escala al dueño):
   `node <carpeta de este skill>/scripts/validar-nota.mjs validar --archivo <nota> --audiencia usuario --proyecto "<P>" --version X.Y.Z`
   Códigos: 0 válida, 1 inválida, 2 uso incorrecto, 3 nota no encontrada, 4 vault no disponible, 5 configuración inválida. Con código 4 avisa al dueño, entrega el texto marcado **BORRADOR - no validado contra la lista privada del proyecto** y no lo des por final. Con 5, informa el campo y detente.
8. **Entrega**: nota final en el chat, bloque aparte "Descartados" (elemento y motivo), `Proyecto destino`, `Audiencia` y motivo, valores por defecto aplicados y resultado del validador.
9. **Persistencia**: guarda la nota con las herramientas de memoria de `dev-rules` en `Proyectos/<P>/Release Notes/Nota de version - <P> v1-4-0 - usuario.md` (sufijo `- tecnica` si no hay CHANGELOG), con frontmatter `tags: [<proyecto>, release-notes]`, audiencia, versión, resultado del validador y qué elementos originaron cada punto. Si la carpeta del proyecto no existe, créala con su `Inicio.md` y avisa al dueño. No escribas nada en el repo del proyecto sin autorización del dueño.

## Salvaguardas
- La lista privada de términos y la configuración viven solo en el vault (`Proyectos/<P>/Release Notes/`); nunca las copies al repo ni a artefactos publicados.
- Nunca actives `bloqueoCi` ni edites sus campos: solo el dueño. Si `bloqueoCi` está activo, prepara (no apliques) el paso de CI descrito en `references/bloqueo-ci-clientes.md`.
- No publiques, subas ni hagas commit en `production` ni crees releases sin autorización explícita del dueño (releases solo bajo pedido explícito).
- Respeta el archivo de novedades existente del proyecto (no inventarlo si no existe) y segmenta las novedades por rol/audiencia garantizando que administración vea todas.
- Cero menciones a IA, modelos, agentes, `Co-Authored-By` de IA, bóveda u Obsidian en notas, archivos del repositorio o artefactos externos.
- Pie técnico (integridad, huellas, enlaces): va al final, entre `<!-- pie-tecnico:inicio -->` y `<!-- pie-tecnico:fin -->`, y el validador no lo evalúa.
- Comando local adicional: `node <carpeta de este skill>/scripts/validar-nota.mjs escanear --dir <repo> --proyecto "<P>"` comprueba que ningún término privado del proyecto aparece en un repo (0 coincidencias esperadas).
