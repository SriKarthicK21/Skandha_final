// ============================================================================
// SKANDA ENTERPRISE GRC: ELECTRON PRELOAD SCRIPT
// Path: electron/preload.ts
//
// Runs in an isolated context before the renderer page loads.
// Exposes only explicitly whitelisted APIs to the web page
// via the contextBridge — never exposing the full Node.js API.
// ============================================================================

import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  /** Get application metadata (version, data path, port) */
  getAppInfo: (): Promise<{
    version: string;
    userDataDir: string;
    sqlitePath: string;
    port: number;
    isDev: boolean;
  }> => ipcRenderer.invoke('get-app-info'),

  /** Open the user data folder in the OS file explorer */
  openDataFolder: (): Promise<void> => ipcRenderer.invoke('open-data-folder'),

  /** Whether we're running inside Electron */
  isElectron: true,
});

// TypeScript type augmentation for the renderer
declare global {
  interface Window {
    electronAPI: {
      getAppInfo: () => Promise<{
        version: string;
        userDataDir: string;
        sqlitePath: string;
        port: number;
        isDev: boolean;
      }>;
      openDataFolder: () => Promise<void>;
      isElectron: boolean;
    };
  }
}
