import { createContext, useContext } from 'react';

export interface SyncCtx {
  status: 'idle' | 'busy' | 'error' | 'signed-out';
  run: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const SyncContext = createContext<SyncCtx>({ status: 'idle', run: async () => {}, signOut: async () => {} });
export const useSync = () => useContext(SyncContext);
