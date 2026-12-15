globalThis.Lens591 ??= {
  features: [],
  loading: [],
  DEFAULT_SETTINGS: { duplicates: true, marks: true, poster: true, hideDisliked: false },
  settings: { duplicates: true, marks: true, poster: true, hideDisliked: false },
  schedule() {},

  badges(card) {
    const title = card.querySelector('.item-info-title');
    if (!title) return null;
    let group = title.querySelector(':scope > .lens591-badges');
    if (group && group.dataset.for !== card.dataset.id) {
      group.remove();
      group = null;
    }
    if (!group) {
      group = document.createElement('span');
      group.className = 'lens591-badges';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', '591Lens');
      group.dataset.for = card.dataset.id;
      title.append(group);
    }
    return group;
  },

  setBadge(card, key, text, variant = key) {
    const group = this.badges(card);
    if (!group) return;
    let badge = group.querySelector(`:scope > [data-badge="${key}"]`);
    if (!text) {
      badge?.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement('span');
      badge.dataset.badge = key;
      group.append(badge);
    }
    badge.className = `lens591-badge lens591-badge--${variant}`;
    badge.textContent = text;
  },
};

(() => {
  const lens = globalThis.Lens591;
  let changed = false;
  const apply = stored => {
    lens.settings = { ...lens.DEFAULT_SETTINGS, ...stored };
  };
  lens.loading.push(
    chrome.storage.local.get({ settings: {} }).then(({ settings }) => {
      if (!changed) apply(settings);
    }),
  );
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.settings) return;
    changed = true;
    apply(changes.settings.newValue ?? {});
    lens.schedule();
  });
})();
