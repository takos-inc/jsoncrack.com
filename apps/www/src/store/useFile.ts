import debounce from "lodash.debounce";
import { event as gaEvent } from "nextjs-google-analytics";
import { toast } from "react-hot-toast";
import { create } from "zustand";
import exampleJson from "../data/example.json";
import { FileFormat } from "../enums/file.enum";
import { isIframe } from "../lib/utils/helpers";
import { contentToJson, jsonToContent } from "../lib/utils/jsonAdapter";
import useConfig from "./useConfig";
import useJson from "./useJson";

const defaultJson = JSON.stringify(exampleJson, null, 2);

type SetContents = {
  contents?: string;
  hasChanges?: boolean;
  skipUpdate?: boolean;
  format?: FileFormat;
};

type Query = string | string[] | undefined;

interface JsonActions {
  getContents: () => string;
  getFormat: () => FileFormat;
  getHasChanges: () => boolean;
  setError: (error: string | null) => void;
  setHasChanges: (hasChanges: boolean) => void;
  setContents: (data: SetContents) => void;
  fetchUrl: (url: string) => void;
  setFormat: (format: FileFormat) => void;
  clear: () => void;
  setFile: (fileData: File) => void;
  setJsonSchema: (jsonSchema: object | null) => void;
  checkEditorSession: (url: Query, widget?: boolean) => void;
}

export type File = {
  id: string;
  views: number;
  owner_email: string;
  name: string;
  content: string;
  private: boolean;
  format: FileFormat;
  created_at: string;
  updated_at: string;
};

const initialStates = {
  fileData: null as File | null,
  format: FileFormat.JSON,
  contents: defaultJson,
  error: null as any,
  hasChanges: false,
  jsonSchema: null as object | null,
};

export type FileStates = typeof initialStates;

const isURL = (value: string) => {
  return /(https?:\/\/(?:www\.|(?!www))[a-zA-Z0-9][a-zA-Z0-9-]+[a-zA-Z0-9]\.[^\s]{2,}|www\.[a-zA-Z0-9][a-zA-Z0-9-]+[a-zA-Z0-9]\.[^\s]{2,}|https?:\/\/(?:www\.|(?!www))[a-zA-Z0-9]+\.[^\s]{2,}|www\.[a-zA-Z0-9]+\.[^\s]{2,})/gi.test(
    value
  );
};

let contentRevision = 0;
const debouncedUpdateJson = debounce((value: unknown, revision: number) => {
  if (revision === contentRevision) useJson.getState().setJson(JSON.stringify(value, null, 2));
}, 400);

const getConversionError = (error: unknown, from: FileFormat, to: FileFormat) => {
  const reason = error instanceof Error ? error.message : String(error);
  return `Could not convert ${from.toUpperCase()} to ${to.toUpperCase()}: ${reason}`;
};

const useFile = create<FileStates & JsonActions>()((set, get) => ({
  ...initialStates,
  clear: () => {
    contentRevision += 1;
    set({ contents: "" });
    useJson.getState().clear();
  },
  setJsonSchema: jsonSchema => set({ jsonSchema }),
  setFile: fileData => {
    set({ fileData, format: fileData.format || FileFormat.JSON });
    get().setContents({ contents: fileData.content, hasChanges: false });
    gaEvent("set_content", { label: fileData.format });
  },
  getContents: () => get().contents,
  getFormat: () => get().format,
  getHasChanges: () => get().hasChanges,
  setFormat: async format => {
    const prevFormat = get().format;
    if (format === prevFormat) return;
    const revision = ++contentRevision;
    const previousContents = get().contents;

    try {
      if (previousContents === "") {
        get().setContents({ contents: "", format });
        return;
      }
      const contentJson = await contentToJson(previousContents, prevFormat);
      const jsonContent = await jsonToContent(JSON.stringify(contentJson, null, 2), format);
      if (!jsonContent.trim()) throw new Error("The conversion produced no text.");

      if (revision !== contentRevision) return;

      get().setContents({ contents: jsonContent, format });
    } catch (error) {
      if (revision !== contentRevision) return;

      set({ error: getConversionError(error, prevFormat, format) });
    }
  },
  setContents: async ({ contents, hasChanges = true, skipUpdate = false, format }) => {
    const revision = ++contentRevision;
    const nextContents = contents ?? get().contents;
    const nextFormat = format ?? get().format;

    try {
      set({
        contents: nextContents,
        error: null,
        hasChanges,
        format: nextFormat,
      });

      const isFetchURL = window.location.href.includes("?");
      if (hasChanges && contents !== undefined && !isIframe() && !isFetchURL) {
        try {
          if (contents.length < 80_000) {
            sessionStorage.setItem("content", contents);
            sessionStorage.setItem("format", nextFormat);
          } else {
            sessionStorage.removeItem("content");
            sessionStorage.removeItem("format");
          }
        } catch {
          // Storage may be disabled. Keep the in-memory editor and graph working.
        }
      }

      const json = await contentToJson(nextContents, nextFormat);
      if (revision !== contentRevision) return;
      if (!useConfig.getState().liveTransformEnabled && skipUpdate) return;
      debouncedUpdateJson(json, revision);
    } catch (error: any) {
      if (revision !== contentRevision) return;
      if (error?.mark?.snippet) return set({ error: error.mark.snippet });
      if (error?.message) set({ error: error.message });
      useJson.setState({ loading: false });
    }
  },
  setError: error => set({ error }),
  setHasChanges: hasChanges => set({ hasChanges }),
  fetchUrl: async url => {
    const revision = ++contentRevision;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Could not load document (HTTP ${res.status}).`);
      const json = await res.json();
      const jsonStr = JSON.stringify(json, null, 2);

      if (revision !== contentRevision) return;

      get().setContents({ contents: jsonStr });
      return useJson.setState({ json: jsonStr, loading: false });
    } catch (error) {
      if (revision === contentRevision) {
        set({
          error: error instanceof Error ? error.message : "Failed to fetch document from URL.",
        });
        toast.error("Failed to fetch document from URL!");
      }
    }
  },
  checkEditorSession: (url, widget) => {
    if (url && typeof url === "string" && isURL(url)) {
      return get().fetchUrl(url);
    }

    let contents = defaultJson;
    let format = FileFormat.JSON;
    if (!widget && !isIframe() && !window.location.href.includes("?")) {
      try {
        const draft = sessionStorage.getItem("content");
        const type = sessionStorage.getItem("format") as FileFormat | null;
        if (draft !== null) contents = draft;
        if (type && Object.values(FileFormat).includes(type)) format = type;
      } catch {
        // Keep the sample document when session storage is unavailable.
      }
    }
    get().setContents({ contents, format, hasChanges: false });
  },
}));

export default useFile;
