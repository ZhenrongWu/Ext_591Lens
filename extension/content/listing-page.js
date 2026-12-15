(async () => {
  const id = location.pathname.match(/^\/(\d+)\/?$/)?.[1];
  if (!id) return;
  const viewed = globalThis.Lens591Store.viewed;
  const key = viewed.key(id);
  await viewed.ready;
  const stored = await chrome.storage.local.get({ settings: {}, [key]: 0 });
  if (stored.settings.marks === false || stored[key]) return;
  await chrome.storage.local.set({ [key]: Date.now() });
})();
