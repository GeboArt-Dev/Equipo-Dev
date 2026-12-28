# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.11.0] - 2026-12-28

### Added
- **Centralized development work rules (SSoT)**: new `src/skills/dev-rules/references/reglas-trabajo-dev.md` unifying communication, team flows, branch conventions, authorship hygiene, test order, database boundaries, session coordination, issue properties and segmented changelogs.
- **Continuous execution mode (`--total`)**: added to `/dev`, `/feature`, `/devfix` and `dev-rules` so non-critical decisions resolve by role consensus while keeping Level 3 approvals blocking.
- **Visual design priority**: UX, frontend and review guides prioritize approved visual proposals in Google Stitch before implementation, keeping fallback tooling aligned with the project stack.
- **Tests**: `tests/dev-work-rules.test.mjs` verifies the single source of truth, role and skill pointers, and template alignment.

### Changed
- All seven role guides, core skills (`dev-rules`, `dev`, `devfix`, `feature`, `release-notes`), Codex registration (`scripts/codex.mjs`) and editor templates (Cursor, Copilot) now reference `reglas-trabajo-dev.md` without duplicating rules.
- Updated `tests/approval-control.test.mjs`, `tests/codex.test.mjs` and `tests/fix-skill.test.mjs` to match the centralized rules contract.
- Version is now 0.11.0.

**What this version means**: commercially, consistent delivery quality and clearer communication across every project; methodologically, one shared playbook governing workflow, visual approval, authorship hygiene and continuous execution; technically, centralized rule files verified by automated tests across all supported targets.

---

## [0.10.0] - 2026-12-07

### Added
- **Release Notes Writer**: new `release-notes` skill and `/release-notes` command that distinguish two audiences (`tecnica` and `usuario`) and write end-user notes with the fixed header `Versión X.Y.Z` and the categories `✅ Corregido`, `✨ Mejorado`, `🆕 Nuevo`, `⚡ Optimizado`. It resolves the destination project, audience, version and range, and persists each note in the project vault.
- **Deterministic validator**: `src/skills/release-notes/scripts/` ships a pure module (`nota-usuario.mjs`), a read-only vault configuration loader (`config-proyecto.mjs`) and a dependency-free CLI (`validar-nota.mjs`) with the `validar` and `escanear` subcommands, 14 editorial rules and exit codes 0 to 5. The `--ci` mode applies only the base rules and never reads the vault.
- **Per-project private term list**: stored only in the vault under `Proyectos/<Project>/Release Notes/` (`exportable: false`), isolated between projects and never copied to the repository.
- **Mandatory rule for every role**: new "Comunicación para usuario final" section in `dev-rules`, plus condensed rules in the Copilot and Cursor templates; the skill is registered in Codex (`equipo-dev-release-notes`, with its references and scripts) and reaches the other platforms through the existing build. Suggested prompt added to the manifest.
- **Tests**: `tests/release-notes.test.mjs` covers every rule with passing and failing cases, the CLI exit codes, configuration, `escanear`, distribution and the release workflow contract.

### Changed
- Release workflow: the `build` job now blocks the release when `notas-de-version/v<version>.md` is missing or invalid (validator in `--ci` mode); the CHANGELOG entry remains a gate only. The `publish` job composes the release text as the user note followed by the integrity block as a technical footer delimited by `<!-- pie-tecnico:inicio -->` and `<!-- pie-tecnico:fin -->`, with a link to the technical history.
- `dev-rules` export procedure now excludes notes marked `exportable: false`.
- Codex now installs seven skills (19 resources); host checklists report eight skills.
- Version is now 0.10.0.

**What this version means**: commercially, release communication that speaks the language of the end user; methodologically, one editorial rule and one validator shared by every role, project and platform, with a blocking gate in this repository; technically, a dependency-free Node.js 22 validator with deterministic output, vault-only private terms and a CI contract.

---

## [0.9.1] - 2026-12-04

### Added
- **Signed installer**: the release workflow Authenticode-signs `install-claude.ps1` on a Windows runner with a self-signed `CN=GeboArt.Dev` certificate (SHA256 digest, DigiCert timestamp) and verifies the signer thumbprint, the timestamp and that the script content is unchanged. The public certificate is published as `equipo-dev-codesign.cer`; its thumbprint and SHA256 appear in the release notes.
- **Build provenance attestations**: the ZIP, its `.sha256`, both installers and the `.cer` are attested with `actions/attest-build-provenance`. Verify with `gh attestation verify <file> -R GeboArt-Dev/Equipo-Dev`.
- **Documentation**: download verification section for users and certificate/secret setup for maintainers (README and README.es).
- **Tests**: static contract of the signing, secrets handling, attestation and documentation in `tests/release.test.mjs`.

### Changed
- Release workflow split into three jobs with minimal permissions: `build` (read-only, tests and artifacts), `sign` (Windows, holds the signing secrets) and `publish` (attestation, release and retention). The release fails, and nothing is published, when `CODESIGN_PFX_BASE64` or `CODESIGN_PFX_PASSWORD` are missing.
- Actions updated to Node 24 versions pinned by commit SHA: `actions/checkout` v7.0.1 and `actions/setup-node` v7.2.0.
- Version is now 0.9.1.

