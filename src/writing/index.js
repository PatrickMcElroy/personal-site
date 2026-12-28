import { SHOW_RESEARCH_IDEAS } from "../data";
import posts from "./posts.json";

const bodies = import.meta.glob("./*.html", { query: "?raw", import: "default", eager: true });

export const POSTS = posts
  .filter((post) => SHOW_RESEARCH_IDEAS || post.kind !== "research-idea")
  .map((post) => ({
    ...post,
    html: bodies[`./${post.slug}.html`] ?? "",
  }));

export const PUBLISHED = POSTS.filter((post) => !post.draft);

export const RESEARCH_IDEAS = POSTS.filter((post) => post.kind === "research-idea");

export function findPost(slug) {
  return POSTS.find((post) => post.slug === slug) ?? null;
}

const KIND_LABELS = { "research-idea": "Research idea" };

export function kindLabel(post) {
  return KIND_LABELS[post.kind] ?? "Writing";
}
