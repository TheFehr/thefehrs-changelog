import { describe, expect, it, vi } from "vitest";
import { checkUpdate } from "../src/update.js";

const file = (markdown = "## 1.1.0\nnew\n## 1.0.0\nold") => vi.fn(async () => markdown);

describe("checkUpdate", () => {
  it("shows the new sections after an update", async () => {
    expect(await checkUpdate("1.1.0", "1.0.0", file())).toEqual({
      kind: "show",
      sections: [{ version: "1.1.0", body: "new" }],
    });
  });

  it.each([
    ["on first sighting", "1.1.0", undefined, "record"],
    ["on a downgrade", "1.0.0", "1.1.0", "record"],
    ["when the stored version is unreadable", "1.1.0", "junk", "record"],
    ["when nothing changed", "1.1.0", "1.1.0", "none"],
    ["when the installed version is unreadable", "junk", "1.0.0", "error"],
  ])("does not load the file %s", async (_, installed, seen, kind) => {
    const load = file();
    expect((await checkUpdate(installed, seen, load)).kind).toBe(kind);
    expect(load).not.toHaveBeenCalled();
  });

  it("records an update that has no notes", async () => {
    expect(await checkUpdate("1.2.0", "1.1.0", file())).toEqual({ kind: "record" });
  });

  it("reports a file that cannot be loaded", async () => {
    const load = async () => {
      throw new Error("404");
    };
    expect((await checkUpdate("1.1.0", "1.0.0", load)).kind).toBe("error");
  });

  it("reports a file without version headings", async () => {
    expect((await checkUpdate("1.1.0", "1.0.0", file("<html></html>"))).kind).toBe("error");
  });
});
