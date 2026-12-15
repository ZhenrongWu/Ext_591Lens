(() => {
  const lens = globalThis.Lens591;
  const REASONS = [
    { key: 'duplicate', label: '重複物件' },
    { key: 'disliked', label: '不喜歡的物件' },
  ];
  const priority = key => REASONS.findIndex(reason => reason.key === key);

  let hidden = new Map();
  let showAll = false;

  lens.hide = (card, reason) => {
    const current = hidden.get(card);
    if (current === undefined || priority(reason) < priority(current)) hidden.set(card, reason);
  };

  lens.beginHiding = () => {
    hidden = new Map();
  };

  const anchorOf = cards => cards[0]?.closest('.list-wrapper')?.querySelector('main .list-sort') ?? null;

  const renderNotice = cards => {
    const existing = document.querySelector('.lens591-notice');
    const parts = REASONS.map(({ key, label }) => {
      const count = [...hidden.values()].filter(reason => reason === key).length;
      return count ? `${count} 筆${label}` : null;
    }).filter(Boolean);
    if (!parts.length) {
      showAll = false;
      existing?.remove();
      return;
    }
    const anchor = anchorOf(cards);
    if (!anchor) return;
    const notice = existing ?? document.createElement('div');
    if (!existing) {
      notice.className = 'lens591-notice';
      notice.setAttribute('role', 'status');
      notice.setAttribute('aria-label', '591Lens');
      const button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', () => {
        showAll = !showAll;
        lens.schedule();
      });
      notice.append(document.createElement('span'), button);
    }
    if (notice.previousElementSibling !== anchor) anchor.after(notice);
    notice.firstElementChild.textContent = `${showAll ? '已顯示' : '已隱藏'} ${parts.join('、')}`;
    notice.lastElementChild.textContent = showAll ? '重新隱藏' : '顯示全部';
  };

  lens.finishHiding = cards => {
    for (const card of cards) card.classList.toggle('lens591-hidden', hidden.has(card) && !showAll);
    renderNotice(cards);
  };
})();
