#!/usr/bin/env bash
# ============================================================================
# Builds this package and produces a versioned .tgz - the exact file `npm publish` uploads - named from the version
# in package.json: automation-referenced-automation-utils-<version>.tgz
#
# Two ways to use it:
#   1. Publish it to the registry:  ./scripts/publish-package.sh
#      Other repos then get it BY VERSION from their package.json (README: Publishing a package).
#   2. Keep it local: put the .tgz where the consuming repo can see it and install it there with
#      `npm install --no-save <file>.tgz` (README: Using a package without a registry) - or run
#      ./scripts/setup.sh --local in the consumer, which builds and installs every @automation dependency this way.
#
# Usage: ./scripts/create-package.sh [--local] [output-dir]
#   --local     (accepted for symmetry with the other repos; this package has no @automation dependencies)
#   output-dir  default ../shared-packages (sibling to this repo)
# ============================================================================
set -euo pipefail
cd "$(dirname "$0")/.."

LOCAL=0
if [ "${1:-}" = "--local" ]; then
  LOCAL=1
  shift
fi
OUT_DIR="${1:-../shared-packages}"

# Every npm command below fetches packages from this registry.
if [ -n "${NPM_REGISTRY_URL:-}" ]; then
  npm config set registry "$NPM_REGISTRY_URL"
fi

mkdir -p "$OUT_DIR"

npm ci
npm run clean
npm run build

# `npm pack` runs the "prepack" script (build) again and writes <name>-<version>.tgz into the current directory.
# Lifecycle scripts (prepack, and sas's prebuild) print to standard output too: the tarball name is the LAST line.
TARBALL="$(npm pack --silent | tail -n 1)"
mv "$TARBALL" "$OUT_DIR/"
# Lets setup --local see later whether this file still matches the source.
node scripts/package-source.js write . "$OUT_DIR/$TARBALL"

echo ""
echo "Package written to: $(cd "$OUT_DIR" && pwd)/$TARBALL"
echo "Publish it:             ./scripts/publish-package.sh"
echo "Or install it locally:  npm install --no-save $(cd "$OUT_DIR" && pwd)/$TARBALL"
