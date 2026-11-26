#!/usr/bin/env node
// Starts Foundry in a container and runs the Playwright suite against it.
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { DockerFoundryOrchestrator } from "@thefehr/foundry-playwright";

// Credentials come from the environment: FOUNDRY_USERNAME, FOUNDRY_PASSWORD, FOUNDRY_ADMIN_KEY.

const version = process.env.FOUNDRY_VERSION || "13";
const system = process.env.FOUNDRY_SYSTEM_ID || "dnd5e";

// Names are scoped by project, so that runs of other projects on the same machine
// do not collide.
const PROJECT_ID = process.env.npm_package_name || "foundry-playwright";

// A dedicated network lets the Playwright container reach Foundry by container name,
// without host networking.
const NETWORK_NAME = `foundry-e2e-net-${PROJECT_ID}`;
const CONTAINER_NAME = `foundry-playwright-e2e-${PROJECT_ID}-${version}`;

const tmpDataDir = path.join(
  process.cwd(),
  ".foundry_test_data",
  `.foundry_data_tmp_${Date.now()}`,
);

// The built module and the fixture module that opts into it.
for (const [source, id] of [
  ["dist", "thefehrs-changelog"],
  ["e2e/changelog-fixture", "changelog-fixture"],
]) {
  fs.cpSync(source, path.join(tmpDataDir, "Data", "modules", id), { recursive: true });
}

// `network create` fails on a duplicate name, so check first.
try {
  execFileSync("docker", ["network", "inspect", NETWORK_NAME], { stdio: "ignore" });
} catch {
  execFileSync("docker", ["network", "create", NETWORK_NAME]);
}

const orchestrator = new DockerFoundryOrchestrator({
  version,
  dataDir: tmpDataDir,
  containerName: CONTAINER_NAME,
  rootless: process.env.FOUNDRY_PLAYWRIGHT_ROOTLESS === "1",
  buildRunArgs: (args) => [...args.slice(0, -1), "--network", NETWORK_NAME, args.at(-1)],
});

try {
  await orchestrator.start();

  process.env.FOUNDRY_VERSION = version;
  process.env.FOUNDRY_SYSTEM_ID = system;
  // Foundry listens on port 30000 inside the container, whatever the published port is.
  process.env.FOUNDRY_URL = `http://${CONTAINER_NAME}:30000`;
  process.env.FOUNDRY_E2E_NETWORK = NETWORK_NAME;

  execFileSync("bash", ["scripts/run-playwright-docker.sh"], {
    stdio: "inherit",
    env: process.env,
  });
} catch (error) {
  console.error(`Error: ${error.message}`);
  // Not process.exit(), which would skip the cleanup below.
  process.exitCode = 1;
} finally {
  let cleanupFailed = false;
  try {
    orchestrator.stopAndRemove();
  } catch (e) {
    cleanupFailed = true;
    console.error(
      `[run-e2e-docker] Failed to clean up the Docker container: ${e.message}. Retaining ${tmpDataDir} for inspection.`,
    );
  }
  if (!cleanupFailed) {
    console.log(`[run-e2e-docker] Cleaning up temporary data directory: ${tmpDataDir}`);
    try {
      fs.rmSync(tmpDataDir, { recursive: true, force: true });
    } catch (e) {
      console.error(
        `[run-e2e-docker] Failed to remove temporary data directory ${tmpDataDir}: ${e.message}`,
      );
    }
  }
  // Best effort: another run may still be using the network.
  try {
    execFileSync("docker", ["network", "rm", NETWORK_NAME]);
  } catch {
    // ignore - either still in use or already gone
  }
}
