import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const landing = new URL("../client/public/assets/landing/", import.meta.url);
const studies = new URL("../client/public/assets/exercise-studies/", import.meta.url);

test("standalone landing gradients use SVG attributes and anatomy highlights have no activation scores", async () => {
  const files = (await readdir(landing)).filter((file) => file.endsWith(".svg"));
  for (const file of files) {
    const svg = await readFile(new URL(file, landing), "utf8");
    assert.doesNotMatch(svg, /\s(?:stopColor|stopOpacity)=/, file);
    for (const [stop] of svg.matchAll(/<stop\b[^>]*>/g)) {
      assert.match(stop, /\sstop-color=/, file);
    }
    if (file.startsWith("anatomy-")) {
      assert.match(svg, /<title\b/, file);
      assert.match(svg, /<desc\b/, file);
      assert.doesNotMatch(svg, /<text\b[^>]*>[^<]*\d+%/, file);
    }
  }
});

test("reduced-motion studies display the opening pose without animation", async () => {
  const files = (await readdir(studies)).filter((file) => file.endsWith(".svg"));
  for (const file of files) {
    const svg = await readFile(new URL(file, studies), "utf8");
    assert.match(svg, /@media\(prefers-reduced-motion:reduce\)\{\.study-motion\{display:none\}\.study-still\{display:inline\}\}/, file);
    const animated = svg.match(/<g class="study-motion">([\s\S]*?)<\/g>/)?.[1];
    const still = svg.match(/<g class="study-still">([\s\S]*?)<\/g>/)?.[1];
    assert.ok(animated && still, file);
    assert.doesNotMatch(still, /<animate\b/, file);
    const primitives = (group) => Array.from(group.matchAll(/<(?:path|circle)\b[^>]*>/g), ([shape]) =>
      shape.replace(/\/?\s*>$/, "")
    );
    assert.deepEqual(primitives(animated), primitives(still), file);
  }
});
