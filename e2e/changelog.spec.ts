import { test, expect, useBaseWorld, disableTour } from "@thefehr/foundry-playwright";
import type { Page } from "@playwright/test";

const moduleId = "thefehrs-changelog";

async function waitForGameReady(page: Page) {
  if (!page.url().includes("/game")) {
    if (!page.url().includes("/join")) await page.goto("/join");
    const userSelect = page.locator('select[name="userid"]');
    await userSelect.selectOption({ label: "Gamemaster" });
    await page.locator('button[name="join"]').click({ force: true });
    await page.waitForURL(/\/game/);
  }
  await page.waitForFunction(() => (globalThis as any).game?.ready === true);
}

const seenVersion = (page: Page) =>
  page.evaluate(
    (id) => (globalThis as any).game.settings.get(id, "seenVersions")["changelog-fixture"],
    moduleId,
  );

useBaseWorld(test, {
  worldId: "test-world",
  systemId: "dnd5e",
  moduleId: [moduleId, "changelog-fixture"],
  adminPassword: "admin",
  backupName: "fp-base-changelog",
  setupWorld: async ({ page }) => {
    await waitForGameReady(page);
    await disableTour(page);
  },
});

test("an update is shown once, then stays closed", async ({ page }) => {
  await waitForGameReady(page);
  const window = page.locator(`#${moduleId}`);

  // Pretend that an older version was seen.
  await page.evaluate(async (id) => {
    await (globalThis as any).game.settings.set(id, "seenVersions", {
      "changelog-fixture": "1.0.0",
    });
  }, moduleId);
  await page.reload();
  await waitForGameReady(page);

  await expect(window).toBeVisible();
  await expect(window).toContainText("1.0.0 → 1.2.0");
  await expect(window).toContainText("Newest entry");
  await expect(window).toContainText("Skipped entry");
  await expect(window).not.toContainText("Seen entry");
  expect(await seenVersion(page)).toBe("1.0.0");

  await window.getByRole("button", { name: "Close", exact: true }).last().click();
  await expect(window).toBeHidden();
  await expect.poll(() => seenVersion(page)).toBe("1.2.0");

  await page.reload();
  await waitForGameReady(page);
  await expect.poll(() => seenVersion(page)).toBe("1.2.0");
  await expect(window).toBeHidden();

  // The API still shows everything.
  await page.evaluate(
    async (id) => (globalThis as any).game.modules.get(id).api.open("changelog-fixture"),
    moduleId,
  );
  await expect(window).toContainText("Seen entry");
});
