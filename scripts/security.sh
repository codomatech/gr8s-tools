#!/usr/bin/env bash
# Security checks for the published gr8s tools:
#   - dependency audit (SCA)
#   - ESLint security rules (SAST) over the source, failing on any warning
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== dependency audit =="
pnpm audit --audit-level=high

echo "== SAST (eslint-plugin-security) =="
pnpm exec eslint --config eslint.security.config.mjs --max-warnings=0 \
    src/main.js src/cli.js src/tar.js src/pow.js src/gr8s-transform.js src/s3s-crawl-assistant.js

echo "security checks passed"