**What this version means**: commercially, a more trustworthy distribution for end users; methodologically, no change to the team workflow; technically, a signed and attested supply chain for the release scripts (self-signed: the real guarantee is the attestation).

---

## [0.9.0] - 2026-12-03

### Added
- **GitHub marketplace**: the repository is now a Claude Code marketplace. Install with `claude plugin marketplace add GeboArt-Dev/Equipo-Dev` followed by `claude plugin install equipo-dev@equipo-dev --scope user`. The catalog lives in `.claude-plugin/marketplace.json` and points to `plugins/equipo-dev/`, a compiled copy generated by `npm run build:marketplace`.
- **Release installers**: `scripts/release/install-claude.ps1` (Windows) and `install-claude.sh` (macOS/Linux). They download or receive the release ZIP, verify SHA256, extract to `~/.equipo-dev/marketplace/<version>`, run `claude plugin validate`, register the marketplace and install or update the plugin at `user` scope, then confirm the result with `claude plugin list --json`. They validate input strictly, reject unsafe ZIP entries and are idempotent.
- **Release artifacts**: `npm run release:artifacts` produces a deterministic `dist/release/equipo-dev-claude-code-v<version>.zip` (ready-to-use marketplace), its `.sha256` and both installers.
- **Release workflow**: `.github/workflows/release.yml` runs on every `v*` tag (Node 22), verifies tag and `package.json` versions, runs the test suite and the marketplace sync check, publishes the GitHub release with notes taken from this changelog, and prunes older releases keeping the previous one plus the new one.
- **Tests**: `tests/release.test.mjs` covers marketplace synchronization with `src/`, deterministic release artifacts, the static contract of the installers and the workflow, and runs the installers against a simulated `claude` CLI.

### Changed
- Version is now 0.9.0 (`package.json`, `src/manifest.json` and generated plugin manifests).
- Text normalization (LF) of generated plugin files so hashes are stable across operating systems.
- `host-plugins` messages now report seven skills and `/devfix`.

### Fixed
- Test suite back to green: Codex expectations updated to six skills and 13 traceable resources, `/fix` contract tests migrated to `/devfix` (safeguards asserted through `dev-rules`), the ZIP test reads the central directory in Node instead of relying on the platform `tar`, and the closing handoff line ("ADR listo para aprobación del dueño") is restored in `architect.md`.

**What this version means**: commercially, a one-command install and update path for end users; methodologically, no change to the team workflow; technically, a versioned and reproducible distribution pipeline.

---

## [0.8.0] - 2026-10-22

### Added
- **VS Code Agent Plugins host**: native package for VS Code Agent Plugins separate from the official Claude extension, with a mergeable `chat.pluginLocations` setting and no profile mutation.
- **Claude marketplace management**: `scripts/host-plugins.mjs` (diagnose, install, update) builds the local marketplace and uses Claude's official manager, with origin-conflict detection and post-install verification.
- **Reproducible ZIP packages** with SHA256 sidecars and hidden build inventory for each host.
- **Long-term memory (Obsidian)**: `/memoria-setup`, dual vault client, read-only export and Obsidian as the single source of truth for specs, ADRs, QA and fixes.
- **RESPIRA dual mode, `/dev` and `/devfix` skills**, symmetric role banners, adaptive delegation for IDE and single-thread hosts, canonical playbooks and the surgical execution directive.

### Changed
- `/fix` was replaced by `/devfix`; artifacts live in the vault (`Fixes/Fix - <slug>.md`).

---

## [0.7.0] - 2026-10-20

### Added
- **Surgical Problem Resolution Skill (`/fix`)**: Added `/fix <description or stacktrace>` canonical skill for rapid, cost-effective defect and regression remediation (ADR 006). Reduces token expenditure by 60%–75% and latency by ≥50% by bypassing product-owner, ux-designer, architect, and design approval pauses.
- **Mandatory Automated Regression Testing**: Requires developer to provide an automated test reproducing the issue (red to green) and a minimal code patch before QA validation.
- **Lightweight Defect Documentation**: Automated generation of `docs/fixes/<slug>.md` audit artifacts documenting root cause analysis (RCA ≤ 5 lines), modified files, and regression test verification.
- **Dynamic Team Status Filtering**: `/dev-report` dynamically hides non-participating business roles (Product Owner, UX Designer, Architect) and design pause indicators (`⏸`) when inspecting `FIX` workflows, displaying exclusively the active technical circuit (`Dev`, `QA`, `Reviewer`).
- **Claude Code Live Side Panel Fix Mode**: Extended TypeScript definitions with `FlowKind = 'feature' | 'fix'` and updated `hooks/register.tsx` to render a compact 3-role live side panel for fix workflows.
- **Package Archive Generation (`--package`)**: Added packaging capabilities producing ready-to-load `.zip` and `.plugin` bundles (`npm run package:claude`, `npm run package:all`) with root-level manifests for Claude Desktop GUI and extension loaders.
- **Automated Multi-IDE Synchronization (Git Hooks)**: Added `scripts/setup-hooks.mjs` and `npm run setup:hooks` to install `post-commit` and `post-merge` hooks, keeping Antigravity, Claude Code, and Codex automatically synchronized upon every commit and pull.
- **Expanded Test Coverage**: Added `tests/fix-skill.test.mjs` and hook configuration tests, expanding test suite coverage to 67 automated tests (`67/67 passed`).

