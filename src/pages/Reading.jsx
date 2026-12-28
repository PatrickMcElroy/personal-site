import { useId, useState } from "react";
import Masthead from "../Masthead";
import { navigate, useTitle } from "../router";
import { SITE } from "../data";
// Written by Siteread (File ▸ Publish…). A JSON Feed, also served at /reading.json.
import feed from "../reading/reading.json";
import { listsOf } from "../reading/lists";

const LISTS = listsOf(feed);

// Siteread makes this HTML from a short list of tags, with all text escaped.
const openLinksInNewTab = (html) =>
  html.replaceAll("<a href=", '<a target="_blank" rel="noreferrer" href=');

const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

// What I say about the piece as a whole comes first; the notes start at the first highlight's quote.
const split = ({ content_html: html, _siteread: { highlights = [] } }) => {
  const start = highlights.length ? html.indexOf(`<blockquote><p>${escape(highlights[0].quote)}`) : -1;
  return start < 0 ? { take: html, notes: "" } : { take: html.slice(0, start), notes: html.slice(start) };
};

const count = (number, noun) => `${number} ${noun}${number === 1 ? "" : "s"}`;

const notesLabel = (highlights) => {
  const notes = highlights.filter(({ note }) => note).length;
  return notes ? count(notes, "note") : count(highlights.length, "highlight");
};

const Body = ({ html, ...props }) => (
  <div className="reading-list-body" dangerouslySetInnerHTML={{ __html: openLinksInNewTab(html) }} {...props} />
);

function Notes({ item, html }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  // The whole piece with the notes in it, for the few that can be copied here: "with-notes/….html".
  const { copy, highlights } = item._siteread;
  return (
    <>
      <div className="reading-list-actions">
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {notesLabel(highlights)}
        </button>
        {copy && (
          <a href={`/${copy}`} target="_blank" rel="noreferrer">
            Read with my notes
          </a>
        )}
      </div>
      <Body id={id} hidden={!open} html={html} />
    </>
  );
}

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

export default function Reading({ slug }) {
  const list = LISTS.find((each) => each.slug === slug);
  const title = list?.name ?? "Reading list";
  const subtitle = list ? list.intro : feed.description;
  useTitle(`${title} · ${SITE.name}`);
  const [sort, setSort] = useState("ranking");
  const { day, note } = SORTS[sort];

  return (
    <div className="page">
      <Masthead />
      <article className="post">
        <header className="post-head">
          <div className="entry-meta">
            <span>{list ? "Reading list" : "Reading"}</span>
          </div>
          <h1 className="post-title">{title}</h1>
          {subtitle && <p className="post-subtitle">{subtitle}</p>}
          {LISTS.length > 0 && (
            <select
              className="reading-list-choice"
              aria-label="List"
              value={list?.path ?? "/reading"}
              onChange={(event) => navigate(event.target.value)}
            >
              <option value="/reading">All</option>
              {LISTS.map(({ path, name }) => (
                <option key={path} value={path}>
                  {name}
                </option>
              ))}
            </select>
          )}
          <div className="reading-list-sort" role="group" aria-label="Sort by">
            {Object.entries(SORTS).map(([key, { label }]) => (
              <button key={key} type="button" aria-pressed={key === sort} onClick={() => setSort(key)}>
                {label}
              </button>
            ))}
          </div>
        </header>
        <ol className="reading-list">
          {sorted(list?.items ?? feed.items, SORTS[sort]).map((item) => {
            const { also = [], site } = item._siteread;
            const { take, notes } = split(item);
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
                {take && <Body html={take} />}
                {notes && <Notes item={item} html={notes} />}
              </li>
            );
          })}
        </ol>
        <footer className="post-foot">
          <p>
            <a
              href={list ? `${list.path}.md` : "/reading-list.md"}
              download={`patrick-mcelroy-${list?.slug ?? "reading-list"}.md`}
            >
              Download as markdown
            </a>
          </p>
        </footer>
      </article>
    </div>
  );
}
