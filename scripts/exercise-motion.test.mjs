import { gzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { exerciseSeed } from "../server/src/catalog/exerciseSeed.js";

test("every catalog movement study is a dedicated self-contained SVG with a stationary reduced-motion view", async () => {
  const directory = new URL("../client/public/assets/exercise-motion/", import.meta.url);
  assert.deepEqual(
    (await readdir(directory)).sort(),
    exerciseSeed.map(({ slug }) => `${slug}.svg`).sort(),
  );
  const studies = new Set();
  for (const { slug, name } of exerciseSeed) {
    const svg = await readFile(new URL(`${slug}.svg`, directory), "utf8");
    const [, motion] = svg.match(/<g class="motion">([\s\S]+?)<g class="still">/) ?? [];
    assert.ok(motion && !studies.has(motion), slug);
    studies.add(motion);
    assert.ok(/<animate(?:Transform)?\b[^>]*attributeName="(?:d|transform)"[^>]*values="[^"]+;[^"]+;[^"]+"/.test(motion), `${slug}: animated path or transform required`);
    for (const [, values] of motion.matchAll(/<animate(?:Transform)?\b[^>]*values="([^"]+)"/g)) {
      const poses = values.split(";");
      assert.equal(poses.at(0), poses.at(-1), slug);
      assert.ok(new Set(poses).size > 1, slug);
    }
    assert.ok(svg.includes(`<title id="title">${name} movement study</title>`), slug);
    assert.match(svg, /Unreviewed concept art\./, slug);
    assert.match(svg, /prefers-reduced-motion:reduce.*\.motion\{display:none\}.*\.still\{display:inline\}/, slug);
    assert.doesNotMatch(svg.split('<g class="still">')[1], /<animate(?:Transform)?\b/, slug);
    assert.doesNotMatch(svg, /<(?:script|foreignObject|image)\b|\bhref=|@import/i, slug);
    // Preserve detailed artwork while enforcing source and compressed transfer budgets.
    assert.ok(Buffer.byteLength(svg) < 56320, slug + ": raw SVG budget");
    assert.ok(gzipSync(svg).byteLength < 8192, slug + ": compressed SVG budget");
  }
});
