export type AudioTrackSlot = 'lobby' | 'battle';

export interface StoredAudioTrack {
  slot: AudioTrackSlot;
  name: string;
  blob: Blob;
  updatedAt: number;
}

const DB_NAME = 'BitwaZeszytAudioDB';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

function openAudioDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'slot' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCustomAudioTrack(slot: AudioTrackSlot, file: File): Promise<boolean> {
  const db = await openAudioDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredAudioTrack = {
        slot,
        name: file.name || `muzyka_${slot}.mp3`,
        blob: file,
        updatedAt: Date.now(),
      };
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function loadCustomAudioTrack(slot: AudioTrackSlot): Promise<StoredAudioTrack | null> {
  const db = await openAudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(slot);
      req.onsuccess = () => {
        const result = req.result as StoredAudioTrack | undefined;
        db.close();
        resolve(result && result.blob ? result : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function loadAllCustomAudioTracks(): Promise<Record<AudioTrackSlot, StoredAudioTrack | null>> {
  const [lobby, battle] = await Promise.all([
    loadCustomAudioTrack('lobby'),
    loadCustomAudioTrack('battle'),
  ]);
  return { lobby, battle };
}

export async function deleteCustomAudioTrack(slot: AudioTrackSlot): Promise<void> {
  const db = await openAudioDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(slot);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
