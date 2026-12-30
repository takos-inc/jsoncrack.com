import type { json } from "monaco-editor";

// The per-language module ships an empty declaration in Monaco 0.55.1.
// Its named export is the same instance re-exported by the full bundle.
declare module "monaco-editor/esm/vs/language/json/monaco.contribution.js" {
  export const jsonDefaults: typeof json.jsonDefaults;
}
