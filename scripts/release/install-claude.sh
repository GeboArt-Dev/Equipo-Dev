#!/usr/bin/env sh
# Instalador de Equipo Dev para Claude Code desde el ZIP de un release (macOS, Linux, Git Bash/WSL).
# Uso: install-claude.sh [--version X.Y.Z] [--zip RUTA.zip [--sha256 HEX]] [--install-root DIR]
set -eu

REPO="GeboArt-Dev/Equipo-Dev"
MARKET="equipo-dev"
PLUGIN_ID="equipo-dev@equipo-dev"
VERSION=""
ZIP=""
EXPECTED_SHA=""
INSTALL_ROOT=""
TMP=""

say() { printf '[equipo-dev] %s\n' "$*"; }
die() { printf '[equipo-dev] ERROR: %s\n' "$*" >&2; exit 1; }
cleanup() { if [ -n "$TMP" ] && [ -d "$TMP" ]; then rm -rf "$TMP"; fi; }
trap cleanup EXIT INT TERM

usage() {
  cat <<'EOF'
Uso: install-claude.sh [--version X.Y.Z] [--zip RUTA.zip [--sha256 HEX]] [--install-root DIR]
  --version       Version del release a instalar (por defecto, la ultima publicada).
  --zip           ZIP local ya descargado (requiere --version). Su SHA256 se toma de --sha256 o de RUTA.zip.sha256.
  --install-root  Directorio de marketplaces (por defecto ~/.equipo-dev/marketplace).
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --version) [ $# -ge 2 ] || die "--version requiere un valor"; VERSION="$2"; shift 2 ;;
    --zip) [ $# -ge 2 ] || die "--zip requiere un valor"; ZIP="$2"; shift 2 ;;
    --sha256) [ $# -ge 2 ] || die "--sha256 requiere un valor"; EXPECTED_SHA="$2"; shift 2 ;;
    --install-root) [ $# -ge 2 ] || die "--install-root requiere un valor"; INSTALL_ROOT="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) usage >&2; die "argumento no reconocido: $1" ;;
  esac
done

# ---- Validacion estricta de entrada ----
if [ -n "$VERSION" ]; then
  printf '%s' "$VERSION" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.]+)?$' || die "version invalida: use X.Y.Z"
fi
if [ -n "$EXPECTED_SHA" ]; then
  printf '%s' "$EXPECTED_SHA" | grep -Eq '^[0-9a-fA-F]{64}$' || die "--sha256 debe tener 64 caracteres hexadecimales"
fi
if [ -n "$ZIP" ]; then
  [ -n "$VERSION" ] || die "--zip requiere --version"
  [ -f "$ZIP" ] || die "no existe el ZIP indicado"
