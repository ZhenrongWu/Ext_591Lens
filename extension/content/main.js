(() => {
  const CARD_SELECTOR = '.list-wrapper .item[data-id]';
  const { features } = globalThis.Lens591;

  let scheduled = false;
  let observer;

  const watch = () => observer.observe(document.body, { childList: true, subtree: true });

  const refresh = () => {
    scheduled = false;
    const cards = [...document.querySelectorAll(CARD_SELECTOR)];
    observer.disconnect();
    try {
      for (const feature of features) feature(cards);
    } finally {
      watch();
    }
  };

  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(refresh);
  };

  observer = new MutationObserver(schedule);
  watch();
  schedule();
})();
