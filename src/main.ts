import { MODULE_ID } from "./constants.js";
import { ChangelogWindow } from "./window.js";
import { open, showUpdates } from "./controller.js";
import { registerSettings } from "./settings.js";

Hooks.once("init", () => {
  registerSettings(ChangelogWindow);
  const module = game.modules?.get(MODULE_ID);
  if (module) (module as unknown as { api: object }).api = { open };
});

Hooks.once("ready", async () => {
  if (game.user?.isGM) await showUpdates();
});
