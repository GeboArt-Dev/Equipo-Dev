# Bloqueo de publicación en CI para un proyecto de cliente (opcional)

Desactivado por defecto. Solo el dueño lo activa, proyecto a proyecto, sin necesitar el visto bueno del cliente. El agente nunca lo activa ni edita los campos `bloqueoCi`, `bloqueoCiActivadoPor` y `bloqueoCiFecha`.

## Cuándo preparar el paso
Solo si la configuración del proyecto en el vault tiene `bloqueoCi: true`, `bloqueoCiActivadoPor: dueño` y `bloqueoCiFecha` válida. El agente **prepara** el workflow y lo entrega al dueño; no hace commit ni push sin su autorización explícita.

## Paso de CI sugerido (ejemplo con nombres ficticios)
1. Descargar el ZIP del release de Equipo-Dev fijado por versión y su `.sha256`.
2. Verificar SHA256 y la atestación: `gh attestation verify <archivo> -R GeboArt-Dev/Equipo-Dev`.
3. Extraer el ZIP y ejecutar, sobre el archivo de nota que use el proyecto:
   `node <carpeta-extraida>/skills/release-notes/scripts/validar-nota.mjs validar --archivo notas-de-version/v$VERSION.md --version $VERSION --audiencia usuario --ci`
4. Un código distinto de 0 falla el job y la publicación no ocurre.

Pasa `VERSION` y cualquier valor externo por `env:`, nunca interpolado dentro de `run:`.

## Límite
El modo `--ci` solo aplica las reglas base: la lista privada de términos no sale del vault. La validación con lista privada se hace en local antes de crear el tag.
