/// <reference types="vite/client" />

/** Versão do app, vinda do package.json (vite.config.ts). */
declare const __VERSAO__: string;

interface ImportMetaEnv {
  readonly VITE_DROPBOX_APP_KEY?: string;
}
