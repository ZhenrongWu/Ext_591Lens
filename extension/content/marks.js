(() => {
  const lens = globalThis.Lens591;
  const CARD_SELECTOR = '.list-wrapper .item[data-id]';
  const state = { disliked: {}, viewed: {} };
  const changed = { disliked: false, viewed: false };

  const ready = chrome.storage.local.get({ disliked: {}, viewed: {} }).then(stored => {
    if (!changed.disliked) state.disliked = stored.disliked;
    if (!changed.viewed) state.viewed = stored.viewed;
  });
  lens.loading.push(ready);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.disliked) {
      changed.disliked = true;
      state.disliked = changes.disliked.newValue ?? {};
    }
    if (changes.viewed) {
      changed.viewed = true;
      state.viewed = changes.viewed.newValue ?? {};
    }
    lens.schedule();
  });

  const titleOf = card => card.querySelector('.item-info-title a')?.textContent.trim() ?? '';

  const toggleDislike = async card => {
    await ready;
    const id = card.dataset.id;
    const disliked = { ...state.disliked };
    if (disliked[id]) delete disliked[id];
    else {
      const latest = Math.max(0, ...Object.values(disliked).map(mark => mark.markedAt ?? 0));
      disliked[id] = { title: titleOf(card), markedAt: Math.max(Date.now(), latest + 1) };
    }
    state.disliked = disliked;
    lens.schedule();
    await chrome.storage.local.set({ disliked });
  };

  const markViewed = async card => {
    await ready;
    if (!lens.settings.marks) return;
    const id = card.dataset.id;
    if (state.viewed[id]) return;
    state.viewed = { ...state.viewed, [id]: Date.now() };
    lens.schedule();
    await chrome.storage.local.set({ viewed: state.viewed });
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
