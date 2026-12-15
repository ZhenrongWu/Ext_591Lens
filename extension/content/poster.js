(() => {
  const ROLES = [
    { prefix: '屋主', variant: 'owner' },
    { prefix: '代理人', variant: 'proxy' },
    { prefix: '仲介', variant: 'agent' },
  ];

  const posterOf = card => card.querySelector('.role-name > span')?.textContent.trim() ?? '';

  globalThis.Lens591.features.push(cards => {
    for (const card of cards) {
      const role = ROLES.find(({ prefix }) => posterOf(card).startsWith(prefix));
      globalThis.Lens591.setBadge(card, 'poster', role?.prefix, role?.variant);
    }
  });
})();
