import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import assert from "node:assert/strict";

// Render screen components without making API requests or creating real seller data.
// This does not replace an interactive browser / production acceptance test.
globalThis.window = {
  matchMedia: () => ({ matches: false }),
  location: { href: "http://localhost:5173/" },
};
globalThis.localStorage = {
  getItem: () => null, setItem: () => {}, removeItem: () => {},
};
const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
});
try {
  const community = await server.ssrLoadModule("/src/ui/Community.tsx");
  const auth = await server.ssrLoadModule("/src/ui/Auth.tsx");
  const design = await server.ssrLoadModule("/src/ui/design.tsx");
  const profile = await server.ssrLoadModule("/src/ui/Profile.tsx");
  const ask = await server.ssrLoadModule("/src/ui/Ask.tsx");
  const voice = await server.ssrLoadModule("/src/components/VoiceDictation.tsx");
  const notices = await server.ssrLoadModule("/src/ui/Notifications.tsx");
  const admin = await server.ssrLoadModule("/src/ui/Admin.tsx");
  const render = (component, props = {}) => renderToStaticMarkup(
    React.createElement(MemoryRouter, null, React.createElement(component, props))
  );

  const tests = [
    [community.Landing, {}, "Better answers."],
    [auth.Login, {}, "Welcome back"],
    [auth.EmailFlow, {}, "Send verification code"],
    [auth.EmailFlow, { recovery: true }, "Reset your password"],
    [community.Home, {}, "All questions"],
    [community.Home, { matching: true }, "Questions for you"],
    [community.Library, {}, "Search library"],
    [community.Library, { publicView: true }, "Public knowledge library"],
    [ask.default, {}, "Write your question"],
    [ask.default, {}, "Voice language"],
    [voice.default, { onTranscript() {} }, "Voice typing is unavailable"],
    [profile.Onboarding, {}, "Tell us about your business"],
    [profile.Profile, {}, "My profile"],
    [notices.default, {}, "Notifications"],
    [community.Playbooks, {}, "Generate playbook"],
    [admin.default, {}, "Administrator access required"],
    [design.QuestionCard, { question: { id: "test", title: "Sample question", status: "open", description: "Example description" } }, "Sample question"],
  ];
  for (const [Component, props, expected] of tests) {
    assert.ok(render(Component, props).includes(expected), "Missing " + expected);
    console.log("PASS: " + expected);
  }
  globalThis.window.SpeechRecognition = class {};
  const supported = render(voice.default, { onTranscript() {} });
  assert.ok(supported.includes("English (India)") && supported.includes("Hindi (India)"));
  assert.ok(!supported.includes("Voice typing is unavailable"));
  console.log("PASS: supported browser voice control");
  console.log(`Passed ${tests.length + 1} screen-render checks.`);
} finally {
  await server.close();
}
