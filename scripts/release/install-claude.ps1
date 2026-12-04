<#
.SYNOPSIS
Instalador de Equipo Dev para Claude Code desde el ZIP de un release (Windows PowerShell 5.1+ y PowerShell 7).
.PARAMETER Version
Version del release (X.Y.Z). Si se omite y no hay -ZipPath, se instala la ultima publicada.
.PARAMETER ZipPath
ZIP local ya descargado (requiere -Version). Su SHA256 se toma de -Sha256 o de <ZipPath>.sha256.
.PARAMETER Sha256
Suma SHA256 esperada (64 hexadecimales).
.PARAMETER InstallRoot
Directorio de marketplaces. Por defecto ~/.equipo-dev/marketplace.
#>
[CmdletBinding()]
param(
  [string]$Version = '',
  [string]$ZipPath = '',
  [string]$Sha256 = '',
  [string]$InstallRoot = ''
)
Set-StrictMode -Version 2.0
$ErrorActionPreference = 'Stop'

$Repo = 'GeboArt-Dev/Equipo-Dev'
$Market = 'equipo-dev'
$PluginId = 'equipo-dev@equipo-dev'
$VersionPattern = '^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$'
$script:Tmp = $null

function Say([string]$Message) { Write-Host "[equipo-dev] $Message" }
function Fail([string]$Message) { throw "[equipo-dev] ERROR: $Message" }

function Invoke-Claude {
  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$CliArgs)
  $output = & claude @CliArgs
  if ($LASTEXITCODE -ne 0) { Fail "claude $($CliArgs[0..([Math]::Min(2, $CliArgs.Count - 1))] -join ' ') fallo (codigo $LASTEXITCODE)" }
  return ($output | Out-String)
}

function ConvertFrom-JsonList([string]$Text) {
  if ([string]::IsNullOrWhiteSpace($Text)) { return @() }
  $value = $Text | ConvertFrom-Json
  if ($null -eq $value) { return @() }
  return @($value)
}