fi
[ -n "${HOME:-}" ] || die "HOME no esta definido"
[ -n "$INSTALL_ROOT" ] || INSTALL_ROOT="$HOME/.equipo-dev/marketplace"
case "$INSTALL_ROOT" in
  /*) ;;
  *) die "--install-root debe ser una ruta absoluta POSIX (sin letra de unidad)" ;;
esac
case "$INSTALL_ROOT" in
  ..|../*|*/..|*/../*|*\\*|*:*) die "--install-root contiene caracteres o segmentos no permitidos" ;;
esac

# ---- Dependencias ----
command -v claude >/dev/null 2>&1 || die "no se encontro 'claude' en PATH; instale Claude Code primero"
if command -v sha256sum >/dev/null 2>&1; then sha_of() { sha256sum "$1" | cut -d' ' -f1; }
elif command -v shasum >/dev/null 2>&1; then sha_of() { shasum -a 256 "$1" | cut -d' ' -f1; }
else die "se requiere sha256sum o shasum"; fi
command -v unzip >/dev/null 2>&1 || die "se requiere 'unzip'"
if command -v jq >/dev/null 2>&1; then JSON_TOOL=jq
elif command -v node >/dev/null 2>&1; then JSON_TOOL=node
else die "se requiere jq o node para leer el inventario JSON de Claude"; fi

# json_query <modo> : lee JSON por stdin. Modos: market-path, plugin-state, catalog-version
json_query() {
  mode="$1"
  if [ "$JSON_TOOL" = jq ]; then
    case "$mode" in
      market-path) jq -r --arg n "$MARKET" '[.[]? | select(.name==$n) | (.path // .installLocation // .source.path // (if (.source|type)=="string" then .source else empty end))] | first // empty' ;;
      plugin-state) jq -r --arg id "$PLUGIN_ID" '[.[]? | select(.id==$id and .scope=="user")] | "\(length) \(.[0].version // "-") \(.[0].enabled // "-")"' ;;
      catalog-version) jq -r --arg n "$MARKET" 'if .name==$n then (.plugins[0].version // empty) else empty end' ;;
    esac
  else
    node -e '
      let raw = ""; process.stdin.on("data", c => raw += c).on("end", () => {
        const mode = process.argv[1], market = process.argv[2], id = process.argv[3];
        const d = JSON.parse(raw);
        if (mode === "market-path") {
          const m = (Array.isArray(d) ? d : []).find(x => x.name === market);
          const p = m && (m.path || m.installLocation || (m.source && m.source.path) || (typeof m.source === "string" ? m.source : ""));
          console.log(p || "");
        } else if (mode === "plugin-state") {
          const l = (Array.isArray(d) ? d : []).filter(x => x.id === id && x.scope === "user");
          console.log(l.length + " " + (l[0] && l[0].version !== undefined ? l[0].version : "-") + " " + (l[0] && l[0].enabled !== undefined ? l[0].enabled : "-"));
        } else if (mode === "catalog-version") {
          console.log(d.name === market && d.plugins && d.plugins[0] ? d.plugins[0].version : "");
        }
      });' "$mode" "$MARKET" "$PLUGIN_ID"
  fi
}

mkdir -p "$INSTALL_ROOT"
TMP=$(mktemp -d "$INSTALL_ROOT/.tmp-XXXXXX")

fetch() { curl -fsSL --proto '=https' --tlsv1.2 --retry 2 -o "$2" "$1"; }

# ---- Obtener ZIP y SHA256 ----
if [ -z "$ZIP" ]; then
  command -v curl >/dev/null 2>&1 || die "se requiere 'curl' para descargar el release"
  if [ -z "$VERSION" ]; then
    say "Resolviendo la ultima version publicada..."
    fetch "https://api.github.com/repos/$REPO/releases/latest" "$TMP/latest.json" || die "no se pudo consultar el ultimo release"
    TAG=$(sed -n 's/.*"tag_name"[[:space:]]*:[[:space:]]*"\(v[0-9][^"]*\)".*/\1/p' "$TMP/latest.json" | head -n 1)
    VERSION=${TAG#v}
    printf '%s' "$VERSION" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.]+)?$' || die "no se pudo determinar la ultima version"
  fi
  NAME="equipo-dev-claude-code-v$VERSION.zip"
  BASE="https://github.com/$REPO/releases/download/v$VERSION"
  say "Descargando $NAME..."
  fetch "$BASE/$NAME" "$TMP/$NAME" || die "no se pudo descargar $NAME"
  if [ -z "$EXPECTED_SHA" ]; then
    fetch "$BASE/$NAME.sha256" "$TMP/$NAME.sha256" || die "no se pudo descargar la suma SHA256"
    EXPECTED_SHA=$(cut -d' ' -f1 "$TMP/$NAME.sha256" | head -n 1)
  fi
  ZIP="$TMP/$NAME"
elif [ -z "$EXPECTED_SHA" ]; then
  [ -f "$ZIP.sha256" ] || die "falta --sha256 o el archivo $ZIP.sha256"
  EXPECTED_SHA=$(cut -d' ' -f1 "$ZIP.sha256" | head -n 1)
fi
printf '%s' "$EXPECTED_SHA" | grep -Eq '^[0-9a-fA-F]{64}$' || die "la suma SHA256 esperada no es valida"
ACTUAL_SHA=$(sha_of "$ZIP")
EXPECTED_LOWER=$(printf '%s' "$EXPECTED_SHA" | tr 'A-F' 'a-f')
[ "$ACTUAL_SHA" = "$EXPECTED_LOWER" ] || die "SHA256 no coincide; el archivo no se extrajo"
say "SHA256 verificado."

