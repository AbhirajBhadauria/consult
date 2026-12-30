import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import assert from "node:assert/strict";

const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
try {
  const { default: MatchingPage } = await server.ssrLoadModule("/src/pages/MatchingPage.tsx");
  const { default: MatchedQuestions } = await server.ssrLoadModule("/src/components/MatchedQuestions.tsx");
  const { default: BottomNav } = await server.ssrLoadModule("/src/components/BottomNav.tsx");
  const render = (child) => renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: ["/matching"] }, child));
  const discover = render(React.createElement(React.Fragment, null, React.createElement(MatchingPage), React.createElement(BottomNav)));
  const header = discover.match(/<header[\s\S]*?<\/header>/)[0];
  assert.match(header, /consult/);
  assert.match(header, /Ask question/);
  assert.doesNotMatch(header, />Community<|>Recommended<|>Library</);
  for (const label of ["Relevant", "Most Discussed", "Latest", "To Answer", "Like You", "Search discussions...", "Home", "Discover", "Library", "Profile"]) {
    assert.ok(discover.includes(label), "Missing " + label);
  }
  assert.doesNotMatch(discover, />For you<|>Unanswered<\/button>/);
  for (const feed of ["to_answer", "like_you"]) {
    const home = render(React.createElement(MatchedQuestions, { feed }));
    assert.match(home, />For you<\/button>/);
    assert.doesNotMatch(home, />Relevant<\/button>|>Most Discussed<\/button>|>Latest<\/button>/);
  }
  console.log("PASS: Discover filters, both feed modes, minimal header, bottom nav and Home For you");
} finally {
  await server.close();
}
