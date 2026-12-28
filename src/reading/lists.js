// The lists made in Siteread, as reading.json has them: each has a page at /reading/<slug>.
// Used by the page and by the build, so it has no imports. One with nothing in it isn't shown.
export const listsOf = (feed) =>
  (feed._siteread?.lists ?? [])
    .map((list) => ({
      ...list,
      path: `/reading/${list.slug}`,
      items: feed.items.filter((item) => item.tags?.includes(list.name)),
    }))
    .filter((list) => list.items.length > 0);
