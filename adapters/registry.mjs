import { grokAdapter } from "./grok/index.mjs";
import { attioAdapter } from "./attio/index.mjs";
import { polytomicAdapter } from "./polytomic/index.mjs";

export const ADAPTERS = [grokAdapter, attioAdapter, polytomicAdapter];

export function getAdapter(id) {
  return ADAPTERS.find((a) => a.id === id) || null;
}
