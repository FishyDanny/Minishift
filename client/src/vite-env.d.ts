/// <reference types="vite/client" />

/**
 * Build-time variables the client reads. Vite inlines each one where
 * `import.meta.env.<NAME>` is written in full; the REACT_APP_ prefix is
 * accepted by envPrefix in vite.config.ts so existing deploy config works.
 */
interface ImportMetaEnv {
  /** API origin, or a same-origin path such as /api. Unset means localhost. */
  readonly REACT_APP_BACKEND_URL?: string;
  /** Anything but `false` keeps the free early access build (earlyAccess.ts). */
  readonly REACT_APP_EARLY_ACCESS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
