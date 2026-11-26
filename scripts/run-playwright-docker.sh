#!/usr/bin/env bash
set -euo pipefail

# Runs Playwright in a container matching the locked @playwright/test version.
# .env files are hidden from the tests, and the container joins only the e2e network.
PLAYWRIGHT_VERSION=$(node -p "require('./package-lock.json').packages['node_modules/@playwright/test'].version")
IMAGE="mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble"

CONTAINER_NAME="foundry-playwright-e2e-runner-${npm_package_name:-foundry-playwright}"

env_mounts=()
shopt -s nullglob
for f in .env .env.*; do
  env_mounts+=(-v "/dev/null:/work/$f:ro")
done
shopt -u nullglob

docker run --rm --name "$CONTAINER_NAME" --network "$FOUNDRY_E2E_NETWORK" --shm-size=1gb \
  -v "$PWD:/work" -w /work \
  "${env_mounts[@]}" \
  -e CI=1 \
  -e FOUNDRY_URL -e PLAYWRIGHT_HTML_REPORT -e PLAYWRIGHT_OUTPUT_DIR \
  -e FOUNDRY_VERSION -e FOUNDRY_SYSTEM_ID \
  "$IMAGE" npx playwright test
