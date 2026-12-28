function normalize(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase()
    .trim();
}

/**
 * Every whitespace-separated term must appear somewhere in the game's
 * searchable fields. This makes "mama 聚会" work without special casing.
 *
 * @param {{ title?: string, description?: string, category?: string, tags?: string[], keywords?: string[] }} game
 * @param {string} query
 */
export function gameMatchesQuery(game, query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;

  const haystack = normalize(
    [
      game.title,
      game.description,
      game.category,
      ...(game.tags ?? []),
      ...(game.keywords ?? []),
    ].join(' '),
  );

  return terms.every((term) => haystack.includes(term));
}

/**
 * @template T
 * @param {T[]} games
 * @param {string} query
 * @returns {T[]}
 */
export function filterGames(games, query) {
  return games.filter((game) => gameMatchesQuery(game, query));
}

export { normalize as normalizeQuery };
