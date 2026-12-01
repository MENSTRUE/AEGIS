import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
test("sidebar uses theme tokens rather than fixed dark colors", () => {
  const sidebar = css.match(/\.sidebar\s*\{([^}]+)\}/)?.[1] ?? "";
  assert.match(sidebar, /background:\s*var\(--surface\)/);
  assert.match(sidebar, /color:\s*var\(--text\)/);
});
test("panel search uses one aligned control without nested borders", () => {
  assert.match(css, /\.v2-panel \.search-field\s*\{[^}]*display:\s*flex/);
  assert.match(css, /\.v2-panel \.search-field input\s*\{[^}]*border:\s*0/);
});
test("scenario grid can shrink below 340 pixels and card actions align", () => {
  assert.match(css, /\.scenario-grid\s*\{[^}]*minmax\(min\(100%, 300px\), 1fr\)/);
  assert.match(css, /\.sc-footer\s*\{[^}]*margin-top:\s*auto/);
});
test("global stylesheet contains only one application shell", () => {
  assert.equal([...css.matchAll(/^\.app-shell\s*\{/gm)].length, 1);
});
