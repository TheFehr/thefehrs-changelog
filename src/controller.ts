import { collectAll, collectUpdates } from "./collect.js";
import { warn } from "./log.js";
import { getSeenVersions, getShowAfterUpdates, recordVersions } from "./settings.js";
import { getSources, loadChangelog } from "./sources.js";
import { ChangelogWindow } from "./window.js";

/** Opens the window for updates since the last seen versions, if there are any. */
export async function showUpdates(): Promise<void> {
  const sources = getSources();
  if (!getShowAfterUpdates()) {
    // Keep up to date, so that turning the setting on again does not replay old notes.
    await recordVersions(Object.fromEntries(sources.map((s) => [s.id, s.version])));
    return;
  }

  const { entries, record, errors } = await collectUpdates(
    sources,
    getSeenVersions(),
    loadChangelog,
  );
  errors.forEach(warn);
  await recordVersions(record);
  if (!entries.length) return;

  const seenOnClose = Object.fromEntries(entries.map((e) => [e.id, e.version]));
  await new ChangelogWindow({ entries, onClose: () => recordVersions(seenOnClose) }).render({
    force: true,
  });
}

/** Opens every changelog, or only the given module's. */
export async function open(moduleId?: string): Promise<void> {
  await new ChangelogWindow({ moduleId }).render({ force: true });
}

export async function loadAll(moduleId?: string) {
  const sources = getSources().filter((s) => !moduleId || s.id === moduleId);
  const { entries, errors } = await collectAll(sources, loadChangelog);
  errors.forEach(warn);
  return entries;
}
