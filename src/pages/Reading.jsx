import Masthead from "../Masthead";
import { useTitle } from "../router";
import { SITE } from "../data";
// Written by Siteread (File ▸ Publish…). A JSON Feed, also served at /reading.json.
import feed from "../reading/reading.json";

const READING_LIST_URL = "/reading-list.md";

// Siteread makes this HTML from a short list of tags, with all text escaped.
const openLinksInNewTab = (html) =>
  html.replaceAll("<a href=", '<a target="_blank" rel="noreferrer" href=');

export default function Reading() {
  useTitle(`Reading list · ${SITE.name}`);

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
        </header>
        <ol className="reading-list">
          {feed.items.map((item) => {
            const { also = [], site } = item._siteread;
            const from = [item.authors?.[0]?.name, site].filter(Boolean).join(" · ");
            return (
              <li key={item.id} className="reading-list-entry">
                <div className="reading-list-titles">
                  {[{ title: item.title, url: item.external_url }, ...also].map((link) => (
                    <a key={link.url} href={link.url} target="_blank" rel="noreferrer">
                      {link.title}
                    </a>
                  ))}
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
