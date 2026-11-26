const VERSION = /^v?(\d+(?:\.\d+)*)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

function compareIdentifiers(a: string, b: string): number {
  const numeric = /^\d+$/;
  if (numeric.test(a) && numeric.test(b)) return Math.sign(Number(a) - Number(b));
  if (numeric.test(a) !== numeric.test(b)) return numeric.test(a) ? -1 : 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

export function isVersion(value: string): boolean {
  return VERSION.test(value);
}

/** SemVer precedence, allowing any number of core segments. Both arguments must pass isVersion. */
export function compareVersions(a: string, b: string): number {
  const [, coreA, preA] = VERSION.exec(a)!;
  const [, coreB, preB] = VERSION.exec(b)!;

  const partsA = coreA.split(".");
  const partsB = coreB.split(".");
  for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
    const result = compareIdentifiers(partsA[i] ?? "0", partsB[i] ?? "0");
    if (result) return result;
  }

  // A pre-release comes before its release.
  if (!preA || !preB) return preA ? -1 : preB ? 1 : 0;

  const idsA = preA.split(".");
  const idsB = preB.split(".");
  for (let i = 0; i < Math.min(idsA.length, idsB.length); i++) {
    const result = compareIdentifiers(idsA[i], idsB[i]);
    if (result) return result;
  }
  return Math.sign(idsA.length - idsB.length);
}
