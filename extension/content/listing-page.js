(async () => {
  const id = location.pathname.match(/^\/(\d+)\/?$/)?.[1];
  if (!id) return;
  const { settings, viewed } = await chrome.storage.local.get({ settings: {}, viewed: {} });
  if (settings.marks === false || viewed[id]) return;
  await chrome.storage.local.set({ viewed: { ...viewed, [id]: Date.now() } });
})();
