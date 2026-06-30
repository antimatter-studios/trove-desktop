// Vault session state. Holds only the lock flag, the non-secret entry list, and
// transient UI status. Secrets are never cached here — `get_field` fetches them
// from the Rust side on demand.

import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';

export const useVault = create((set) => ({
  locked: true,
  entries: [],
  error: null,
  busy: false,

  async unlock(path, password) {
    set({ busy: true, error: null });
    try {
      const entries = await invoke('open_vault', { path, password });
      set({ locked: false, entries, busy: false });
    } catch (e) {
      set({ error: String(e), busy: false });
    }
  },

  async lock() {
    try {
      await invoke('lock_vault');
    } catch {
      // Locking is best-effort from the UI's perspective; clear state regardless.
    }
    set({ locked: true, entries: [], error: null });
  },
}));
