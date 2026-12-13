/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  /** Release baked in by the deploy workflow; absent in a local build. */
  readonly VITE_APP_VERSION?: string
  readonly VITE_GIT_SHA?: string
  readonly VITE_BUILD_TIME?: string
  /** Shown on legal pages (mailto) and for store “support” contact alignment */
  readonly VITE_SUPPORT_EMAIL?: string
  /** Set to 'false' to hide the public support chat widget */
  readonly VITE_SUPPORT_CHAT_ENABLED?: string
  readonly MODE: string
  readonly PROD: boolean
  readonly DEV: boolean
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
