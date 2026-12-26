# FitTrack anatomy avatars

Four original static anatomy SVGs designed for the current FitTrack landing page and anatomy preview.

## Install
In your existing FitTrack Git checkout, replace these two files with their exact matching names from this package:
- client/public/assets/landing/anatomy-male.svg
- client/public/assets/landing/anatomy-female.svg

They retain the existing 360 × 620 viewBox and filenames. The original app should display the new front views without a component change. Reload the client with cache cleared if necessary.

The optional rear views are anatomy-male-back.svg and anatomy-female-back.svg. Copy those if you later want a front/back toggle; the current FitTrack interface does not automatically render them.

Open preview.html to see all four images locally.

## Design
- Shaded, original 2.5D vector athlete models, with anatomically illustrative muscle groups in a fitted anatomy suit.
- Male anterior: chest, upper arms and quadriceps highlighted.
- Female anterior: shoulders, core and quadriceps highlighted.
- Rear models: back morphology and gluteal regions. The female posterior glutes are highlighted for anatomical clarity. A glute label is deliberately not placed on the front view.
- Self-contained editable SVGs; no raster or network dependencies.

All four SVGs parse as valid XML and were visually inspected after rendering. They are static artwork, not a clinically reviewed anatomy atlas or actual 3D model. No GitHub files were changed.