---

## [0.6.0] - 2026-10-16

### Added
- **Autonomous & Supervised Execution Modes**: Added `--no-pause` and `--auto-approve` flags to `/feature` for continuous unattended execution without design approval halts, while strictly preserving security safeguards (`git commit`, `git push`, destructive operations) (ADR 005).
- **Multi-Platform Simultaneous Installation**: Added `--install-all` flag to `scripts/build.mjs` and `npm run install:all` to compile and install into Google Antigravity, Claude Code, and OpenAI Codex in a single execution.
- **OpenAI Codex Platform Adapter**: Full support for OpenAI Codex via `scripts/codex.mjs`, deterministic packaging, automated transactional installation into `~/.agents/skills`, rollback recovery, and tests (ADR 004).
- **Prompt Optimization & Token Frugality**: Comprehensive overhaul of all 7 agent prompts in `src/agents/`, cutting conversational filler by ~15-30%, requiring 1st-sentence diagnoses, and mandating epistemic certainty markers (`[Seguro]`, `[Probable]`, `[Especulando]`) for PO and Architect (ADR 002).
- **Integrated DevOps Role in Backend Dev**: Backend developer automatically generates production-ready multi-stage Dockerfiles and CI/CD YAML pipelines with concise operational instructions (≤ 3 sentences).
- **Integrated Documenter Role in QA Engineer**: QA engineer maintains project `README.md` and documents new hooks and functions in single short sentences upon task verification.
- **Mobile-First & WCAG 2.1 AA Compliance**: Strict mobile-first layout rules, design token linkage, and WCAG 2.1 AA accessibility checklists (contrast ≥ 4.5:1, touch targets ≥ 44x44px, keyboard navigation) integrated into `ux-designer` and `frontend-dev`.
- **Critical-Only Code Review Filter**: `code-reviewer` strictly reports blocking issues (security, contract violation, functional regression), eliminating subjective style debates.
- **Automated Test Suites**: Expanded test coverage to 58 automated tests (`58/58 passed`), adding `tests/agent-optimization.test.mjs`, `tests/codex.test.mjs`, and `tests/approval-control.test.mjs`.

### Changed
- **Canonical Skill Renaming**: Renamed `equipo-panel` to `dev-report` (`/dev-report`) across canonical definitions, platform adapters, tests, and documentation (ADR 003).
- **Documentation Overhaul**: Synchronized English and Spanish documentation with comprehensive guides for execution modes, multi-platform installation, and command references.

---

## [0.5.0] - 2026-10-14

### Added
- **Multi-AI Architecture**: Re-architected `equipo-dev` into a Source-Adapter-Target pattern (`src/`, `platforms/`, `dist/`) separating platform-agnostic roles and skills from host-specific adapters (ADR 001).
- **Zero-Dependency Native Compiler**: Built native Node.js 18+ compiler (`scripts/build.mjs`) supporting Antigravity, Claude Code, Cursor, and GitHub Copilot.
- **Security & Path Traversal Guards**: Strict destination containment via `assertWithin` and authorized install target checks (`isAuthorizedInstallTarget`).
- **Comprehensive Compiler Tests**: Added `tests/build.test.mjs` and `tests/qa-verification.test.mjs`.

---

## [0.4.1] - 2026-10-13

### Changed
- Migrated team status inspection and log reset to standard skills (`equipo-panel`, `equipo-reiniciar`) for cross-assistant accessibility.
- Added textual fallback reporting for environments without native graphical side panels.

---

## [0.4.0] - 2026-10-12

### Added
- Feature resumption capability: `/feature continuemos con <nombre>` automatically scans existing artifacts in `docs/specs/`, `docs/ux/`, `docs/adr/`, and `docs/qa/` to resume from the exact unfinished step without repeating completed work.

---

## [0.3.0] - 2026-10-10

### Added
- **UI/UX Designer Role**: Introduced `ux-designer` subagent integrated with `ui-ux-pro-max`, generating `docs/ux/<feature>.md` and `design-system/` guidelines.
- Expanded team to 7 specialized engineering roles.

---

## [0.2.0] - 2026-10-08

### Added
- Live team status panel for Claude Code and session logger (`bitacora.mjs`) tracking agent invocations and human-in-the-loop approvals.
- Introduced `/equipo-panel` and `/equipo-reiniciar` commands.

---

## [0.1.0] - 2026-10-05

### Added
- Initial release of `equipo-dev` software development team with agile waterfall lifecycle: Product Owner, Architect, Backend Developer, Frontend Developer, QA Engineer, and Code Reviewer.
- Mandatory two-stage human approval gates (Specification and Architecture).
