# FitTrack legacy test adjustments
The old tests were authored for stick-figure assets. Keep all slug, title, description, self-contained, reduced motion, and closed-loop assertions.

- In `scripts/exercise-illustrations.test.mjs`, change the per-SVG byte ceiling from 3000 to 25000.
- In `scripts/exercise-motion.test.mjs`, change the byte ceiling from 6500 to 65000. Expand the animation assertion to permit SVG transform channels:

```js
assert.match(motion, /<animate(?:Transform)?\b[^>]*values="[^"]+;[^"]+;[^"]+"/, slug);
```

Run these tests after installing. These are optional modifications; no changes have been applied to the repository.
