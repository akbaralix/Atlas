import type { Dictionary } from "./dictionaries";

/**
 * Resolve an i18n key such as "errors.forbidden" or "validation.maxLength:200"
 * against a dictionary. Unknown keys fall back to the generic error.
 */
export function translateKey(t: Dictionary, key: string | undefined | null): string {
  if (!key) return t.errors.generic;
  const [path, param] = key.split(":");
  let node: unknown = t;
  for (const part of path.split(".")) {
    if (node && typeof node === "object" && part in (node as Record<string, unknown>)) {
      node = (node as Record<string, unknown>)[part];
    } else {
      return t.errors.generic;
    }
  }
  if (typeof node !== "string") return t.errors.generic;
  return param !== undefined ? node.replace(/\{\w+\}/g, param) : node;
}

export function translateFieldErrors(t: Dictionary, errors: Record<string, string> | undefined): Record<string, string> {
  if (!errors) return {};
  return Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, translateKey(t, v)]));
}
