/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

declare module 'monaco-editor/esm/vs/editor/edcore.main.js';
declare module 'monaco-editor/esm/vs/language/json/monaco.contribution.js' {
  export const jsonDefaults: import('monaco-editor').json.LanguageServiceDefaults;
}

interface ImportMetaEnv {
  /** The Blue Alliance read key, set at build time from the TBA_API_KEY secret. */
  readonly VITE_TBA_API_KEY?: string;
  /** Event key such as `2026mnmi`, set at build time from the TBA_EVENT_KEY repository variable. */
  readonly VITE_TBA_EVENT_KEY?: string;
}
