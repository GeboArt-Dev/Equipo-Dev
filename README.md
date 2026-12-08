# 🚀 equipo-dev

[![Version](https://img.shields.io/badge/version-0.10.0-blue.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org/)
[![Multi-AI Architecture](https://img.shields.io/badge/Multi--AI-Claude%20Code%20%7C%20Antigravity%20%7C%20Cursor%20%7C%20Copilot%20%7C%20Codex-orange.svg)](docs/adr/001-reestructuracion-multi-ai.md)
[![Tests Passing](https://img.shields.io/badge/tests-114%20passed-success.svg)](tests/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/GeboArt-Dev/Equipo-Dev/pulls)

**An autonomous, multi-role software development team of AI subagents for your coding workspace.**  
Transform feature ideas into production-ready, peer-reviewed code with human-in-the-loop approvals, structured artifacts, and zero technical drift.

---

### 🌐 Language / Idioma
**English** | [Español](README.es.md) | [Changelog](CHANGELOG.md)

---

## 📖 Table of Contents

- [Overview](#-overview)
- [The Team & Roles](#-the-team--roles)
- [How It Works (Workflow)](#-how-it-works-workflow)
- [Human-in-the-Loop Approvals](#-human-in-the-loop-approvals)
- [Execution Modes & Safeguards](#-execution-modes--safeguards)
- [Installation Guide by OS & Platform](#-installation-guide-by-os--platform)
  - [Google Antigravity](#1-google-antigravity)
  - [Claude Code](#2-claude-code)
  - [Cursor](#3-cursor)
  - [GitHub Copilot](#4-github-copilot)
  - [Codex](#5-codex)
- [Quick Start & Usage](#-quick-start--usage)
- [Project Configuration Requirements](#-project-configuration-requirements)
- [Multi-AI Architecture (`src/` + `platforms/`)](#-multi-ai-architecture-src--platforms)
- [Compiler CLI & Building](#-compiler-cli--building)
- [Automated Tests](#-automated-tests)
- [New Capabilities & Technical Reference](#-nuevas-capacidades-y-cambios-skill-fix-resolucion-problemas)
- [Changelog](CHANGELOG.md)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🌟 Overview

`equipo-dev` turns your AI coding assistant (Google Antigravity, Claude Code, Cursor, or GitHub Copilot) into a **disciplined software engineering department**. Instead of an unstructured prompt that writes code directly without design or testing, `equipo-dev` orchestrates specialized subagents through an agile software lifecycle:

1. **Requirements & User Stories** (Product Owner)
2. **UI/UX & Design System** (UI/UX Designer, when UI applies)
3. **Architecture Decision Records & API Contracts** (Software Architect)
4. **Implementation, DevOps & Unit Tests** (Backend & Frontend Developers)
5. **Quality Assurance, Minimal Suites & Continuous Documentation** (QA Engineer)
6. **Security & Critical Code Review** (Code Reviewer)

> [!IMPORTANT]
> **You remain the owner and final authority.** The team pauses at two critical stages for your explicit approval:
> 1. After the Product Owner produces the **Specification** (`docs/specs/`).
> 2. After the Architect produces the **Technical Design / ADR** (`docs/adr/`).

---

## 👥 The Team & Roles

| Avatar | Role | Name | Responsibilities | Key Outputs | Model Tier |
|:---:|---|---|---|---|:---:|
| 🎯 | **Product Owner** | `product-owner` | First-sentence problem diagnosis, epistemic calibration (`[Seguro]`, `[Probable]`, `[Especulando]`), user stories with Gherkin acceptance criteria, and MoSCoW prioritization. | `docs/specs/<feature>.md` | `pro` (Opus / Pro) |
| 🎨 | **UI/UX Designer** | `ux-designer` | Mobile-first screen flows (< 640px base), design system token binding, WCAG 2.1 AA accessibility checklists, and concise design rationale. | `docs/ux/<feature>.md`<br>`design-system/` | `pro` (Opus / Pro) |
| 🏗️ | **Software Architect** | `architect` | First-sentence technical diagnosis, epistemic calibration, data schemas, API contracts, security mitigations, and task assignments for backend/DevOps, frontend, and QA/documentation. | `docs/adr/<NNN>-<feature>.md` | `pro` (Opus / Pro) |
| ⚙️ | **Backend Developer** | `backend-dev` | Full executable backend code, database query optimization (no N+1), integrated DevOps (multi-stage Dockerfiles & CI/CD YAML), zero plain secrets, comments ≤ 1 line. | Source code + Unit tests + Docker/CI-CD | `balanced` (Sonnet / Inherit) |
| 💻 | **Frontend Developer** | `frontend-dev` | Mobile-first layout (< 640px base), WCAG 2.1 AA compliance (contrast ≥ 4.5:1, touch target ≥ 44px), 5 UI states coverage, and README design documentation. | UI code + Component tests | `balanced` (Sonnet / Inherit) |
| 🧪 | **QA Engineer** | `qa-engineer` | Minimal essential test suites (1 happy path + critical edge cases per Gherkin criterion), integrated Documenter (continuous README & technical reference updates), and binary verdict. | `docs/qa/<feature>.md` + README updates | `balanced` (Sonnet / Inherit) |
| 🛡️ | **Code Reviewer** | `code-reviewer` | Exclusive critical-only audit (blocking security vulnerabilities, ADR contract violations, regressions; zero stylistic noise), single-line findings, binary verdict. | Review Report (Blocking only) | `pro` (Opus / Pro) |

---

## 🔄 How It Works (Workflow)

```mermaid
flowchart TD
    Start(["💡 Feature Idea / Need"]) --> PO["🎯 Product Owner<br/>(docs/specs/)"]
    PO --> Pause1{{"⏸️ APPROVAL 1<br/>Owner approves Spec?"}}
    
    Pause1 -- "❌ No (Feedback)" --> PO
    Pause1 -- "✔️ Yes" --> HasUI{"Does it require<br/>User Interface?"}
    
    HasUI -- "Yes" --> UX["🎨 UI/UX Designer<br/>(docs/ux/ & design-system/)"]
    HasUI -- "No" --> Arch["🏗️ Architect<br/>(docs/adr/)"]
    UX --> Arch
    
    Arch --> Pause2{{"⏸️ APPROVAL 2<br/>Owner approves Architecture/ADR?"}}
    Pause2 -- "❌ No (Feedback)" --> Arch
    Pause2 -- "✔️ Yes" --> Dev["⚙️💻 Backend & Frontend Devs<br/>(Code + DevOps + Tests)"]
    
    Dev --> QA["🧪 QA Engineer & Documenter<br/>(docs/qa/ & README sync)"]
    QA -- "❌ REJECTED" --> Dev
    QA -- "✔️ APROBADO" --> Review["🛡️ Code Reviewer<br/>(Critical Security & Contract Audit)"]
    
    Review -- "❌ CHANGES REQUIRED" --> Dev
    Review -- "✔️ READY FOR MERGE" --> Done(["🚀 Ready for Merge / Commit"])

    style Pause1 fill:#f97316,stroke:#ea580c,stroke-width:2px,color:#fff
    style Pause2 fill:#f97316,stroke:#ea580c,stroke-width:2px,color:#fff
    style Done fill:#16a34a,stroke:#15803d,stroke-width:2px,color:#fff
    style Start fill:#2563eb,stroke:#1d4ed8,stroke-width:2px,color:#fff
```

---

## ⏸️ Human-in-the-Loop Approvals

The workflow enforces two structured design gates where the team halts and awaits your decision in supervised mode:

1. **Spec Approval (`⏸ spec`)**:
   - The Product Owner delivers `docs/specs/<feature>.md`.
   - You review scope, acceptance criteria, and priority before any technical or design decisions are made.
2. **Design Approval (`⏸ diseño`)**:
   - The Architect delivers `docs/adr/<NNN>-<feature>.md` (and `docs/ux/<feature>.md` if applicable).
   - You review the technical strategy, dependencies, database changes, and UI layout before a single line of production code is written.

---

## 🎛️ Execution Modes & Safeguards

`equipo-dev` provides two execution modes to balance governance and velocity:

### 1. Supervised / Interactive Mode (Default)
- **Invocation**: `/feature <description>` or `/feature continue with <name>`.
- **Behavior**: Pauses deterministically at Gate 1 (Spec approval) and Gate 2 (UX + ADR approval).
- **Ideal for**: Complex features, domain-critical logic, or when close human oversight is required.

### 2. Continuous / Autonomous Mode (`--no-pause` / `--auto-approve`)
- **Invocation**: `/feature --no-pause <description>` or `/feature --auto-approve <description>`.
- **Behavior**: Bypasses design gates (Spec and UX/ADR). Transitions smoothly from Product Owner directly to UX/Architect and then to Developers.
- **Ambiguity Rule**: If non-blocking technical questions arise, the team adopts simplest reasonable technical assumptions and documents them in the artifacts. If a blocking business ambiguity arises, it halts and requests human clarification.
- **Ideal for**: Rapid prototyping, unattended execution, or automated developer pipelines.

> [!CAUTION]
> ### 🛡️ Inviolable Security Safeguards (Both Modes)
> Continuous mode **never** bypasses critical security gates. The following actions **strictly pause and demand explicit human approval**:
> 1. **Git Commits & Pushes**: Never commit or push without explicit owner consent.
> 2. **Destructive Commands**: Dropping tables, deleting directories, or altering infrastructure.
> 3. **Persistent QA/Review Failures**: On 3 consecutive QA rejections or unresolved blocking reviewer findings, execution halts immediately and escalates to the owner.

---

## 💻 Installation Guide by OS & Platform

### Prerequisites
- **Node.js**: `v18.0.0` or higher (LTS recommended). Check with:
  ```bash
  node -v
  ```
- **Git**: Installed and available in your `PATH`. Check with:
  ```bash
  git --version
  ```
- **Python 3** *(Optional)*: Only required if using the `ux-designer` agent with `ui-ux-pro-max`.

---

### Clone the Repository

Clone `equipo-dev` to your local machine:

```bash
git clone https://github.com/GeboArt-Dev/Equipo-Dev.git
cd Equipo-Dev
```

---

### 1. Google Antigravity

Antigravity uses a native plugin structure with subagents, skill overrides, and a session logger (`bitacora.mjs`).

#### Option A: Automated Build & Install (Recommended)

Run the unified compiler with the `--install` flag:

```bash
node scripts/build.mjs --target antigravity --install
```

The installer automatically detects your operating system, compiles the target to `dist/antigravity/equipo-dev`, copies the plugin to the correct path, and safely preserves your historical state (`bitacora.jsonl`).

#### Option B: Manual Installation

If you prefer manual installation, build the artifacts and copy them:

```bash
node scripts/build.mjs --target antigravity
```

Then copy the folder `dist/antigravity/equipo-dev` to the appropriate path:

| Operating System | Target Installation Directory | PowerShell / Bash Command |
|---|---|---|
| **Windows** | `%USERPROFILE%\.gemini\config\plugins\equipo-dev` | `Copy-Item -Recurse -Force dist\antigravity\equipo-dev "$HOME\.gemini\config\plugins\"` |
| **macOS** | `~/.gemini/config/plugins/equipo-dev` | `mkdir -p ~/.gemini/config/plugins && cp -r dist/antigravity/equipo-dev ~/.gemini/config/plugins/` |
| **Linux** | `~/.gemini/config/plugins/equipo-dev` | `mkdir -p ~/.gemini/config/plugins && cp -r dist/antigravity/equipo-dev ~/.gemini/config/plugins/` |

#### Activating in Antigravity
1. Open your Antigravity IDE / VS Code.
2. Open the Command Palette (`Ctrl+Shift+P` on Windows/Linux, `Cmd+Shift+P` on macOS).
3. Run: **`Developer: Reload Window`**.
4. The `/feature`, `/devfix`, `/dev-report`, `/release-notes`, and `/equipo-reiniciar` skills, as well as the subagents, are now active.

---

### 2. Claude Code (including the official VS Code extension)

#### Recommended: install from the GitHub marketplace

```bash
claude plugin marketplace add GeboArt-Dev/Equipo-Dev
claude plugin install equipo-dev@equipo-dev --scope user
```

To update: `claude plugin marketplace update equipo-dev` and then `claude plugin update equipo-dev@equipo-dev --scope user`. If you previously installed from a local build (`equipo-dev@equipo-dev-local`), migrate with `claude plugin uninstall equipo-dev@equipo-dev-local`, `claude plugin marketplace remove equipo-dev-local`, and then run the commands above.

#### Alternative: direct download from the release

Download [`equipo-dev-claude-code-v0.10.0.zip`](https://github.com/GeboArt-Dev/Equipo-Dev/releases/download/v0.10.0/equipo-dev-claude-code-v0.10.0.zip) (with its `.sha256`) and an installer from the [latest release](https://github.com/GeboArt-Dev/Equipo-Dev/releases/latest). The installer verifies SHA256, extracts to `~/.equipo-dev/marketplace/<version>`, validates, registers the marketplace and installs the plugin at `user` scope:

```powershell
# Windows (PowerShell)
.\install-claude.ps1 -Version 0.10.0
# or with the downloaded file (expects <zip>.sha256 next to it)
.\install-claude.ps1 -Version 0.10.0 -ZipPath .\equipo-dev-claude-code-v0.10.0.zip
```

```bash
# macOS / Linux (requires unzip and jq or node)
sh install-claude.sh --version 0.10.0
sh install-claude.sh --version 0.10.0 --zip ./equipo-dev-claude-code-v0.10.0.zip
```

Omit the version to install the [latest release](https://github.com/GeboArt-Dev/Equipo-Dev/releases/latest). Only one origin named `equipo-dev` can exist: if you already added the GitHub marketplace, remove it first or keep using it.

#### Verify the download (integrity, signature and provenance)

Each release publishes `equipo-dev-claude-code-v<version>.zip`, its `.sha256`, `install-claude.ps1`, `install-claude.sh` and the public certificate `equipo-dev-codesign.cer`. All of them carry a GitHub build provenance attestation, and `install-claude.ps1` is also Authenticode-signed.

```bash
# Provenance (GitHub CLI): proves the file was built by this repository's release workflow
gh attestation verify install-claude.ps1 -R GeboArt-Dev/Equipo-Dev
gh attestation verify equipo-dev-claude-code-v0.10.0.zip -R GeboArt-Dev/Equipo-Dev
gh attestation verify install-claude.sh -R GeboArt-Dev/Equipo-Dev
```

```powershell
# Authenticode signature of the Windows installer
Get-AuthenticodeSignature .\install-claude.ps1 | Format-List Status, SignerCertificate
# Compare the signer thumbprint with the one in the release notes and in the published certificate
(New-Object System.Security.Cryptography.X509Certificates.X509Certificate2 (Resolve-Path .\equipo-dev-codesign.cer).Path).Thumbprint
(Get-AuthenticodeSignature .\install-claude.ps1).SignerCertificate.Thumbprint
```

The certificate is self-signed, so Windows reports the status as `UnknownError`/`NotTrusted` and may show "Unknown publisher": this is expected. What matters is that the signer thumbprint equals the one in the `.cer` and the release notes, and that the status is not `HashMismatch` or `NotSigned`. The real guarantee is the provenance attestation (`gh attestation verify`); the signature adds tamper detection for the script itself. Do not add the certificate to your trusted roots unless you accept that trade-off.

#### Maintainers: code-signing certificate and secrets

The release workflow refuses to publish when the signing secrets are missing. Create the certificate once, from PowerShell on a trusted machine:

```powershell
$cert = New-SelfSignedCertificate -Type CodeSigningCert -Subject 'CN=GeboArt.Dev' `
  -CertStoreLocation Cert:\CurrentUser\My -HashAlgorithm SHA256 -KeyAlgorithm RSA -KeyLength 3072 `
  -KeyExportPolicy Exportable -NotAfter (Get-Date).AddYears(3)
$password = Read-Host -AsSecureString 'PFX password'
Export-PfxCertificate -Cert $cert -FilePath .\codesign.pfx -Password $password | Out-Null
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path .\codesign.pfx).Path)) | Set-Content -NoNewline .\codesign.pfx.b64
```

Load both repository secrets with the GitHub CLI (it reads the value from stdin/prompt, never from the command line), then delete the local files and the certificate from the store:

```powershell
Get-Content -Raw .\codesign.pfx.b64 | gh secret set CODESIGN_PFX_BASE64 -R GeboArt-Dev/Equipo-Dev
gh secret set CODESIGN_PFX_PASSWORD -R GeboArt-Dev/Equipo-Dev   # prompts for the value
Remove-Item .\codesign.pfx, .\codesign.pfx.b64
Remove-Item "Cert:\CurrentUser\My\$($cert.Thumbprint)" -DeleteKey
```

Before deleting it from disk, store the `.pfx` and its password in a password manager (keep the backup offline), and do not leave a copy on disk. Renewing the certificate changes the thumbprint, which is published in each release's notes.

#### From a local clone (development)


Requires Node.js 18+, Claude CLI on PATH with plugin marketplace commands, and the official Claude extension. The CLI and extension can have different versions. Mods require a compatible client; the documentary report remains available independently of the side panel.

```bash
node scripts/host-plugins.mjs diagnose --host claude-code --json
node scripts/host-plugins.mjs install --host claude-code
node scripts/host-plugins.mjs update --host claude-code
```

Install/update builds versioned artifacts and uses Claude's official manager for `equipo-dev@equipo-dev-local`, scope `user`. The equivalent build command is `node scripts/build.mjs --target claude-code --install`. Keep this checkout and `dist/marketplace` at a stable absolute path; rebuild before updates. Never clean `dist/` between preparation and registration. For manual registration of an already built marketplace:

```bash
claude plugin marketplace add "<path-to-repo>/dist/marketplace" --scope user
claude plugin install equipo-dev@equipo-dev-local --scope user
```

If `equipo-dev@synced` or another active origin appears, installation stops with `origin-conflict`. Choose whether to keep/update that account-managed copy, or explicitly disable it in Claude's manager before installing the local origin. Mandatory organizational plugins require administrator action. Legacy manual copies are preserved; copying into `.claude/plugins` does not register an update. No credentials, policies or automatic-update preferences are changed.

In the official extension, open `/plugins`, verify origin/version, then `/reload-plugins` or start a new session. Verify eight skills (`feature`, `dev`, `devfix`, `dev-report`, `team-reset`, `dev-rules`, `memoria-setup`, `release-notes`), seven agents, run the documentary `dev-report` and confirm `devfix` is discoverable without requesting a fictitious repair. Validate the side panel separately. A CLI registration is not proof that an open conversation loaded it.

### 2b. VS Code Agent Plugins

This is a different host from the official Claude extension. It requires VS Code with Agent Plugins 1.0 and the experimental `chat.pluginLocations` setting. It receives eight skills and seven `.agent.md` agents; Claude's TSX panel/hooks/types are intentionally absent. Models and permissions come from the host.

```bash
node scripts/host-plugins.mjs diagnose --host vscode-agent --json
node scripts/host-plugins.mjs install --host vscode-agent --json
node scripts/host-plugins.mjs update --host vscode-agent --json
```

These commands prepare the package and return exit 2 (`manual-action-required`); they do not claim registration. Merge the emitted `chat.pluginLocations` object into VS Code Settings JSON, preserving all existing entries. Resolve any old Equipo Dev installation in its original Agent Customizations/Agent Plugins UI (or `/plugin` harness inventory) before enabling a second origin. Never edit `.vscode/agent-plugins/github.com/` directly. Rebuild the same local path for updates, reload the window/session, inspect version/origin and perform the same skill/agent checks above.

For either host, JSON separates source, disk artifacts, registrations and `loaded.status`. Exit 0 means the technical operation completed, 2 requires manual action, and 1 indicates failure; runtime verification can remain pending after exit 0. On failure, inspect `issues`, `completedSteps` and `nextSteps`, resolve the stated conflict and retry. Do not delete registries or marketplaces to roll back; preserve customized files when a hash conflict is reported.

`node scripts/build.mjs --target claude-code --package` produces host and marketplace ZIPs with SHA256 sidecars; `--target vscode-agent --package` produces its separate ZIP. Hidden metadata is included. Extract into a stable location before registration; `.plugin` is not a universal installer. The source GitHub checkout does not distribute ignored `dist/` artifacts, so no remote install URL is claimed.

Official references: [Claude plugin management](https://code.claude.com/docs/en/discover-plugins), [Claude mods](https://code.claude.com/docs/en/plugins/mods/reference), [VS Code plugin authoring](https://code.visualstudio.com/docs/agents/reference/agent-plugin-reference). Functional validation status and the exact owner checklist are in [QA](docs/qa/integracion-vscode-claude.md).

---

### 3. Cursor

Cursor relies on global or repository-level rules (`.cursorrules` or `.cursor/rules/`).

1. Compile the Cursor target:
   ```bash
   node scripts/build.mjs --target cursor
   ```
2. Generated files:
   - `dist/cursor/.cursorrules`: Ready to copy into your project root.
3. Apply to a project:
   ```bash
   # Windows (PowerShell)
   Copy-Item dist\cursor\.cursorrules "C:\path\to\your-project\.cursorrules"

   # macOS / Linux
   cp dist/cursor/.cursorrules /path/to/your-project/.cursorrules
   ```

---

### 4. GitHub Copilot

GitHub Copilot supports repository-level instructions via `.github/copilot-instructions.md`.

1. Compile the Copilot target:
   ```bash
   node scripts/build.mjs --target copilot
   node scripts/build.mjs --target codex
   ```
2. Apply to a project:
   ```bash
   # Copy to your target repository
   mkdir -p /path/to/your-project/.github
   cp dist/copilot/.github/copilot-instructions.md /path/to/your-project/.github/
   ```

---

### 5. Codex

Requires Node.js 18+, a local Codex client with user skills, and host-authorized subagent delegation. Windows and the client used in the 2026-10-15 session passed a user-guided functional smoke test; the exact client version was not captured ([QA evidence](docs/qa/instalacion-codex.md)). Other clients and operating systems are not certified.

```bash
# Generate without changing your profile
node scripts/build.mjs --target codex
# Install or update only Codex for the current user
node scripts/build.mjs --target codex --install
```

Output: `dist/codex/equipo-dev/`. Installation manages seven folders in `.agents/skills` under Node.js `os.homedir()` (normally `%USERPROFILE%\.agents\skills` on Windows), plus `.equipo-dev-install` metadata. It does not edit Codex configuration, credentials, project instructions or unprefixed skills. Use the installer instead of manual copying to preserve ownership tracking.

| Skill | Purpose |
|---|---|
| `equipo-dev-feature` | Delegates seven role resources and preserves spec/ADR approval gates. |
| `equipo-dev-devfix` | Executes direct technical bugfix circuit (Dev -> QA -> Reviewer) with regression test. |
| `equipo-dev-dev-rules` | Loads shared team rules. |
| `equipo-dev-dev-report` | Reports inspected artifacts, approvals and pending validation in text. |
| `equipo-dev-team-reset` | Explains that there is no persistent panel to reset; preserves documents. |

Check all seven names in the client's skill selector; restart if needed. Select `equipo-dev-feature` or `equipo-dev-devfix` explicitly (CLI/IDE may expose `$equipo-dev-feature` or `/skills`; syntax depends on the host). Installation success confirms files, not recognition. In a disposable project, request a small feature, check its spec approval pause, then select `equipo-dev-dev-report` and verify approval is pending. These functional checks are required before certifying a client.

The seven Markdown roles live in `equipo-dev-feature/references/agents`; they are not registered native agents. Models, tools and permissions come from the host. Without authorized delegation, feature execution pauses before the affected role; reporting remains available. UX needs external `ui-ux-pro-max` and Python 3, neither installed by this package; features without UI skip UX. Codex has no package hooks or live panel.

Repeat installation to update owned files and retire unchanged obsolete resources while preserving unrelated files. Close/restart the client during updates if it might observe intermediate resources. `--clean --target codex` only cleans generated output. `--target all --install` may install other targets too; use `--target codex` for Codex alone.

#### Conflicts and recovery

- `CODEX_CONFLICT`: preserve the reported customization outside managed paths, compare it with the source, then deliberately restore the previous managed version or move an unowned conflicting file before retrying; there is no implicit force overwrite.
- `CODEX_SOURCE_INVALID`, `CODEX_PATH_UNSAFE`, `CODEX_PERMISSION`: fix missing/altered sources, unsafe paths or permissions and rebuild; managed symlinks/junctions are rejected.
- `CODEX_INSTALL_BUSY`: check for an active installer; never remove an active lock. A stale lock without journal/transaction can be removed only after confirming no installer is running.
- `CODEX_INSTALL_INCOMPLETE`: preserve `journal.json` and `transaction/` backups in `.equipo-dev-install`, stop installers and inspect the reported conflict before recovery. Recovery checks hashes and refuses subsequent edits; preserve and resolve them first. A transaction without a readable journal needs manual inspection; do not delete backups blindly.

From the repository, recover the default user installation, then retry installation:

```bash
node --input-type=module -e "import { recoverCodex } from './scripts/codex.mjs'; recoverCodex();"
```

Recovery restores the previous installation or finishes cleanup of a committed one. No arbitrary destination CLI is exposed. Multi-file updates are not atomic across system crashes. Automated installation tests use temporary directories, never the personal profile.

---

## ⚡ Quick Start & Usage

For Codex, use the prefixed skills and host selector above; the slash commands and live log examples below apply to other adapters.

### 1. Start a New Feature (Supervised vs Continuous)
In your AI assistant's chat, type `/feature` followed by what you want to build:

```text
# Standard Supervised Mode (halts at Spec and UX/ADR approvals)
/feature user authentication with OAuth2 and refresh tokens

# Continuous Autonomous Mode (bypasses design gates)
/feature --no-pause user authentication with OAuth2 and refresh tokens
# or
/feature --auto-approve user authentication with OAuth2 and refresh tokens
```

In supervised mode, the orchestrator invokes the **Product Owner**, produces `docs/specs/user-authentication.md`, and pauses for your approval. In continuous mode, it validates scope, logs any non-blocking assumptions, and continues automatically into design and implementation.

### 2. Fast Bug Fixing and Regressions (`/devfix`)
When resolving runtime errors, broken test assertions, or regressions, use `/devfix` with a description or error trace:

```text
/fix Cannot read properties of undefined (reading 'status')
# or with an affected file path:
/fix src/auth/token.ts expired token validation throwing unhandled error
```

#### Comparison: `/feature` vs `/devfix`

| Aspect / Flow | `/feature` (Full Agile Cycle) | `/devfix` (Rapid Technical Remediation) |
|---|---|---|
| **Primary Scope** | New features, domain user stories | Surgical bug fixes, runtime crashes, regressions |
| **Participating Roles** | PO → UX → Architect → Devs → QA → Reviewer (7 roles) | Dev (Backend or Frontend) → QA → Reviewer (3 roles) |
| **Intermediate Pauses** | 2 mandatory design approvals (Spec and UX/ADR) | Zero intermediate pauses (continuous technical loop) |
| **Regression Test** | Recommended based on scope | **Mandatory** (must reproduce defect before patch) |
| **Persisted Artifact** | `docs/specs/`, `docs/ux/`, `docs/adr/`, `docs/qa/` | `docs/fixes/<slug>.md` (root cause, patch, tests) |
| **Token Consumption** | 40,000 to 80,000+ tokens | **60% to 75% savings** (~10,000 to 20,000 tokens) |
| **Cycle Latency** | Full architectural alignment cycle | **≥ 50% reduction** in time to verified resolution |
| **Critical Safeguards** | Zero unapproved commits/push; max 3 QA retries | **Identical**: zero unapproved commits/push; max 3 retries |

### 3. Resume an In-Progress Feature
If you closed your session or switched branches, resume seamlessly:

```text
# Resume in Supervised Mode (default)
/feature continue with user-authentication

# Resume in Continuous Mode
/feature continue with user-authentication --no-pause
```

The team inspects `docs/specs/`, `docs/ux/`, `docs/adr/`, and `docs/qa/`, analyzes git status, and proposes resuming from the exact unfinished step without repeating completed work.

### 4. Check Live Team Status (`/dev-report`)
At any time, inspect team progress, active execution mode, and pending approvals:

```text
/dev-report
```

Output format in Supervised Mode:
```text
Feature: user-authentication
Modo: Supervisado / Interactivo
⏸ Esperando aprobación de spec
✔ 1. Product Owner
○ 2. UI/UX Design (not applicable)
○ 3. Architect
○ 4. Backend
○ 5. Frontend
○ 6. QA
○ 7. Code Reviewer
Next step: Awaiting owner approval of docs/specs/user-authentication.md
```

Output format in FIX Mode:
```text
Fix: unhandled-token-expiry
Tipo: FIX
Modo: Remediación directa (Dev -> QA -> Reviewer)
✔ 1. Dev (Backend): terminado · 1m
✔ 2. QA: APROBADO (suite completa sin regresiones)
✔ 3. Code Reviewer: APROBADO (sin hallazgos de seguridad)
Siguiente paso: Cierre y autorización del dueño para commit/push
```

### 5. Reset Session Log (`/equipo-reiniciar`)
Clean the session history before starting a completely fresh feature:

```text
/equipo-reiniciar
```

### 6. Release Notes (`/release-notes`)
Writes release notes for the right audience: `tecnica` (developers, project changelog format) or `usuario` (non-technical end users). The user note uses `Versión X.Y.Z` and only the categories `✅ Corregido`, `✨ Mejorado`, `🆕 Nuevo` and `⚡ Optimizado` (in that order, empty ones omitted), translates each change into its benefit, and must pass a deterministic validator before delivery. The rule is also applied automatically whenever any role writes user-facing release notes, and it is available on all six platforms.

```text
/release-notes --audiencia usuario --proyecto "Proyecto X" 1.4.0
```

Validate a note from a script or CI (exit codes: 0 valid, 1 invalid, 2 usage, 3 note not found, 4 vault unavailable, 5 invalid config):

```bash
node src/skills/release-notes/scripts/validar-nota.mjs validar --archivo notas-de-version/v0.10.0.md --version 0.10.0 --audiencia usuario --ci
```

Per-project settings and the private term list live only in the vault (`Proyectos/<Project>/Release Notes/`), never in the repo. Releases of this repository are published from `notas-de-version/v<version>.md` and are blocked when the note is missing or invalid; the technical history stays in the changelog.

---

## 📁 Project Configuration Requirements

For `equipo-dev` to function optimally in any project, the project must include a guide file in its root:
- `AGENTS.md` (recommended standard), `CLAUDE.md`, or `GEMINI.md`.

This file must specify:
1. **Tech Stack & Versions**: (e.g. TypeScript 5, Node 20, PostgreSQL, React 19).
2. **Commands**:
   - Install: `npm install` / `pnpm install` / `cargo build`
   - Test: `npm test` / `pytest`
   - Run: `npm run dev`
   - Lint / Format: `npm run lint`
3. **Architectural Guidelines & Restrictions**.

The team automatically writes all documentation into your repository:
```text
your-project/
├── AGENTS.md                          # Mandatory project guidelines
├── design-system/                     # UI tokens & style guide (if UI)
└── docs/
    ├── specs/<feature>.md             # Product Owner specifications
    ├── ux/<feature>.md                # UI/UX screen flows & states
    ├── adr/<NNN>-<feature>.md         # Architecture Decision Records
    ├── fixes/<slug>.md                # Rapid bugfix remediation records
    └── qa/<feature>.md                # QA integration test reports
```

---

## 🏛️ Multi-AI Architecture (`src/` + `platforms/`)

`equipo-dev` is engineered using a **Source-Adapter-Target Pattern** that completely separates business logic from platform-specific APIs:

```text
Equipo-Dev/
├── src/                               # 🌟 SINGLE SOURCE OF TRUTH (Platform-Agnostic)
│   ├── manifest.json                  # Canonical metadata
│   ├── agents/                        # 7 team roles with canonical tools & model tiers
│   └── skills/                        # 5 skills with semantic tokens ({{CMD_TOOL}}, etc.)
│
├── platforms/                         # 🔌 MODULAR PLATFORM ADAPTERS
│   ├── antigravity/                   # Google Antigravity mappings, hooks & skill overrides
│   ├── claude-code/                   # Claude Code mappings, TypeScript hooks & types
│   ├── cursor/                        # Cursor templates & .cursorrules generator
│   └── copilot/                       # Copilot templates & instructions generator
│
├── scripts/
│   ├── build.mjs                      # ⚡ Zero-dependency native Node.js compiler
│   └── codex.mjs                      # Codex packaging and installation manager
│
├── tests/
│   ├── build.test.mjs                 # Compiler integrity & regression test suite
│   ├── qa-verification.test.mjs       # Acceptance verification suite
│   ├── agent-optimization.test.mjs    # Agent optimization & token frugality suite
│   ├── codex.test.mjs                 # Codex package, installer and recovery test suite
│   ├── approval-control.test.mjs      # Approval mode control & safety safeguards suite
│   └── fix-skill.test.mjs             # Rapid bugfix skill contracts and validation suite
│
└── dist/                              # 📦 COMPILED TARGET ARTIFACTS
    ├── antigravity/equipo-dev/
    ├── claude-code/equipo-dev/
    ├── cursor/
    └── copilot/
```

### Key Architectural Strengths:
- **Zero Drift**: Editing a prompt in `src/agents/` immediately propagates to Claude Code, Antigravity, Cursor, and Copilot.
- **Path Traversal Protection**: Compiler strictly enforces destination containment via `assertWithin` and validates install directories (`isAuthorizedInstallTarget`).
- **Atomic Operations**: State preservation (`preserve: ["state"]`) prevents overwriting session logs.
- **Zero External Dependencies**: Operates exclusively with native Node.js 18+ ESM modules (`node:fs`, `node:path`, `node:os`).

---

## 🛠️ Compiler CLI & Building

The compiler CLI supports selective builds, pre-cleaning, and local installation:

```bash
# Build all platforms into dist/
node scripts/build.mjs

# Build a single target
node scripts/build.mjs --target antigravity
node scripts/build.mjs --target claude-code
node scripts/build.mjs --target cursor
node scripts/build.mjs --target copilot
node scripts/build.mjs --target codex

# Clean dist/ before building
node scripts/build.mjs --clean

# Clean only a specific target
node scripts/build.mjs --clean --target antigravity

# Build and install locally (single platform)
node scripts/build.mjs --target antigravity --install
node scripts/build.mjs --target claude-code --install
node scripts/build.mjs --target codex --install

# 🚀 Build and process each host independently (VS Code may require manual action)
node scripts/build.mjs --install-all

# Or using npm:
npm run install:all

# Display CLI help
node scripts/build.mjs --help
```

---

## 🧪 Automated Tests

The repository includes a comprehensive automated test suite with **85 automated tests**:
- **`tests/approval-control.test.mjs`** (7 tests): Validates parsing of `--no-pause` and `--auto-approve`, supervised fallback, contract enforcement across platforms, safety safeguards, and multi-target compilation without tokens.
- **`tests/codex.test.mjs`** (13 tests): Validates deterministic generation, temporary installation, preservation, conflicts, junction rejection, rollback and recovery; it does not certify client execution.
- **`tests/build.test.mjs`** (14 tests): Validates manifest integrity, tool mapping, tier resolution, frontmatter serialization, path containment (`assertWithin`), and install target authorization.
- **`tests/qa-verification.test.mjs`** (15 tests): Validates Gherkin acceptance criteria (HU-1 through HU-5), edge cases, isolated installation, and zero regressions.
- **`tests/agent-optimization.test.mjs`** (8 tests): Validates prompt optimization rules, token frugality, epistemic calibration (`[Seguro]`, `[Probable]`, `[Especulando]`), DevOps integration in Backend, mobile-first and WCAG 2.1 AA in UX/Frontend, Documenter role in QA, and critical-only filtering in Code Reviewer.
- **`tests/fix-skill.test.mjs`** (9 tests/assertions): Validates invocation syntax, parameter enforcement, contract assertions in canonical files, compact reporting, multi-platform adapters, and safety safeguards for `/devfix`.

Run the entire test suite natively:

```bash
# Run compiler tests
node --test tests/build.test.mjs

# Run QA verification tests
node --test tests/qa-verification.test.mjs

# Run agent optimization tests
node --test tests/agent-optimization.test.mjs

# Run approval control tests
node --test tests/approval-control.test.mjs

# Run fix skill tests
node --test tests/fix-skill.test.mjs

# Run all test suites sequentially (recommended on Windows to prevent dist/ file locking)
node --test --test-concurrency=1 tests/build.test.mjs tests/qa-verification.test.mjs tests/agent-optimization.test.mjs tests/codex.test.mjs tests/approval-control.test.mjs tests/fix-skill.test.mjs tests/host-plugins.test.mjs tests/vscode-client.test.mjs
```

---

### 📦 Nuevas Capacidades y Cambios (skill-fix-resolucion-problemas)

Introduce la habilidad canónica `/devfix` para la remediación rápida y quirúrgica de defectos técnicos, excepciones en tiempo de ejecución y regresiones mediante un circuito directo Dev -> QA -> Code Reviewer. Reduce entre un 60% y un 75% el consumo de tokens y acorta la latencia a la mitad frente a `/feature`, exigiendo un test de regresión automatizado obligatorio y registrando un reporte sintético en `docs/fixes/<slug>.md`.

### 🔧 Referencia Técnica de Funciones y Hooks

| Identificador | Ubicación | Descripción (1 frase corta) |
|---|---|---|
| `validateFixInvocation` | `tests/fix-skill.test.mjs` | Valida sintaxis obligatoria de `/devfix` requiriendo descripción no vacía. |
| `parseKind` | `platforms/claude-code/hooks/register.tsx` | Identifica si la invocación corresponde a un flujo de tipo fix o feature. |
| `startsNewFlow` | `platforms/claude-code/hooks/register.tsx` | Permite el inicio autónomo de un flujo fix directamente desde desarrolladores técnicos. |
| `devfix` (Agnóstico) | `src/skills/devfix/SKILL.md` | Habilidad canónica que orquesta el circuito directo Dev -> QA -> Reviewer con test de regresión obligatorio. |
| `dev-report` (FIX) | `src/skills/dev-report/SKILL.md` | Reporta el estado suprimiendo roles de negocio y compuertas de diseño en modo FIX. |
| `SKILLS.devfix` | `scripts/codex.mjs` | Registra el paquete y recurso de distribución para la skill devfix en Codex. |

---

### 📦 Nuevas Capacidades y Cambios (control-aprobaciones-equipo)

Introduce los modificadores idempotentes `--no-pause` y `--auto-approve` para `/feature`, permitiendo alternar deterministamente entre el Modo Supervisado estándar y el Modo Continuo/Autónomo sin esperas intermedias de diseño. Mantiene intactas las compuertas críticas de seguridad (commits, push y comandos destructivos) y refleja el modo operativo en cabeceras y reportes.

### 🔧 Referencia Técnica de Funciones y Hooks

| Identificador | Ubicación | Descripción (1 frase corta) |
|---|---|---|
| `parseCommandMode` | `tests/approval-control.test.mjs` | Parsea comandos de `/feature` para extraer modificadores continuos y sanitizar la descripción de la feature. |
| `parseMode` | `platforms/claude-code/hooks/register.tsx` | Analiza argumentos de la invocación para resolver el modo (`supervised` o `continuous`) en Claude Code. |
| `summary` | `platforms/claude-code/hooks/register.tsx` | Renderiza el estado del panel suprimiendo indicadores `⏸` en modo continuo e informando el modo activo. |
| `feature` (Agnóstico) | `src/skills/feature/SKILL.md` | Habilidad canónica con soporte para omitir compuertas 1 y 2 bajo supuestos razonables en modo continuo. |
| `dev-rules` | `src/skills/dev-rules/SKILL.md` | Habilidad canónica que formaliza los Modos de Ejecución y la inviolabilidad de las salvaguardas de seguridad. |
| `dev-report` (Reporte) | `src/skills/dev-report/SKILL.md` | Habilidad canónica de reporte que documenta el modo activo y suprime pausas en modo continuo. |

---

### 📦 Nuevas Capacidades y Cambios (instalacion-codex)

Adds user-scoped Codex generation and installation with four prefixed skills, seven role resources, conflict detection and recovery. Recognition, Product Owner delegation, the approval pause, reporting and reset were verified in the Windows session client; other environments and the complete role workflow are not certified.

### 🔧 Referencia Técnica de Funciones y Hooks

| Identificador | Ubicación | Descripción |
|---|---|---|
| `buildCodex` | `scripts/codex.mjs` | Generates and validates the deterministic Codex package. |
| `installCodex` | `scripts/codex.mjs` | Synchronizes owned files with conflict checks and recovery. |
| `recoverCodex` | `scripts/codex.mjs` | Recovers an interrupted transaction after checking hashes. |
| `safePath` | `scripts/codex.mjs` | Rejects links and unsafe existing path ancestors. |
| `validateManifest` | `scripts/codex.mjs` | Validates identity, schema, owned paths and hashes. |

---

### 📦 Nuevas Capacidades y Cambios (optimizacion-agentes)
- **Diagnóstico Directo y Calibración Epistémica**: `product-owner` y `architect` inician respuestas con diagnóstico en su primera frase y clasifican afirmaciones con `[Seguro]`, `[Probable]` y `[Especulando]`.
- **Backend Integral con DevOps Incorporado**: `backend-dev` absorbe la entrega de Dockerfiles multi-stage y pipelines CI/CD YAML completos con instrucciones operativas de ≤ 3 oraciones.
- **Diseño Mobile-First y WCAG 2.1 AA**: `ux-designer` y `frontend-dev` estandarizan maquetación inicial para pantallas móviles (< 640px) y cumplimiento estricto de accesibilidad (contraste ≥ 4.5:1, táctil ≥ 44px).
- **Aseguramiento Esencial y Documentador Continuo**: `qa-engineer` limita tests a casos de alto impacto y sincroniza el README y referencias técnicas tras cada entrega.
- **Filtro Exclusivamente Crítico en Auditoría**: `code-reviewer` elimina observaciones cosméticas y reporta exclusivamente hallazgos bloqueantes en formato directo de 1 línea.

### 🔧 Referencia Técnica de Funciones y Hooks
| Identificador | Ubicación | Descripción (1 frase corta) |
|---|---|---|
| `readAgent` | `tests/agent-optimization.test.mjs` | Función de utilidad para leer y desestructurar frontmatter y cuerpo de agentes en tests. |
| `tests/agent-optimization.test.mjs` | `tests/agent-optimization.test.mjs` | Suite automatizada que comprueba directivas de concisión, calibración, DevOps, WCAG y filtros críticos en los 7 agentes. |

---

### 📦 Nuevas Capacidades y Cambios (renombrar-equipo-panel-a-dev-report)
- **Estandarización Internacional del Comando de Estado**: Se renombra la habilidad canónica y adaptadores de `equipo-panel` a `dev-report` (`/dev-report` y `/equipo-dev:dev-report`) bajo sustitución estricta inmediata en todas las plataformas soportadas (Antigravity, Claude Code, Cursor y Copilot).
- **Cero Referencias Obsoletas y Consistencia Multiplataforma**: Se actualizan el manifiesto agnóstico, hooks y UI de Claude Code, overrides de Antigravity y documentación completa eliminando alias obsoletos.

### 🔧 Referencia Técnica de Funciones y Hooks
| Identificador | Ubicación | Descripción (1 frase corta) |
|---|---|---|
| `PANE` | `platforms/claude-code/hooks/register.tsx` | Identificador interno fijado a `'dev-report'` para el renderizado del panel lateral en Claude Code. |
| `PANEL_CMDS` | `platforms/claude-code/hooks/register.tsx` | Lista de comandos interceptados (`['equipo-dev:dev-report', 'dev-report']`) para abrir el panel de estado. |
| `dev-report` (Agnóstico) | `src/skills/dev-report/SKILL.md` | Habilidad canónica agnóstica para inspeccionar y deducir el estado de subagentes en modo texto. |
| `dev-report` (Antigravity) | `platforms/antigravity/skills/dev-report/SKILL.md` | Override para Antigravity que combina la inspección de artefactos en `docs/` con la bitácora del plugin. |

---

## 🤝 Contributing

Contributions are warmly welcome! Because of the multi-AI architecture:
1. **Never edit files inside `dist/` directly.** They are automatically generated.
2. Edit prompts, roles, or skills in **`src/`**.
3. Edit platform-specific mappings, hooks, or templates in **`platforms/<platform>/`**.
4. Run `node scripts/build.mjs` and execute tests with `node --test tests/build.test.mjs` before submitting a PR.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

<p align="center">
  Crafted with care by <strong><a href="https://github.com/GeboArt-Dev">GeboArt.Dev</a></strong><br>
  Empowering developers with autonomous, structured AI teams.
</p>

### 📦 Nuevas Capacidades y Cambios (integracion-vscode-claude)

Version 0.8.0 separates Claude marketplace management from VS Code Agent Plugins, with preserved local edits, reproducible ZIPs and explicit runtime-verification status. Automated checks do not certify recognition in an interactive client.

### 🔧 Referencia Técnica de Funciones y Hooks

| Identificador | Ubicación | Descripción |
| --- | --- | --- |
| `parseFrontmatter` | `scripts/frontmatter.mjs` | Parses shared Markdown metadata. |
| `checkedPath` | `scripts/plugin-artifacts.mjs` | Rejects unsafe output paths and managed caches. |
| `treeFiles` | `scripts/plugin-artifacts.mjs` | Enumerates validated files deterministically. |
| `sha256` | `scripts/plugin-artifacts.mjs` | Hashes artifact bytes for integrity checks. |
| `verifyGenerated` | `scripts/plugin-artifacts.mjs` | Detects customized or untracked output files. |
| `publishTrees` | `scripts/plugin-artifacts.mjs` | Publishes staged trees with backup recovery. |
| `buildHost` | `scripts/plugin-artifacts.mjs` | Generates host packages and the Claude marketplace. |
| `packageHost` | `scripts/plugin-artifacts.mjs` | Produces deterministic ZIP and checksum files. |
| `execute` | `scripts/host-plugins.mjs` | Runs bounded CLI commands without a shell. |
| `manageHost` | `scripts/host-plugins.mjs` | Diagnoses and manages each host with conflict checks. |
| `printReport` | `scripts/host-plugins.mjs` | Emits structured or readable operation evidence. |

## 🧠 Memory (Obsidian): Project Source of Truth

Long-term memory in Obsidian is the **cross-project source of truth** for all engineering documentation (specs, UX, ADR, QA, fixes, decisions, and learnings). **All documentation lives in the vault (`$OBSIDIAN_VAULT_PATH`), never in `docs/` inside the repo**.

```text
/memoria-setup          # installs or verifies vault and MCP (idempotent)
/memoria-setup check    # health check status report
```

### Vault Structure
```text
<vault>/
└── Proyectos/
    └── <proyecto>/
        ├── <proyecto>.md              # Project index note
        ├── Specs/Spec - <feature>.md  # Functional specifications (Product Owner)
        ├── UX/UX - <feature>.md       # Screen flows and states (UX Designer)
        ├── ADR/ADR <NNN> - <feature>.md # Architecture decisions & contracts (Architect)
        ├── QA/QA - <feature>.md       # Acceptance test reports (QA Engineer)
        └── Fixes/Fix - <slug>.md      # Lightweight remediation reports
```

### Memory Rules (Cross-Platform)
- **`<proyecto>`**: the value of `Proyecto en memoria:` in the project's guide file (`CLAUDE.md`, `AGENTS.md`, `.cursorrules`, etc.); if absent, the project folder name (creating `Proyectos/<proyecto>/` + index note, linking from `Proyectos`, and adding the line to the guide file while notifying the owner).
- **Always consult**: before starting any task, the orchestrator and every subagent consult project memory and the shared `Decisiones/` and `Aprendizajes/` folders.
- **Always save**: every new note carries frontmatter `tags: [<proyecto>, <tipo>]`, a unique name with a type prefix (`Spec - `, `UX - `, `ADR <NNN> - `, `QA - `, `Fix - `) and a `[[<proyecto>]]` link, while also being appended to the project index note. Upon completion, run `graph_refresh`.
- **If Obsidian does not respond**: the owner is alerted, and **no documentation is written until resolved**.
- **Export to repo only upon owner request**: copy project notes into `docs/` in the repo as a **read-only** copy (indicating date and origin). This copy is not edited directly; changes are made in the vault and re-exported.

### Definition of Done (DoD)
- Acceptance criteria covered by tests and all passing.
- QA APPROVED and Code Reviewer with 0 blocking findings.
- UI matching UX design and design system.
- Project `README.md` updated with the change and version number (SemVer: `/devfix` → patch, `/feature` → minor, breaking change → major), synchronized in `package.json`.

## 🔄 Syncing with your tools

The git hook (`npm run setup:hooks`) no longer replaces files while your tools are open: before syncing it checks whether **Claude Code, Antigravity, Codex or VS Code** are running. If they are, it warns and skips the sync without breaking the commit. Close them and run:

```text
npm run sync              # syncs if everything is closed (exit code 2 otherwise)
npm run sync -- --wait    # waits up to 5 min for you to close them
npm run sync -- --force   # skips the check (at your own risk)
```
