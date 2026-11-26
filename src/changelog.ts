import { compareVersions, isVersion } from "./versions.js";

export interface Section {
  version: string;
  /** Markdown below the version heading. */
  body: string;
}

// Matches "## 1.2.0", "## v1.2.0", "## [1.2.0] - date" and "## [1.2.0](url) (date)".
const HEADING = /^##[ \t]+\[?([^\s\]()]+)/;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

/** Splits a changelog at its level-two version headings. Other level-two headings end a section. */
export function parseChangelog(markdown: string): Section[] {
  const sections: { version: string; lines: string[] }[] = [];
  let current: { version: string; lines: string[] } | undefined;
  let fence: string | undefined;

  for (const line of markdown.replace(/^﻿/, "").split(/\r?\n/)) {
    const marker = FENCE.exec(line);
    if (fence) {
      if (marker && marker[1].startsWith(fence) && !marker[2].trim()) fence = undefined;
    } else if (marker) {
      fence = marker[1];
    } else if (/^##?[ \t]/.test(line)) {
      const version = HEADING.exec(line)?.[1];
      current = undefined;
      if (version && isVersion(version)) {
        current = { version: version.replace(/^v/, ""), lines: [] };
        sections.push(current);
      }
      continue;
    }
    current?.lines.push(line);
  }

  return sections.map(({ version, lines }) => ({ version, body: lines.join("\n").trim() }));
}

/** Sections newer than `seen`, up to and including `installed`, newest first. */
export function sectionsBetween(sections: Section[], seen: string, installed: string): Section[] {
  return sections
    .filter(
      ({ version }) =>
        compareVersions(version, seen) > 0 && compareVersions(version, installed) <= 0,
    )
    .sort((a, b) => compareVersions(b.version, a.version));
}
