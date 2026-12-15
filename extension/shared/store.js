globalThis.Lens591Store ??= (() => {
  const create = name => {
    const PREFIX = `${name}.`;
    const key = id => PREFIX + id;
    const idOf = storageKey => (storageKey.startsWith(PREFIX) ? storageKey.slice(PREFIX.length) : null);

    const ready = chrome.storage.local.get(name).then(async stored => {
      const legacy = stored[name];
      if (!legacy || typeof legacy !== 'object') return;
      const entries = Object.fromEntries(Object.entries(legacy).map(([id, value]) => [key(id), value]));
      await chrome.storage.local.set(entries);
      await chrome.storage.local.remove(name);
    });

    const load = async () => {
      await ready;
      const stored = await chrome.storage.local.get(null);
      const entries = {};
      for (const [storageKey, value] of Object.entries(stored)) {
        const id = idOf(storageKey);
        if (id) entries[id] = value;
      }
      return entries;
    };

    const clear = async () => {
      const entries = await load();
      await chrome.storage.local.remove(Object.keys(entries).map(key));
    };

    return { key, idOf, ready, load, clear };
  };

  return { viewed: create('viewed'), disliked: create('disliked') };
})();
