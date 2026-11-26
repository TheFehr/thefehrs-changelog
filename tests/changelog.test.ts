import { describe, expect, it } from "vitest";
import { parseChangelog, sectionsBetween } from "../src/changelog.js";

describe("parseChangelog", () => {
  it("reads the supported heading styles", () => {
    const markdown = [
      "# Changelog",
      "## [Unreleased]",
      "not released",
      "## [1.3.0](https://example.com) (2026-01-03)",
      "three",
      "## [1.2.0] - 2026-01-02",
      "two",
      "## v1.1.0",
      "### Bug Fixes",
      "- one",
    ].join("\r\n");

    expect(parseChangelog(markdown)).toEqual([
      { version: "1.3.0", body: "three" },
      { version: "1.2.0", body: "two" },
      { version: "1.1.0", body: "### Bug Fixes\n- one" },
    ]);
  });

  it("ignores headings inside code blocks", () => {
    const body = "````md\n```\n## 9.9.9\n````";
    expect(parseChangelog(`## 1.0.0\n${body}`)).toEqual([{ version: "1.0.0", body }]);
  });

  it("ends a section at any other level-one or level-two heading", () => {
    expect(parseChangelog("## 1.0.0\nkept\n## Contributors\ndropped")).toEqual([
      { version: "1.0.0", body: "kept" },
    ]);
  });

  it("handles a byte order mark", () => {
    expect(parseChangelog("﻿## 1.0.0\nx")).toHaveLength(1);
  });
});

describe("sectionsBetween", () => {
  const sections = ["1.0.0", "1.3.0", "1.1.0", "1.2.0"].map((version) => ({ version, body: "" }));

  it("returns skipped versions, newest first, without unreleased or seen ones", () => {
    expect(sectionsBetween(sections, "1.0.0", "1.2.0").map((s) => s.version)).toEqual([
      "1.2.0",
      "1.1.0",
    ]);
  });
});
