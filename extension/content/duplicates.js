(() => {
  const lens = globalThis.Lens591;
  const RENT_TOLERANCE = 0.05;
  const ROLE_RANK = [
    ['屋主', 0],
    ['代理人', 1],
    ['仲介', 2],
  ];

  const text = (root, selector) => root.querySelector(selector)?.textContent.trim() ?? '';
  const number = value => Number(value.replace(/[^\d.]/g, ''));

  const readListing = (card, order) => {
    const [kindRow, placeRow] = card.querySelectorAll('.item-info-txt');
    const rows = [...(kindRow?.querySelectorAll(':scope > span') ?? [])].map(span => span.textContent.trim());
    const area = rows.find(value => /坪$/.test(value));
    const floor = rows.find(value => /\//.test(value));
    const address = [...(placeRow?.querySelectorAll(':scope > span') ?? [])]
      .filter(span => !span.querySelector('a'))
      .map(span => span.textContent.trim())
      .at(-1);
    const community = text(placeRow ?? card, ':scope > span > a');
    const rent = number(text(card, '.item-info-price strong'));
    const poster = text(card, '.role-name > span');
    const rank = ROLE_RANK.find(([prefix]) => poster.startsWith(prefix))?.[1] ?? ROLE_RANK.length;
    if (!area || !floor || !address || !rent) return null;
    return { card, order, area: number(area), floor, address, community, rent, rank };
  };

  const sameHouse = (a, b) =>
    a.floor === b.floor &&
    a.area === b.area &&
    (a.community && b.community ? a.community === b.community : a.address === b.address);

  const houses = listings => {
    const parent = listings.map((_, i) => i);
    const root = i => (parent[i] === i ? i : (parent[i] = root(parent[i])));
    listings.forEach((a, i) =>
      listings.slice(i + 1).forEach((b, offset) => {
        if (sameHouse(a, b)) parent[root(i + 1 + offset)] = root(i);
      }),
    );
    const groups = new Map();
    listings.forEach((listing, i) => groups.set(root(i), [...(groups.get(root(i)) ?? []), listing]));
    return [...groups.values()];
  };

  const byRent = house => {
    const sorted = [...house].sort((a, b) => a.rent - b.rent || a.order - b.order);
    const groups = [];
    for (const listing of sorted) {
      const current = groups.at(-1);
      if (current && listing.rent <= current[0].rent * (1 + RENT_TOLERANCE)) current.push(listing);
      else groups.push([listing]);
    }
    return groups;
  };

  const keeperOf = group =>
    [...group].sort((a, b) => a.rank - b.rank || a.rent - b.rent || a.order - b.order)[0];

  const findDuplicates = cards => {
    const listings = cards.map(readListing).filter(Boolean);
    const duplicates = new Set();
    for (const house of houses(listings)) {
      for (const group of byRent(house)) {
        const keeper = keeperOf(group);
        for (const listing of group) if (listing !== keeper) duplicates.add(listing.card);
      }
    }
    return duplicates;
  };

  lens.features.push(cards => {
    const duplicates = lens.settings.duplicates ? findDuplicates(cards) : new Set();
    for (const card of cards) {
      const duplicate = duplicates.has(card);
      if (duplicate) lens.hide(card, 'duplicate');
      lens.setBadge(card, 'duplicate', duplicate ? '重複' : null);
    }
  });
})();
