import { useState } from "react";
import Masthead from "../Masthead";
import { useTitle } from "../router";
import { SITE } from "../data";
// Written by Siteread (File ▸ Publish…). A JSON Feed, also served at /reading.json.
import feed from "../reading/reading.json";

const READING_LIST_URL = "/reading-list.md";

// Siteread makes this HTML from a short list of tags, with all text escaped.
const openLinksInNewTab = (html) =>
  html.replaceAll("<a href=", '<a target="_blank" rel="noreferrer" href=');

// "2025-12-29", or "2024-10" for a piece that only gives its month.
const formatDay = (day) =>
  new Date(`${day.length === 7 ? `${day}-01` : day.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    ...(day.length === 7 ? {} : { day: "numeric" }),
  });

// The file is in ranked order. A piece with no read date counts from the day it went on the list.
const SORTS = {
  ranking: { label: "My ranking" },
  read: {
    label: "Recently read",
    day: (item) => item._siteread.read ?? item.date_published,
    note: (item) => (item._siteread.read ? "Read" : "Added"),
  },
  published: {
    label: "Date published",
    day: (item) => item._siteread.written,
    note: () => "Published",
  },
};

// Newest first; pieces with no date go last, and ties stay in ranked order.
const sorted = (items, { day }) =>
  day ? [...items].sort((a, b) => (day(b) ?? "").localeCompare(day(a) ?? "")) : items;

export default function Reading() {
  useTitle(`Reading list · ${SITE.name}`);
  const [sort, setSort] = useState("ranking");
  const { day, note } = SORTS[sort];

  return (
    <div className="page">
      <Masthead />
      <article className="post">
        <header className="post-head">
          <div className="entry-meta">
            <span>Reading</span>
          </div>
          <h1 className="post-title">Reading list</h1>
          <p className="post-subtitle">{feed.description}</p>
          <div className="reading-list-sort" role="group" aria-label="Sort by">
            {Object.entries(SORTS).map(([key, { label }]) => (
              <button key={key} type="button" aria-pressed={key === sort} onClick={() => setSort(key)}>
                {label}
              </button>
            ))}
          </div>
        </header>
        <ol className="reading-list">
          {sorted(feed.items, SORTS[sort]).map((item) => {
            const { also = [], site } = item._siteread;
            const date = day?.(item);
            const from = [item.authors?.[0]?.name, site, date && `${note(item)} ${formatDay(date)}`]
              .filter(Boolean)
              .join(" · ");
            return (
              <li key={item.id} className="reading-list-entry">
                <div className="reading-list-titles">
                  {[{ title: item.title, url: item.external_url }, ...also].map((link) =>
                    // A PDF of Patrick's own may have nowhere to link to.
                    link.url ? (
                      <a key={link.url} href={link.url} target="_blank" rel="noreferrer">
                        {link.title}
                      </a>
                    ) : (
                      <span key={link.title}>{link.title}</span>
                    ),
                  )}
                </div>
                {from && <div className="entry-meta">{from}</div>}
                <div
                  className="reading-list-body"
                  dangerouslySetInnerHTML={{ __html: openLinksInNewTab(item.content_html) }}
                />
              </li>
            );
          })}
        </ol>
        <footer className="post-foot">
          <p>
            <a href={READING_LIST_URL} download="patrick-mcelroy-reading-list.md">
              Download as markdown
            </a>
          </p>
        </footer>
      </article>
    </div>
  );
}