try {
  # ---- Validacion estricta de entrada ----
  if ($Version -ne '' -and $Version -notmatch $VersionPattern) { Fail 'Version invalida: use X.Y.Z' }
  if ($Sha256 -ne '' -and $Sha256 -notmatch '^[0-9a-fA-F]{64}$') { Fail '-Sha256 debe tener 64 caracteres hexadecimales' }
  if ($ZipPath -ne '') {
    if ($Version -eq '') { Fail '-ZipPath requiere -Version' }
    if (-not (Test-Path -LiteralPath $ZipPath -PathType Leaf)) { Fail 'No existe el ZIP indicado' }
    $ZipPath = (Resolve-Path -LiteralPath $ZipPath).ProviderPath
  }
  $homeDir = [Environment]::GetFolderPath('UserProfile')
  if ([string]::IsNullOrWhiteSpace($homeDir)) { Fail 'No se pudo resolver el directorio de usuario' }
  if ($InstallRoot -eq '') { $InstallRoot = Join-Path $homeDir '.equipo-dev\marketplace' }
  if (-not [System.IO.Path]::IsPathRooted($InstallRoot)) { Fail '-InstallRoot debe ser una ruta absoluta' }
  if ($InstallRoot -match '(^|[\\/])\.\.([\\/]|$)') { Fail '-InstallRoot no admite segmentos ..' }
  $InstallRoot = [System.IO.Path]::GetFullPath($InstallRoot).TrimEnd('\', '/')

  # ---- Dependencias ----
  if (-not (Get-Command claude -ErrorAction SilentlyContinue)) { Fail "No se encontro 'claude' en PATH; instale Claude Code primero" }
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  New-Item -ItemType Directory -Force -Path $InstallRoot | Out-Null
  $script:Tmp = Join-Path $InstallRoot ('.tmp-' + [Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $script:Tmp | Out-Null

  # ---- Obtener ZIP y SHA256 ----
  if ($ZipPath -eq '') {
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    if ($Version -eq '') {
      Say 'Resolviendo la ultima version publicada...'
      $latest = Invoke-RestMethod -UseBasicParsing -Uri "https://api.github.com/repos/$Repo/releases/latest"
      $Version = ([string]$latest.tag_name).TrimStart('v')
      if ($Version -notmatch $VersionPattern) { Fail 'No se pudo determinar la ultima version' }
    }
    $name = "equipo-dev-claude-code-v$Version.zip"
    $base = "https://github.com/$Repo/releases/download/v$Version"
    Say "Descargando $name..."
    $ZipPath = Join-Path $script:Tmp $name
    Invoke-WebRequest -UseBasicParsing -Uri "$base/$name" -OutFile $ZipPath
    if ($Sha256 -eq '') {
      $sumFile = Join-Path $script:Tmp "$name.sha256"
      Invoke-WebRequest -UseBasicParsing -Uri "$base/$name.sha256" -OutFile $sumFile
      $Sha256 = ((Get-Content -LiteralPath $sumFile -TotalCount 1) -split '\s+')[0]
    }
  } elseif ($Sha256 -eq '') {
    $sumFile = "$ZipPath.sha256"
    if (-not (Test-Path -LiteralPath $sumFile -PathType Leaf)) { Fail "Falta -Sha256 o el archivo $sumFile" }
    $Sha256 = ((Get-Content -LiteralPath $sumFile -TotalCount 1) -split '\s+')[0]
  }
  if ($Sha256 -notmatch '^[0-9a-fA-F]{64}$') { Fail 'La suma SHA256 esperada no es valida' }
  $actual = (Get-FileHash -LiteralPath $ZipPath -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actual -ne $Sha256.ToLowerInvariant()) { Fail 'SHA256 no coincide; el archivo no se extrajo' }
  Say 'SHA256 verificado.'

  # ---- Inspeccion y extraccion segura (sin letras de unidad, ni .., ni rutas absolutas) ----
  $stage = Join-Path $script:Tmp 'extracted'
  New-Item -ItemType Directory -Path $stage | Out-Null
  $archive = [System.IO.Compression.ZipFile]::OpenRead($ZipPath)
  try {
    if ($archive.Entries.Count -eq 0) { Fail 'ZIP vacio' }
    foreach ($entry in $archive.Entries) {
      $entryName = $entry.FullName
      if ($entryName -match '^[\\/]|\\|:|(^|/)\.\.(/|$)') { Fail "Entrada de ZIP no permitida: $entryName" }
      if ($entryName -notmatch '^(\.claude-plugin|plugins)/') { Fail "Entrada de ZIP inesperada: $entryName" }
      if ((($entry.ExternalAttributes -shr 16) -band 0xF000) -eq 0xA000) { Fail "El ZIP contiene enlaces simbolicos: $entryName" }
      $destination = [System.IO.Path]::GetFullPath((Join-Path $stage $entryName))
      if (-not $destination.StartsWith($stage + [System.IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { Fail "Entrada fuera del destino: $entryName" }
      if ($entryName.EndsWith('/')) { New-Item -ItemType Directory -Force -Path $destination | Out-Null; continue }
      New-Item -ItemType Directory -Force -Path (Split-Path -Parent $destination) | Out-Null
      [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $destination, $true)
    }
  } finally { $archive.Dispose() }

  $catalogFile = Join-Path $stage '.claude-plugin\marketplace.json'
  if (-not (Test-Path -LiteralPath $catalogFile -PathType Leaf)) { Fail 'El ZIP no contiene .claude-plugin/marketplace.json' }
  $catalog = Get-Content -LiteralPath $catalogFile -Raw -Encoding UTF8 | ConvertFrom-Json
  if ($catalog.name -ne $Market -or $catalog.plugins[0].version -ne $Version) { Fail "El catalogo no corresponde a $Market $Version" }

  $target = Join-Path $InstallRoot $Version
  if (Test-Path -LiteralPath $target) {
    $new = Join-Path $stage 'plugins\equipo-dev\.equipo-dev-build.json'
    $old = Join-Path $target 'plugins\equipo-dev\.equipo-dev-build.json'
    if ((Test-Path -LiteralPath $old) -and ((Get-FileHash -LiteralPath $new).Hash -eq (Get-FileHash -LiteralPath $old).Hash)) {
      Say "Marketplace $Version ya extraido; se reutiliza."
    } else { Fail "$target existe con contenido distinto; revise o elimine ese directorio manualmente" }
  } else {
    Move-Item -LiteralPath $stage -Destination $target
    Say "Extraido en $target"
  }

  # ---- Registro en Claude Code ----
  Invoke-Claude '--version' | Out-Null
  Say 'Validando marketplace...'
  Invoke-Claude 'plugin' 'validate' $target | Out-Null

  $markets = ConvertFrom-JsonList (Invoke-Claude 'plugin' 'marketplace' 'list' '--json')
  $current = $null
  foreach ($item in $markets) {
    if ($item.name -eq $Market) {
      foreach ($property in 'path', 'installLocation') { if (-not $current -and $item.PSObject.Properties[$property]) { $current = [string]$item.$property } }
      if (-not $current -and $item.PSObject.Properties['source']) {
        if ($item.source -is [string]) { $current = $item.source } elseif ($item.source.PSObject.Properties['path']) { $current = [string]$item.source.path }
      }
      if (-not $current) { $current = '(desconocido)' }
    }
  }
  if (-not $current) {
    Say "Registrando marketplace '$Market'..."
    Invoke-Claude 'plugin' 'marketplace' 'add' $target '--scope' 'user' | Out-Null
  } elseif ($current.TrimEnd('\', '/') -ieq $target.TrimEnd('\', '/')) {
    Say "Actualizando marketplace '$Market'..."
    Invoke-Claude 'plugin' 'marketplace' 'update' $Market | Out-Null
  } elseif ($current.StartsWith($InstallRoot + '\', [StringComparison]::OrdinalIgnoreCase)) {
    Say "Moviendo el marketplace gestionado de $current a $target..."
    Invoke-Claude 'plugin' 'marketplace' 'remove' $Market | Out-Null
    try {
      Invoke-Claude 'plugin' 'marketplace' 'add' $target '--scope' 'user' | Out-Null
    } catch {
      $restored = $false
      if (Test-Path -LiteralPath $current -PathType Container) {
        try { Invoke-Claude 'plugin' 'marketplace' 'add' $current '--scope' 'user' | Out-Null; $restored = $true } catch { $restored = $false }
      }
      if ($restored) { Fail "No se pudo registrar el marketplace nuevo; se restauro el origen anterior ($current)" }
      Fail "No se pudo registrar el marketplace nuevo ni restaurar el anterior ($current); ejecute: claude plugin marketplace add <directorio>"
    }
  } else {
    Fail "El marketplace '$Market' ya existe con otro origen ($current). Retirelo con 'claude plugin marketplace remove $Market' si desea usar este instalador."
  }

  $plugins = @(ConvertFrom-JsonList (Invoke-Claude 'plugin' 'list' '--json') | Where-Object { $_.id -eq $PluginId -and $_.scope -eq 'user' })
  if ($plugins.Count -eq 0) {
    Say "Instalando $PluginId..."
    Invoke-Claude 'plugin' 'install' $PluginId '--scope' 'user' | Out-Null
  } else {
    Say "Actualizando $PluginId..."
    Invoke-Claude 'plugin' 'update' $PluginId '--scope' 'user' | Out-Null
  }

  # ---- Verificacion final ----
  $plugins = @(ConvertFrom-JsonList (Invoke-Claude 'plugin' 'list' '--json') | Where-Object { $_.id -eq $PluginId -and $_.scope -eq 'user' })
  if ($plugins.Count -ne 1 -or $plugins[0].version -ne $Version -or $plugins[0].enabled -ne $true) {
    Fail 'Verificacion fallida: el inventario no confirma version, alcance y habilitacion; revise /plugin en Claude Code'
  }
  Say "Equipo Dev $Version instalado y habilitado (scope user)."
  Say 'Abra una sesion nueva o ejecute /reload-plugins para cargarlo.'
} catch {
  Write-Host $_.Exception.Message -ForegroundColor Red
  $script:Failed = $true
} finally {
  if ($script:Tmp -and (Test-Path -LiteralPath $script:Tmp)) { Remove-Item -LiteralPath $script:Tmp -Recurse -Force -ErrorAction SilentlyContinue }
}
if ((Get-Variable -Name Failed -Scope Script -ErrorAction SilentlyContinue) -and $script:Failed) { exit 1 }
