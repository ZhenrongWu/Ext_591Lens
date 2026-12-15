globalThis.Lens591Viewed ??= (() => {
  const PREFIX = 'viewed.';
  const key = id => PREFIX + id;
  const idOf = storageKey => (storageKey.startsWith(PREFIX) ? storageKey.slice(PREFIX.length) : null);

  const ready = chrome.storage.local.get('viewed').then(async ({ viewed }) => {
    if (!viewed || typeof viewed !== 'object') return;
    const entries = Object.fromEntries(Object.entries(viewed).map(([id, at]) => [key(id), at]));
    await chrome.storage.local.set(entries);
    await chrome.storage.local.remove('viewed');
  });

  const load = async () => {
    await ready;
    const stored = await chrome.storage.local.get(null);
    const viewed = {};
    for (const [storageKey, at] of Object.entries(stored)) {
      const id = idOf(storageKey);
      if (id) viewed[id] = at;
    }
    return viewed;
  };

  const clear = async () => {
    const viewed = await load();
    await chrome.storage.local.remove(Object.keys(viewed).map(key));
  };

  return { key, idOf, ready, load, clear };
})();
