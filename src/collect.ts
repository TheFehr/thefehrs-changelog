import { parseChangelog, sectionsBetween, type Section } from "./changelog.js";
import { checkUpdate } from "./update.js";
import { isVersion } from "./versions.js";

/** An active module that opted in. */
export interface Source {
  id: string;
  title: string;
  version: string;
  /** Changelog path relative to the module's folder. */
  path: string;
}

export interface Entry {
  id: string;
  title: string;
  version: string;
  /** The previously seen version, when this entry announces an update. */
  from?: string;
  sections: Section[];
}

export type Load = (source: Source) => Promise<string>;

/** What changed since the seen versions. */
export async function collectUpdates(
  sources: Source[],
  seen: Record<string, string>,
  load: Load,
): Promise<{ entries: Entry[]; record: Record<string, string>; errors: string[] }> {
  const results = await Promise.all(
    sources.map(async (source) => ({
      source,
      update: await checkUpdate(source.version, seen[source.id], () => load(source)),
    })),
  );

  const entries: Entry[] = [];
  const record: Record<string, string> = {};
  const errors: string[] = [];
  for (const { source, update } of results) {
    const { id, title, version } = source;
    if (update.kind === "record") record[id] = version;
    if (update.kind === "error") errors.push(`${id}: ${update.reason}`);
    if (update.kind === "show") {
      entries.push({ id, title, version, from: seen[id], sections: update.sections });
    }
  }
  return { entries, record, errors };
}

/** Every released section of every module, regardless of what has been seen. */
export async function collectAll(
  sources: Source[],
  load: Load,
): Promise<{ entries: Entry[]; errors: string[] }> {
  const entries: Entry[] = [];
  const errors: string[] = [];
  await Promise.all(
    sources.map(async (source) => {
      const { id, title, version } = source;
      try {
        if (!isVersion(version)) throw new Error(`Unreadable version "${version}"`);
        // "0-0" precedes every version a changelog can name.
        const sections = sectionsBetween(parseChangelog(await load(source)), "0-0", version);
        if (!sections.length) throw new Error("Changelog has no released versions");
        entries.push({ id, title, version, sections });
      } catch (error) {
        errors.push(`${id}: ${String(error)}`);
      }
    }),
  );
  entries.sort((a, b) => a.title.localeCompare(b.title));
  return { entries, errors };
}
