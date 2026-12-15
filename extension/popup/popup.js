const DEFAULT_SETTINGS = { duplicates: true, marks: true, poster: true };

const switches = [...document.querySelectorAll('input[role="switch"]')];
const list = document.getElementById('disliked-list');
const empty = document.getElementById('disliked-empty');
const viewedCount = document.getElementById('viewed-count');
const clearViewed = document.getElementById('clear-viewed');

const renderSettings = stored => {
  const settings = { ...DEFAULT_SETTINGS, ...stored };
  for (const input of switches) input.checked = Boolean(settings[input.name]);
};

const renderDisliked = disliked => {
  const entries = Object.entries(disliked).sort(([, a], [, b]) => (b.markedAt ?? 0) - (a.markedAt ?? 0));
  list.replaceChildren(
    ...entries.map(([id, mark]) => {
      const title = mark.title || `物件 ${id}`;
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = `https://rent.591.com.tw/${id}`;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = title;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '移除';
      remove.setAttribute('aria-label', `移除「${title}」`);
      remove.dataset.id = id;
      item.append(link, remove);
      return item;
    }),
  );
  list.hidden = entries.length === 0;
  empty.hidden = entries.length > 0;
};

const renderViewed = viewed => {
  const count = Object.keys(viewed).length;
  viewedCount.textContent = count ? `看過 ${count} 筆物件` : '還沒有看過的物件';
  viewedCount.classList.toggle('empty', count === 0);
  clearViewed.disabled = count === 0;
};

clearViewed.addEventListener('click', () => chrome.storage.local.set({ viewed: {} }));

for (const input of switches) {
  input.addEventListener('change', async () => {
    const { settings } = await chrome.storage.local.get({ settings: {} });
    await chrome.storage.local.set({ settings: { ...DEFAULT_SETTINGS, ...settings, [input.name]: input.checked } });
  });
}

list.addEventListener('click', async event => {
  const button = event.target.closest('button[data-id]');
  if (!button) return;
  const { disliked } = await chrome.storage.local.get({ disliked: {} });
  delete disliked[button.dataset.id];
  await chrome.storage.local.set({ disliked });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.settings) renderSettings(changes.settings.newValue ?? {});
  if (changes.disliked) renderDisliked(changes.disliked.newValue ?? {});
  if (changes.viewed) renderViewed(changes.viewed.newValue ?? {});
});

chrome.storage.local.get({ settings: {}, disliked: {}, viewed: {} }).then(({ settings, disliked, viewed }) => {
  renderSettings(settings);
  renderDisliked(disliked);
  renderViewed(viewed);
});
