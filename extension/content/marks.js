(() => {
  const lens = globalThis.Lens591;
  const CARD_SELECTOR = '.list-wrapper .item[data-id]';
  const state = { loaded: false, disliked: {}, viewed: {} };

  const ready = chrome.storage.local.get({ disliked: {}, viewed: {} }).then(stored => {
    state.disliked = stored.disliked;
    state.viewed = stored.viewed;
    state.loaded = true;
    lens.schedule();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.disliked) state.disliked = changes.disliked.newValue ?? {};
    if (changes.viewed) state.viewed = changes.viewed.newValue ?? {};
    lens.schedule();
  });

  const titleOf = card => card.querySelector('.item-info-title a')?.textContent.trim() ?? '';

  const toggleDislike = async card => {
    await ready;
    const id = card.dataset.id;
    const disliked = { ...state.disliked };
    if (disliked[id]) delete disliked[id];
    else disliked[id] = { title: titleOf(card), markedAt: Date.now() };
    state.disliked = disliked;
    lens.schedule();
    await chrome.storage.local.set({ disliked });
  };

  const markViewed = async card => {
    await ready;
    const id = card.dataset.id;
    if (state.viewed[id]) return;
    state.viewed = { ...state.viewed, [id]: Date.now() };
    lens.schedule();
    await chrome.storage.local.set({ viewed: state.viewed });
  };

  const dislikeButton = card => {
    const title = card.querySelector('.item-info-title');
    if (!title) return null;
    let button = title.querySelector(':scope > .lens591-dislike');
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
    if (!state.loaded) return;
    for (const card of cards) {
      const id = card.dataset.id;
      const disliked = Boolean(state.disliked[id]);
      card.classList.toggle('lens591-disliked', disliked);
      const button = dislikeButton(card);
      if (button) button.textContent = disliked ? '取消不喜歡' : '不喜歡';
      lens.setBadge(card, 'viewed', state.viewed[id] ? '看過' : null);
    }
  });
})();
