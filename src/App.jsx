import Home from "./pages/Home";
import Post from "./pages/Post";
import Reading from "./pages/Reading";
import ResearchIdeas from "./pages/ResearchIdeas";
import Writing from "./pages/Writing";
import { SHOW_RESEARCH_IDEAS } from "./data";
import { usePath } from "./router";
import { findPost } from "./writing";

export default function App() {
  const path = usePath();

  // One component for all of the lists, so switching keeps the sort. A list that is gone shows everything.
  const readingMatch = path.match(/^\/reading(?:\/([^/]+))?$/);
  if (readingMatch) return <Reading slug={readingMatch[1]} />;
  if (path === "/writing") return <Writing />;
  if (SHOW_RESEARCH_IDEAS && path === "/research") return <ResearchIdeas />;

  const postMatch = path.match(/^\/writing\/([^/]+)$/);
  if (postMatch) {
    const post = findPost(postMatch[1]);
    if (post) return <Post post={post} />;
  }

  return <Home />;
}
