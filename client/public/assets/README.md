# FitTrack Motion Avatar Pack

**32 animated SVGs + 32 static SVGs**, matched to the exact active catalog slugs in the FitTrack repository. Original stylized 2.5D vector art, with self-contained gradient shading, jointed anatomy, full equipment, and native SMIL loops. No fonts, raster image dependencies, scripts, or third-party artwork inside the SVGs.

## Preview
Extract the ZIP and open `preview.html` in a modern desktop browser. Click Play motion on each card to see the loop, or use Play visible and Pause all.

## Drop-in installation
1. Make a Git branch and back up existing files.
2. From this pack, copy the **contents** of `client/public/assets/exercise-motion/` over the same path in your FitTrack repository.
3. Copy the **contents** of `client/public/assets/exercise-illustrations/` over the same path in your repository.
4. Rebuild/restart the client and refresh the browser cache. Existing slug-based URLs and viewBox are preserved.

FitTrack's existing ExerciseArt.jsx intentionally plays motion only in the exercise detail screen, after the Play movement button is pressed; the catalog uses static illustrations. No component changes are needed to use these assets with that existing behavior. Some exercises may show an approved reference image or 3D viewer where the app selects those instead. If you want animations in catalog cards too, make a separate UI change and consider playback performance, visibility, controls and reduced-motion preferences.

## Automated checks and existing test rules
The original repository's tests in scripts/exercise-illustrations.test.mjs and scripts/exercise-motion.test.mjs use legacy size caps (3,000 and 6,500 bytes) for stick figures. These richer assets exceed those limits intentionally. Also, some animations use only animateTransform channels rather than path morphs, which the legacy test does not accept. Consult the optional test adjustment notes before running those scripts. Do not rerun the old exercise illustration generator over the new assets unless you intend to restore the legacy artwork.

## Validation
- 32 exact catalog slugs in each directory; 64 unique SVG files.
- XML parsed for all 64 SVGs; each includes accessible title and description, existing 240 × 156 viewBox, and no external image/script dependencies.
- Motion channels use continuous, sampled closed loops with matching start/end values; static fallback supports prefers-reduced-motion.
- Key poses rendered via Inkscape and visually inspected. Live Chromium playback could not be tested in the authoring environment because the browser executable was unavailable; verify Play/Pause in your own running app.
- File-level SHA-256 hashes and animation channel counts are in manifest.json.

## Important
Artwork is a stylized original vector interpretation, not an identical copy of the supplied 3D reference and not a rigged 3D model, GIF, or medically/clinically reviewed exercise demonstration. Have the motions reviewed by a qualified exercise professional before presenting them as form instruction. The pack is designed for animation preview and UI integration; it does not edit your GitHub repository.
