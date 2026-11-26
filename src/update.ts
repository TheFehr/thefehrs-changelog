import { parseChangelog, sectionsBetween, type Section } from "./changelog.js";
import { compareVersions, isVersion } from "./versions.js";

export type Update =
  /** Nothing to do. */
  | { kind: "none" }
  /** Store the installed version without showing anything. */
  | { kind: "record" }
  /** Show these sections; store the installed version once the window is closed. */
  | { kind: "show"; sections: Section[] }
  /** Leave the seen version unchanged and warn. */
  | { kind: "error"; reason: string };

/**
 * Decides what to do for one module. `load` returns the changelog's content and is only
 * called when the installed version is newer than the seen one.
 */
export async function checkUpdate(
  installed: string,
  seen: string | undefined,
  load: () => Promise<string>,
): Promise<Update> {
  if (!isVersion(installed)) return { kind: "error", reason: `Unreadable version "${installed}"` };
  if (seen === undefined || !isVersion(seen)) return { kind: "record" };

  const difference = compareVersions(installed, seen);
  if (difference === 0) return { kind: "none" };
  if (difference < 0) return { kind: "record" };

  let markdown: string;
  try {
    markdown = await load();
  } catch (error) {
    return { kind: "error", reason: `Changelog could not be loaded: ${String(error)}` };
  }

  const all = parseChangelog(markdown);
  if (!all.length) return { kind: "error", reason: "Changelog has no version headings" };

  const sections = sectionsBetween(all, seen, installed);
  return sections.length ? { kind: "show", sections } : { kind: "record" };
}
