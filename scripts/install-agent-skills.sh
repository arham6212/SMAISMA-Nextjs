#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

# Project-scoped installation for Codex; run from a normal terminal.
npx -y ui-ux-pro-max-cli init --ai codex
npx -y impeccable install --providers=codex --scope=project
npx -y skills add JuliusBrussee/caveman -a codex --skill caveman -y

printf '\nReload Codex to discover the skills. Review and approve the Impeccable hook with /hooks if prompted.\n'
