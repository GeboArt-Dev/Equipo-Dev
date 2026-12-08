# Regla editorial de la nota para usuario final

Fuente única. Aplica a notas de versión, changelogs para usuarios, comunicados de despliegue y novedades de producto. No aplica a artefactos técnicos (CHANGELOG técnico, ADR, QA, Fix).

## Dos audiencias
| Aspecto | Nota técnica | Nota para usuario final |
|---|---|---|
| Lector | Desarrolladores, mantenedores, auditoría | Usuario final no técnico del proyecto destino |
| Destino | CHANGELOG técnico del proyecto, si existe; si no, el vault | Destino configurado (release, archivo de novedades, comunicado); si no hay, chat y vault |
| Formato | El del CHANGELOG existente; si no hay, Keep a Changelog | `Versión X.Y.Z` y categorías `✅ Corregido`, `✨ Mejorado`, `🆕 Nuevo`, `⚡ Optimizado`, en ese orden |
| Vocabulario | Permite clases, métodos, endpoints, commits, PR y excepciones | Prohíbe identificadores técnicos, GitHub, Pull Request, Commit, Patch y los términos privados del proyecto |
| Validador | No se aplica | Obligatorio siempre |

## Reglas
| Regla | Valor |
|---|---|
| Traducción | Cambio técnico → impacto funcional → beneficio para el usuario |
| Categorías y orden | `✅ Corregido`, `✨ Mejorado`, `🆕 Nuevo`, `⚡ Optimizado` |
| Prohibido | Nombres de clases, tablas, endpoints, controladores y métodos; stack traces; excepciones; los términos GitHub, Pull Request, Commit y Patch; identificadores de ticket (`#123`, `PROJ-45`) |
| Longitud | Cada punto ocupa 1 o 2 líneas, con un máximo de 120 caracteres (grafemas) por línea, viñeta incluida |
| Encabezado | `Versión X.Y.Z` (acepta prelanzamientos como `1.4.0-beta.1`); las secciones vacías se omiten |
| Tono | Confianza, profesionalidad, evolución constante y orientación al usuario; nunca informe técnico, commit ni conversación interna |
| Pregunta de control | "¿Un usuario final entendería este mensaje y percibiría valor?" Si no, se reescribe |

## Procedimiento obligatorio
Redactar, ejecutar el validador (`scripts/validar-nota.mjs`), reescribir hasta 0 infracciones y entregar. Nunca se entrega una nota de usuario inválida, con o sin el comando `/release-notes`.

## Ejemplos (ficticios)
- "Se corrigió NullReferenceException en OrderController" → "Mayor estabilidad al procesar pedidos".
- "Se actualizó el método de validación del formulario" → "Validación de información más confiable durante el registro".

```text
Versión 1.4.0

✅ Corregido
- Mayor estabilidad al procesar pedidos

🆕 Nuevo
- Ahora puede consultar el estado de sus pedidos desde una sola pantalla
```

## Excepciones de marca
Un nombre de producto con forma de código (por ejemplo `NombreDeMarcaEjemplo`, `MiAppEjemplo` o `Node.js`) puede dar un falso positivo de `identificador-tecnico`. Cómo resolverlo:
- Local, con `--proyecto`: añade la marca a `permitidos` en `Terminos privados - Release Notes <Proyecto>.md` del vault del proyecto (coincidencia exacta, sin distinguir mayúsculas).
- CI, con `--ci` (no lee el vault): pasa `--permitir <marca>` por cada marca, por ejemplo `--permitir NombreDeMarcaEjemplo`.
- Alternativa: reescribe el punto sin el nombre con forma de código.
Eximir una marca solo afecta a `identificador-tecnico`, nunca a términos prohibidos ni a tickets. No existe una lista global de marcas; se declaran por proyecto.

## Reglas medibles del validador
`nota-sin-contenido`, `cabecera-version`, `version-no-coincide`, `categoria-no-permitida`, `orden-categorias`, `seccion-vacia`, `punto-fuera-de-categoria`, `punto-demasiado-largo`, `longitud`, `termino-prohibido`, `identificador-tecnico`, `identificador-ticket`, `stack-trace`, `pie-tecnico-mal-delimitado`.
