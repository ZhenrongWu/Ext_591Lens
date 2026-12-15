const DEFAULT_SETTINGS = { duplicates: true, marks: true, poster: true, hideDisliked: false };

const switches = [...document.querySelectorAll('input[role="switch"]')];
const list = document.getElementById('disliked-list');
const empty = document.getElementById('disliked-empty');
const viewedCount = document.getElementById('viewed-count');
const clearViewed = document.getElementById('clear-viewed');

let settings = { ...DEFAULT_SETTINGS };
let disliked = {};
const changed = new Set();
const stores = globalThis.Lens591Store;

const renderSettings = stored => {
  settings = { ...DEFAULT_SETTINGS, ...stored };
  for (const input of switches) {
    input.checked = Boolean(settings[input.name]);
    input.disabled = input.name === 'hideDisliked' && !settings.marks;
  }
};

const renderDisliked = stored => {
  disliked = stored;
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

const refreshViewed = () => stores.viewed.load().then(renderViewed);
const refreshDisliked = () => stores.disliked.load().then(renderDisliked);

clearViewed.addEventListener('click', () => stores.viewed.clear());

for (const input of switches) {
  input.addEventListener('change', () => {
    renderSettings({ ...settings, [input.name]: input.checked });
    chrome.storage.local.set({ settings });
  });
}

list.addEventListener('click', event => {
  const button = event.target.closest('button[data-id]');
  if (!button) return;
  const remaining = { ...disliked };
  delete remaining[button.dataset.id];
  renderDisliked(remaining);
  chrome.storage.local.remove(stores.disliked.key(button.dataset.id));
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  for (const key of Object.keys(changes)) changed.add(key);
  if (changes.settings) renderSettings(changes.settings.newValue ?? {});
  if (Object.keys(changes).some(key => stores.disliked.idOf(key))) refreshDisliked();
  if (Object.keys(changes).some(key => stores.viewed.idOf(key))) refreshViewed();
});

chrome.storage.local.get({ settings: {} }).then(stored => {
  if (!changed.has('settings')) renderSettings(stored.settings);
});
refreshDisliked();
refreshViewed();
