import { describe, expect, it } from "vitest";
import { compareVersions, isVersion } from "../src/versions.js";

describe("compareVersions", () => {
  it.each([
    ["1.0.1", "1.0.0"],
    ["1.10.0", "1.9.0"],
    ["2.0.0", "1.99.99"],
    ["1.2.0", "1.2.0-beta.3"],
    ["1.2.0-beta.10", "1.2.0-beta.9"],
    ["1.2.0-beta.1", "1.2.0-beta"],
    ["1.2.0-beta", "1.2.0-1"],
    ["1.2.0-beta.1", "1.1.9"],
    ["1.2.0.1", "1.2.0"],
  ])("orders %s after %s", (newer, older) => {
    expect(compareVersions(newer, older)).toBe(1);
    expect(compareVersions(older, newer)).toBe(-1);
  });

  it.each([
    ["1.2.0", "v1.2.0"],
    ["1.2", "1.2.0"],
    ["1.2.0+build.1", "1.2.0"],
  ])("treats %s and %s as equal", (a, b) => {
    expect(compareVersions(a, b)).toBe(0);
  });

  it.each(["", "Unreleased", "1.x", "1.2.0 beta"])("rejects %j", (value) => {
    expect(isVersion(value)).toBe(false);
  });
});
