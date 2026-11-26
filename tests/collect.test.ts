import { describe, expect, it } from "vitest";
import { collectAll, collectUpdates, type Source } from "../src/collect.js";
import { isLocalPath } from "../src/sources.js";

const source = (id: string, version: string): Source => ({
  id,
  title: id,
  version,
  path: "CHANGELOG.md",
});
const load = async ({ id }: Source) => {
  if (id === "broken") throw new Error("404");
  return "## 2.0.0\nunreleased\n## 1.1.0\nnew\n## 1.0.0-beta\nold";
};

describe("collectUpdates", () => {
  it("separates what to show, record and warn about", async () => {
    const result = await collectUpdates(
      [source("updated", "1.1.0"), source("fresh", "1.0.0"), source("broken", "1.1.0")],
      { updated: "1.0.0", broken: "1.0.0" },
      load,
    );

    expect(result.entries).toEqual([
      {
        id: "updated",
        title: "updated",
        version: "1.1.0",
        from: "1.0.0",
        sections: [{ version: "1.1.0", body: "new" }],
      },
    ]);
    expect(result.record).toEqual({ fresh: "1.0.0" });
    expect(result.errors).toEqual([expect.stringContaining("broken")]);
  });
});

describe("collectAll", () => {
  it("returns all released versions, sorted by title, skipping broken modules", async () => {
    const result = await collectAll(
      [source("b", "1.1.0"), source("broken", "1.1.0"), source("a", "1.1.0")],
      load,
    );

    expect(result.entries.map((e) => e.id)).toEqual(["a", "b"]);
    expect(result.entries[0].sections.map((s) => s.version)).toEqual(["1.1.0", "1.0.0-beta"]);
    expect(result.errors).toHaveLength(1);
  });
});

describe("isLocalPath", () => {
  it.each(["CHANGELOG.md", "docs/changes.md", "a..b.md"])("accepts %s", (path) => {
    expect(isLocalPath(path)).toBe(true);
  });

  it.each([
    "",
    "/etc/passwd",
    "\\\\host\\x",
    "https://example.com/x",
    "../other/x",
    "a/../../x",
    "%2e%2e/x",
    42,
  ])("rejects %j", (path) => {
    expect(isLocalPath(path)).toBe(false);
  });
});
