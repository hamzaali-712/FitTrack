import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { exerciseSeed } from "../server/src/catalog/exerciseSeed.js";

const illustrations = new URL("../client/public/assets/exercise-illustrations/", import.meta.url);
const descriptions = JSON.parse(await readFile(
  new URL("../client/src/data/exerciseIllustrations.json", import.meta.url), "utf8",
));

test("each seeded exercise has one dedicated illustration and one descriptive alternative", async () => {
  const slugs = exerciseSeed.map(({ slug }) => slug).sort();
  assert.equal(slugs.length, 32);
  assert.deepEqual(Object.keys(descriptions).sort(), slugs);
  assert.deepEqual(
    (await readdir(illustrations)).filter((file) => file.endsWith(".svg")).sort(),
    slugs.map((slug) => `${slug}.svg`),
  );
  assert.equal(new Set(Object.values(descriptions)).size, slugs.length);

  const drawings = new Set();
  for (const { slug, name } of exerciseSeed) {
    const svg = await readFile(new URL(`${slug}.svg`, illustrations), "utf8");
    assert.ok(!drawings.has(svg.split("</style>")[1]), `Duplicate drawing: ${slug}`);
    drawings.add(svg.split("</style>")[1]);
    assert.ok(svg.includes(`<title id="title">${name} concept illustration</title>`), slug);
    assert.ok(svg.includes(`<desc id="description">${descriptions[slug]} Unreviewed concept art.</desc>`), slug);
    assert.match(descriptions[slug], /\S.{20,}/, slug);
  }
});

test("catalog SVGs are static, self-contained, lightweight, and consistently framed", async () => {
  for (const { slug } of exerciseSeed) {
    const svg = await readFile(new URL(`${slug}.svg`, illustrations), "utf8");
    assert.match(svg, /viewBox="0 0 240 156" role="img" aria-labelledby="title description"/, slug);
    assert.doesNotMatch(svg, /<(?:animate\w*|set|script|foreignObject|image)\b|\b(?:xlink:)?href\s*=|@import|@keyframes/i, slug);
    // Preserve detailed artwork while enforcing source and compressed transfer budgets.
    assert.ok(Buffer.byteLength(svg) < 20480, slug + ": raw SVG budget");
    assert.ok(gzipSync(svg).byteLength < 4096, slug + ": compressed SVG budget");
  }
});
