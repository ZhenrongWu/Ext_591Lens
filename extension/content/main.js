(() => {
  const CARD_SELECTOR = '.list-wrapper .item[data-id]';
  const lens = globalThis.Lens591;

  let scheduled = false;
  let observer;

  const watch = () => observer.observe(document.body, { childList: true, subtree: true });

  const refresh = () => {
    scheduled = false;
    const cards = [...document.querySelectorAll(CARD_SELECTOR)];
    observer.disconnect();
    try {
      for (const card of cards) lens.badges(card);
      lens.beginHiding();
      for (const feature of lens.features) feature(cards);
      lens.finishHiding(cards);
    } finally {
      watch();
    }
  };

  lens.schedule = () => {
    if (scheduled) return;
    scheduled = true;
    if (document.hidden) setTimeout(refresh, 0);
    else requestAnimationFrame(refresh);
  };

  observer = new MutationObserver(lens.schedule);
  Promise.all(lens.loading).then(() => {
    watch();
    lens.schedule();
  });
})();
