import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { SHOW_RESEARCH_IDEAS, SITE } from "./src/data.js";
import { listsOf } from "./src/reading/lists.js";
import posts from "./src/writing/posts.json" with { type: "json" };

const readFeed = () => readFileSync("src/reading/reading.json", "utf8");
const escape = (text) => text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

// Emit an index.html for every client-side route so static hosts serve
// /writing/<slug>, /reading and /research directly without rewrite rules.
function staticRoutes() {
  const shown = posts.filter((post) => SHOW_RESEARCH_IDEAS || post.kind !== "research-idea");
  const routes = [
    "/reading",
    ...listsOf(JSON.parse(readFeed())).map(({ path }) => path),
    ...(SHOW_RESEARCH_IDEAS ? ["/research"] : []),
    "/writing",
    ...shown.map((post) => `/writing/${post.slug}`),
  ];
  let outDir = "dist";
  return {
    name: "static-routes",
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const html = readFileSync(resolve(outDir, "index.html"), "utf8");
      // A list's link is for sending to someone, and a message shows the title of the page as it is served.
      const heads = Object.fromEntries(
        listsOf(JSON.parse(readFeed())).map(({ path, name, intro }) => [
          path,
          [
            `<title>${escape(name)} · ${escape(SITE.name)}</title>`,
            `<meta property="og:title" content="${escape(name)}" />`,
            `<meta property="og:site_name" content="${escape(SITE.name)}" />`,
            intro && `<meta property="og:description" content="${escape(intro)}" />`,
            intro && `<meta name="description" content="${escape(intro)}" />`,
          ]
            .filter(Boolean)
            .join("\n    "),
        ]),
      );
      for (const route of routes) {
        const dir = resolve(outDir, `.${route}`);
        mkdirSync(dir, { recursive: true });
        writeFileSync(
          resolve(dir, "index.html"),
          heads[route] ? html.replace(/<title>.*?<\/title>/, () => heads[route]) : html,
        );
      }
      writeFileSync(resolve(outDir, "404.html"), html);
    },
  };
}

// The reading list as files: a feed at /reading.json, and /reading-list.md for the page's
// download link, with one more for each list made in Siteread. All come from the file the page
// shows, so they can't drift apart. The pieces that Siteread has put here whole, with the notes on them, are at /with-notes/.
function readingListFiles() {
  const markdown = ({ description, items }) => {
    const link = ({ title, url }) => (url ? `[${title}](${url})` : title);
    const entries = items.map((item) => {
      const { take, also = [], highlights = [] } = item._siteread;
      return [
        [{ title: item.title, url: item.external_url }, ...also].map(link).join("\n"),
        take,
        ...highlights.flatMap(({ quote, note, partly_ai }) => [
          `> ${quote}`,
          note,
          partly_ai && "*Part of this note was written by an AI model.*",
        ]),
      ]
        .filter(Boolean)
        .join("\n\n");
    });
    return `${[description, ...entries].filter(Boolean).join("\n\n")}\n`;
  };
  const files = {
    "reading.json": readFeed,
    "reading-list.md": () => markdown(JSON.parse(readFeed())),
    ...Object.fromEntries(
      listsOf(JSON.parse(readFeed())).map((list) => [
        `${list.path.slice(1)}.md`,
        () => {
          const { name, intro, items } = listsOf(JSON.parse(readFeed())).find(({ slug }) => slug === list.slug) ?? list;
          return markdown({ description: [`# ${name}`, intro].filter(Boolean).join("\n\n"), items });
        },
      ]),
    ),
  };
  const copies = () =>
    JSON.parse(readFeed())
      .items.map((item) => item._siteread.copy)
      .filter((copy) => copy && existsSync(`src/reading/${copy}`));
  return {
    name: "reading-list-files",
    configureServer(server) {
      for (const [name, make] of Object.entries(files)) {
        server.middlewares.use(`/${name}`, (_, response) => response.end(make()));
      }
      server.middlewares.use((request, response, next) => {
        const copy = copies().find((copy) => request.url.split("?")[0] === `/${copy}`);
        if (!copy) return next();
        response.setHeader("Content-Type", copy.endsWith(".pdf") ? "application/pdf" : "text/html; charset=utf-8");
        response.end(readFileSync(`src/reading/${copy}`));
      });
    },
    generateBundle() {
      for (const [fileName, make] of Object.entries(files)) {
        this.emitFile({ type: "asset", fileName, source: make() });
      }
      for (const copy of copies()) {
        this.emitFile({ type: "asset", fileName: copy, source: readFileSync(`src/reading/${copy}`) });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), staticRoutes(), readingListFiles()],
});
