import { MODULE_ID } from "./constants.js";

export function warn(message: string): void {
  // oxlint-disable-next-line no-console
  console.warn(`${MODULE_ID} | ${message}`);
}
