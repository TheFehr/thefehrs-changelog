import { MODULE_ID } from "./constants.js";
import { warn } from "./log.js";
import type { Source } from "./collect.js";

/** A path that stays inside the module's own folder. */
export function isLocalPath(path: unknown): path is string {
  return (
    typeof path === "string" &&
    path !== "" &&
    !/^[/\\]|^[a-z][a-z0-9+.-]*:|(^|[/\\])\.\.([/\\]|$)|%2e/i.test(path)
  );
}

export function getSources(): Source[] {
  const sources: Source[] = [];
  for (const module of game.modules!) {
    if (!module.active) continue;
    const flags = module.flags as Record<string, { changelog?: unknown } | undefined>;
    const path = flags?.[MODULE_ID]?.changelog;
    if (path === undefined) continue;
    if (!isLocalPath(path)) {
      warn(`${module.id}: invalid changelog path`);
      continue;
    }
    sources.push({ id: module.id, title: module.title, version: module.version, path });
  }
  return sources;
}

export async function loadChangelog({ id, path }: Source): Promise<string> {
  const url = foundry.utils.getRoute(`modules/${id}/${path}`);
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}
