// Polyfill Web Storage for Node environments (e.g. Node 26+ without --localstorage-file)
function createMemoryStorage(): Storage {
  let store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store = new Map();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(String(key), String(value));
    },
  };
}

function ensureStorage(name: 'localStorage' | 'sessionStorage') {
  try {
    const existing = (globalThis as any)[name];
    if (existing && typeof existing.getItem === 'function' && typeof existing.clear === 'function') {
      return;
    }
  } catch {
    // Node experimental warning throws when localStorage is accessed without --localstorage-file
  }
  const polyfill = createMemoryStorage();
  Object.defineProperty(globalThis, name, {
    value: polyfill,
    configurable: true,
    writable: true,
  });
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, name, {
      value: polyfill,
      configurable: true,
      writable: true,
    });
  }
}

ensureStorage('localStorage');
ensureStorage('sessionStorage');
