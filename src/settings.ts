import { MODULE_ID } from "./constants.js";

declare module "fvtt-types/configuration" {
  interface SettingConfig {
    "thefehrs-changelog.showAfterUpdates": boolean;
    "thefehrs-changelog.seenVersions": Record<string, string>;
  }
}

export function registerSettings(
  menuWindow: new () => foundry.applications.api.ApplicationV2.Any,
): void {
  game.settings!.register(MODULE_ID, "showAfterUpdates", {
    name: "THEFEHRS_CHANGELOG.ShowAfterUpdates",
    scope: "user",
    config: true,
    type: Boolean,
    default: true,
  });
  game.settings!.register(MODULE_ID, "seenVersions", {
    scope: "user",
    config: false,
    type: Object,
    default: {},
  });
  game.settings!.registerMenu(MODULE_ID, "view", {
    name: "THEFEHRS_CHANGELOG.View",
    label: "THEFEHRS_CHANGELOG.View",
    hint: "THEFEHRS_CHANGELOG.ViewHint",
    icon: "fa-solid fa-bullhorn",
    type: menuWindow,
    restricted: true,
  });
}

export const getShowAfterUpdates = () => game.settings!.get(MODULE_ID, "showAfterUpdates");
export const setShowAfterUpdates = (value: boolean) =>
  game.settings!.set(MODULE_ID, "showAfterUpdates", value);

export const getSeenVersions = () => game.settings!.get(MODULE_ID, "seenVersions");

export async function recordVersions(versions: Record<string, string>): Promise<void> {
  if (!Object.keys(versions).length) return;
  await game.settings!.set(MODULE_ID, "seenVersions", { ...getSeenVersions(), ...versions });
}
