(() => {
  const lens = globalThis.Lens591;
  const CARD_SELECTOR = '.list-wrapper .item[data-id]';
  const stores = globalThis.Lens591Store;
  const NAMES = ['disliked', 'viewed'];
  const state = { disliked: {}, viewed: {} };
  const changed = { disliked: new Set(), viewed: new Set() };

  const ready = Promise.all(NAMES.map(name => stores[name].load())).then(loaded => {
    NAMES.forEach((name, index) => {
      const entries = loaded[index];
      for (const id of changed[name]) {
        if (id in state[name]) entries[id] = state[name][id];
        else delete entries[id];
      }
      state[name] = entries;
    });
  });
  lens.loading.push(ready);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const [storageKey, change] of Object.entries(changes)) {
      for (const name of NAMES) {
        const id = stores[name].idOf(storageKey);
        if (!id) continue;
        changed[name].add(id);
        if (change.newValue === undefined) delete state[name][id];
        else state[name][id] = change.newValue;
      }
    }
    lens.schedule();
  });

  const titleOf = card => card.querySelector('.item-info-title a')?.textContent.trim() ?? '';

  const toggleDislike = async card => {
    await ready;
    const id = card.dataset.id;
    const key = stores.disliked.key(id);
    if (state.disliked[id]) {
      delete state.disliked[id];
      lens.schedule();
      await chrome.storage.local.remove(key);
      return;
    }
    const latest = Math.max(0, ...Object.values(state.disliked).map(mark => mark.markedAt ?? 0));
    state.disliked[id] = { title: titleOf(card), markedAt: Math.max(Date.now(), latest + 1) };
    lens.schedule();
    await chrome.storage.local.set({ [key]: state.disliked[id] });
  };

  const markViewed = async card => {
    await ready;
    if (!lens.settings.marks) return;
    const id = card.dataset.id;
    if (state.viewed[id]) return;
    state.viewed[id] = Date.now();
    lens.schedule();
    await chrome.storage.local.set({ [stores.viewed.key(id)]: state.viewed[id] });
  };

  const dislikeButton = (card, enabled) => {
    const title = card.querySelector('.item-info-title');
    if (!title) return null;
    let button = title.querySelector(':scope > .lens591-dislike');
    if (!enabled) {
      button?.remove();
      return null;
    }
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'lens591-dislike';
      title.append(button);
    }
    return button;
  };

  document.addEventListener(
    'click',
    event => {
      const button = event.target.closest('.lens591-dislike');
      const card = button?.closest(CARD_SELECTOR);
      if (!card) return;
      event.preventDefault();
      event.stopPropagation();
      toggleDislike(card);
    },
    true,
  );

  const onOpen = event => {
    if (event.button > 1) return;
    const card = event.target.closest(CARD_SELECTOR);
    if (!card || event.target.closest('.lens591-dislike, .lens591-badges')) return;
    const link = event.target.closest('a[href]');
    const opensListing = link ? link.href.includes(`/${card.dataset.id}`) : Boolean(event.target.closest('.item-img'));
    if (opensListing) markViewed(card);
  };
  document.addEventListener('click', onOpen, true);
  document.addEventListener('auxclick', onOpen, true);

  lens.features.push(cards => {
    const enabled = lens.settings.marks;
    for (const card of cards) {
      const id = card.dataset.id;
      const disliked = enabled && Boolean(state.disliked[id]);
      card.classList.toggle('lens591-disliked', disliked);
      if (disliked && lens.settings.hideDisliked) lens.hide(card, 'disliked');
      const button = dislikeButton(card, enabled);
      if (button) button.textContent = disliked ? '取消不喜歡' : '不喜歡';
      lens.setBadge(card, 'viewed', enabled && state.viewed[id] ? '看過' : null);
    }
  });
})();
