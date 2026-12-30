import { loader } from "@monaco-editor/react";
import "monaco-editor/esm/vs/basic-languages/xml/xml.contribution.js";
import "monaco-editor/esm/vs/basic-languages/yaml/yaml.contribution.js";
import "monaco-editor/esm/vs/editor/editor.all.js";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js";
import { jsonDefaults } from "monaco-editor/esm/vs/language/json/monaco.contribution.js";

// Both editors load on the client. Webpack publishes their workers beside
// the application so opening a document needs no third-party scripts.
self.MonacoEnvironment = {
  getWorker(_moduleId, label) {
    if (label === "json") {
      return new Worker(
        new URL("monaco-editor/esm/vs/language/json/json.worker.js", import.meta.url)
      );
    }
    return new Worker(new URL("monaco-editor/esm/vs/editor/editor.worker.js", import.meta.url));
  },
};
loader.config({ monaco });

export { jsonDefaults };
export { default, type EditorProps, type OnMount } from "@monaco-editor/react";