# ---- Inspeccion y extraccion segura ----
unzip -Z1 "$ZIP" > "$TMP/entries.txt" || die "ZIP ilegible"
[ -s "$TMP/entries.txt" ] || die "ZIP vacio"
while IFS= read -r entry; do
  case "$entry" in
    /*|..|../*|*/..|*/../*|*\\*|*:*) die "entrada de ZIP no permitida: $entry" ;;
    .claude-plugin/*|plugins/*) ;;
    *) die "entrada de ZIP inesperada: $entry" ;;
  esac
done < "$TMP/entries.txt"
if unzip -Z "$ZIP" | grep -q '^l'; then die "el ZIP contiene enlaces simbolicos"; fi
STAGE="$TMP/extracted"
mkdir -p "$STAGE"
unzip -q "$ZIP" -d "$STAGE" || die "fallo al extraer el ZIP"
[ -f "$STAGE/.claude-plugin/marketplace.json" ] || die "el ZIP no contiene .claude-plugin/marketplace.json"
CATALOG_VERSION=$(json_query catalog-version < "$STAGE/.claude-plugin/marketplace.json")
[ "$CATALOG_VERSION" = "$VERSION" ] || die "la version del catalogo ($CATALOG_VERSION) no coincide con $VERSION"

TARGET="$INSTALL_ROOT/$VERSION"
if [ -d "$TARGET" ]; then
  if cmp -s "$STAGE/plugins/equipo-dev/.equipo-dev-build.json" "$TARGET/plugins/equipo-dev/.equipo-dev-build.json" 2>/dev/null; then
    say "Marketplace $VERSION ya extraido; se reutiliza."
  else
    die "$TARGET existe con contenido distinto; revise o elimine ese directorio manualmente"
  fi
else
  mv "$STAGE" "$TARGET"
  say "Extraido en $TARGET"
fi

# ---- Registro en Claude Code ----
claude --version >/dev/null 2>&1 || die "claude --version fallo"
say "Validando marketplace..."
claude plugin validate "$TARGET" >/dev/null || die "claude plugin validate rechazo el marketplace"

CURRENT=$(claude plugin marketplace list --json | json_query market-path)
if [ -z "$CURRENT" ]; then
  say "Registrando marketplace '$MARKET'..."
  claude plugin marketplace add "$TARGET" --scope user >/dev/null || die "no se pudo registrar el marketplace"
elif [ "$CURRENT" = "$TARGET" ]; then
  say "Actualizando marketplace '$MARKET'..."
  claude plugin marketplace update "$MARKET" >/dev/null || die "no se pudo actualizar el marketplace"
else
  case "$CURRENT" in
    "$INSTALL_ROOT"/*)
      say "Moviendo el marketplace gestionado de $CURRENT a $TARGET..."
      claude plugin marketplace remove "$MARKET" >/dev/null || die "no se pudo retirar el marketplace anterior"
      if ! claude plugin marketplace add "$TARGET" --scope user >/dev/null; then
        if [ -d "$CURRENT" ] && claude plugin marketplace add "$CURRENT" --scope user >/dev/null; then
          die "no se pudo registrar el marketplace nuevo; se restauro el origen anterior ($CURRENT)"
        fi
        die "no se pudo registrar el marketplace nuevo ni restaurar el anterior ($CURRENT); ejecute: claude plugin marketplace add <directorio>"
      fi
      ;;
    *) die "el marketplace '$MARKET' ya existe con otro origen ($CURRENT). Retirelo con 'claude plugin marketplace remove $MARKET' si desea usar este instalador." ;;
  esac
fi

STATE=$(claude plugin list --json | json_query plugin-state)
COUNT=${STATE%% *}
if [ "$COUNT" = "0" ]; then
  say "Instalando $PLUGIN_ID..."
  claude plugin install "$PLUGIN_ID" --scope user >/dev/null || die "no se pudo instalar el plugin"
else
  say "Actualizando $PLUGIN_ID..."
  claude plugin update "$PLUGIN_ID" --scope user >/dev/null || die "no se pudo actualizar el plugin"
fi

# ---- Verificacion final ----
STATE=$(claude plugin list --json | json_query plugin-state)
set -- $STATE
[ "$1" = "1" ] && [ "$2" = "$VERSION" ] && [ "$3" = "true" ] || die "verificacion fallida (registros=$1 version=$2 habilitado=$3); revise /plugin en Claude Code"
say "Equipo Dev $VERSION instalado y habilitado (scope user)."
say "Abra una sesion nueva o ejecute /reload-plugins para cargarlo."
