# FitTrack — Media Asset Provenance and Animation Review Register

> **Project:** FitTrack · **Version:** FP-04 pre-deployment review · **Updated:** 2026-12-15
>
> **Status:** Bundled asset inventory, documented license evidence, and technical verification. Independent rights and movement approvals remain pending.
>
> **Constraints:** 2 developers · 8-week delivery window · MongoDB, Express.js, React.js, Node.js (MERN) · responsive web app.  


> **Important:** No 3D asset is approved for the P0 release. One pinned OpenGym3D push-up package asset is bundled as an explicitly unreviewed illustrative preview; its package and source component license statements are recorded below, but the upstream rights chain and exercise movement have not been independently reviewed.

## 1. Publishing policy
Only items with `License checked = yes`, `Rig test = pass`, `Movement review = signed` and `Status = Approved` may be associated with client-visible `animationAvailable:true` and playable metadata. No source URL or title is proof by itself.

## 2. Candidate register template
| Registry ID | Exercise slug | Media type | Creator/source | License reference | SHA-256 | Rig ID | Clip name | Form reviewer | Outcome | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| ASSET-FT-001 | `push-up` | GLB + PNG poster | OpenGym3D pack, pinned commit `ea3a60130fdcfb3c4771e44d09f84ebab4ee9bae` | Pack states MIT. The registry and recipe identify CC0-1.0 build inputs. The copied export still needs a matching build record. | `71308ea9b76e1de0aa079c51314f1c9d6c2977f068664c4e8d0c001b8b3681fe` | MakeHuman default, 163 joints | `Human.rig`, 2.8 s, plus `Human` morph clip | Not assigned | GLB structure and browser playback verified | Illustrative candidate only |
| ASSET-TBD-001 | `barbell-bench-press` (candidate) | GLB + clip | **TBD** | **TBD** | **TBD** | **TBD** | **TBD** | **TBD** | Not reviewed | Candidate only |
| ASSET-TBD-002 | `barbell-squat` (candidate) | GLB + clip | **TBD** | **TBD** | **TBD** | **TBD** | **TBD** | **TBD** | Not reviewed | Candidate only |
| ASSET-TBD-003 | `plank` (candidate) | GLB + clip | **TBD** | **TBD** | **TBD** | **TBD** | **TBD** | **TBD** | Not reviewed | Candidate only |

## 3. Review checklist (per individual asset)
- [ ] Human model looks appropriate and the actual rig skeleton exists.
- [ ] Clip names/joint mappings/loop duration are extracted from the binary, not guessed.
- [ ] Source and license grant allow redistribution in our website/repository/demo format.
- [ ] Source creator, file hash and permitted usage recorded.
- [ ] Review confirms it represents the named movement at least as an **illustration**.
- [ ] Medical/exercise form claims carefully avoided or independently validated.
- [ ] Performance profile and mobile/WebGL fallback are tested.
- [ ] Accessible poster, text instructions, controls, status are included.
- [ ] Publishing decision signed/date stamped.

## 4. Example approval record format (empty, not executed)
```
Registry ID:
Exercise slug:
Model source URL:
Model creator:
License URI / version:
Rights verified by / date:
Original SHA-256:
Optimized SHA-256:
Asset version:
Rig ID:
Animation clip name and duration:
Reference movement instructions:
Reviewer qualification and review date:
Warnings / known limitations:
Playback/WebGL test evidence:
Performance bytes / hardware:
Approved for P0: NO (until signed)
```

The bundled candidate is served locally at `/assets/3d/push-up.v1.glb`; its source and license notices are preserved in `client/public/assets/3d/`. A parser confirmed one glTF skin with 163 joints, a 489-channel `Human.rig` animation with a 2.8-second time range, and a separate morph animation. These are structural checks, not movement or anatomy approval. The UI labels it unreviewed and does not expose it as verified exercise media through the API.

## 5. FP-03 inventory and license evidence

| Assets | Count and use | Provenance and review status |
|---|---|---|
| `landing/anatomy-male.svg`, `landing/anatomy-female.svg` | Two static illustrations on the landing hero. The male artwork also appears in the anatomy preview. | Simplified FitTrack vector interpretations credited to Open Anatomy 3D. The artwork and credits identify a static reference pose. Independent source-rights review remains open. |
| `landing/feature-icon-1.svg` through `feature-icon-6.svg`, `landing/hero-pattern.svg` | Six decorative feature icons and one unreferenced motif. | First recorded in the FitTrack landing overhaul. The files carry no separate third-party source declaration. |
| `exercise-studies/*.svg` | 25 supplemental drawings and their manifest. During FP-03 none appeared in the catalog or viewer. | Original generated FitTrack geometry and keyframes. The pinned OpenGym3D listing supplies 24 exercise names. Kettlebell Swing is a repository draft. The files carry unreviewed concept-art labels. |
| `3d/push-up.v1.glb`, `3d/push-up.v1.png` | One 2,686,080-byte GLB and one 262,707-byte, 512 × 512 PNG on the authenticated Push-Up detail. | Pinned OpenGym3D pack candidate with separate `LICENSE.txt` and `ATTRIBUTION.txt`. The local poster SHA-256 is `7889ba967922482fd754a6ecb1698fbe5109b5fb8d4ffe1cc358bac45346618b`. |

**Landing evidence.** The Open Anatomy source at `c050aa7b1bc56ceed668199b01ea017341928d7b` names BodyParts3D 4.0, the HRA United Female reference organ set v1.10 and MakeHuman's hm08 assets. The BodyParts3D provider's 2025-02-27 terms state CC BY 4.0, and the pinned Open Anatomy record notes legacy CC BY-SA 2.1 Japan headers in the 2013 OBJ files. Verify the precise inputs and applicable grants before adopting the upstream models. The landing and local notice credit the sources, link the CC BY 4.0 terms, and identify the FitTrack adaptations. [Pinned Open Anatomy attribution](https://github.com/MervinR07/open-anatomy-3d/blob/c050aa7b1bc56ceed668199b01ea017341928d7b/ATTRIBUTION.md) · [BodyParts3D provider terms](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) · [HRA source record](https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.10/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

**Push-Up evidence.** The pinned listing describes an MIT pack. FitTrack retains the copyright and permission notice in the actual MIT text. The registry identifies MPFB2 core assets and the Mesh2Motion/Quaternius `Pushup` reference as CC0. At the same revision, the Push-Up recipe selects that CC0 input and records a previous Mixamo input. The registry's input clip is 1.54 seconds and the bundled exported rig clip is 2.8 seconds. These different durations can occur during export. An upstream pack checksum or signed export manifest linking the actual model, motion, PNG and local hashes is still required to confirm the complete chain. Obtain confirmation that the delivered export excludes the historical Mixamo input. [Pack listing](https://github.com/AssiamahS/opengym3d/blob/ea3a60130fdcfb3c4771e44d09f84ebab4ee9bae/dist/GUMROAD_LISTING.md) · [MIT license](https://github.com/AssiamahS/opengym3d/blob/ea3a60130fdcfb3c4771e44d09f84ebab4ee9bae/LICENSE) · [Asset registry](https://github.com/AssiamahS/opengym3d/blob/ea3a60130fdcfb3c4771e44d09f84ebab4ee9bae/assets/ASSET_LIBRARY.json) · [Pinned recipe](https://github.com/AssiamahS/opengym3d/blob/ea3a60130fdcfb3c4771e44d09f84ebab4ee9bae/exercises/push_up.json) · [MakeHuman assets](https://static.makehumancommunity.org/about/license.html) · [Mesh2Motion assets](https://github.com/Mesh2Motion/mesh2motion-assets) · [Quaternius library](https://quaternius.itch.io/universal-animation-library)

**Exercise study disposition.** All 25 drawings rendered in the audit contact sheet. They remain suitable as labeled concept art. Several floor poses enter the edge of their frame, the embedded captions are small at card sizes, and the simplified figures leave contact, loads, and joint placement ambiguous. Card publication would require static framing that preserves the concept-art label, exact catalog-to-study mapping, and review of any movement claims. FP-03 retains the current catalog placeholders and supplies a static opening-pose alternative for reduced motion. [Study manifest](../../client/public/assets/exercise-studies/manifest.json) · [Study sources](../../client/public/assets/exercise-studies/SOURCES.md)

## 6. Independent movement review checklist for ASSET-FT-001

The reviewer should record qualifications, date, the GLB SHA-256, clip and viewer versions, and the independent movement reference used. Log findings by phase and timestamp with a pass, revision required, or reject decision.

- [ ] Identify the exercise and any variant from the animation alone. Compare side and front views against an independently selected reference.
- [ ] Review the opening pose, lowering phase, turnaround, return and loop seam. Compare joint trajectories, body alignment and range of motion at each phase.
- [ ] Check hand and foot contacts, floor penetration or sliding, body or limb interpenetration, symmetry, and any artifacts from retargeting or loop transitions.
- [ ] Check play, replay, and the available playback speeds. Identify whether camera framing or speed obscures details needed for interpretation.
- [ ] Compare the animation, poster and written catalog instructions for conflicting cues or unsupported anatomical, safety or intensity claims. Review the instructions separately.
- [ ] Record revisions with timestamps and an explicit decision on permitted use. Sign and date movement approval only after rechecking any revised export. Record rights approval independently.

## 7. FP-03 technical verification and performance

The production build ran on loopback with a disposable MongoDB `rs0` and 32 seeded exercises. Measurements used Playwright Chromium 149.0.7827.55 with SwiftShader, reduced motion enabled, and fresh browser contexts. The desktop load times are medians of three runs. The 320px timing is one run on the same machine. Timing spans activation to available playback controls.

| Measure | Before | After |
|---|---:|---:|
| Viewer JavaScript, minified / build gzip size | 969.89 / 257.58 kB | 969.26 / 257.48 kB |
| Viewer JavaScript, measured encoded response body | 255,443 bytes | 255,336 bytes |
| GLB response body after activation | 2,686,080 bytes | 2,686,080 bytes |
| Desktop time to controls, median | 2,784 ms | 1,798 ms |
| 320px time to controls, single run | 2,471 ms | 1,570 ms |
| Desktop WebGL clears over 1.2 s, before Play / after Pause | 27 / 24 | 0 / 0 |
| 320px WebGL clears over 1.2 s, before Play / after Pause | 31 / 37 | 0 / 0 |

The viewer and GLB loaded only after activation in both builds. Rendering now switches to on demand when paused. The build still warns about the viewer chunk. The bundler attributed about 1.31 MB of pre-minification module text to Three.js and 264 kB to React Three Fiber. The post-click payload is still about 2.94 MB of encoded response bodies, excluding headers and the separately loaded 262,707-byte poster. No device-wide performance improvement is inferred from the local timing samples. [React Three Fiber on-demand rendering](https://r3f.docs.pmnd.rs/advanced/scaling-performance)

The landing artwork and six feature icons now use valid standalone SVG gradient attributes. The anatomy images retain their proportions at 320px, appear with static descriptions and source credits, and omit the previous unsupported activation percentages. All 25 exercise studies rendered in a contact sheet. The reduced-motion sample held the same opening pose across observations, while standard motion advanced. The 25 generated studies retain the original timing and keyframe tags.

At 320px and desktop widths, the viewer starts paused, receives focus on activation, and exposes keyboard-accessible Play/Pause, Replay and Speed controls. The render frames the opening pose. A poster with a status message and linked instructions remained available when WebGL was disabled, a renderer context was lost, the GLB request failed, or the viewer module failed to load. Those browser checks verify rendering and interaction only. The local viewer still leaves the movement contact plane implicit, which the independent reviewer should assess from a side view.

| Final verification | Passed | Failed |
|---|---:|---:|
| Existing backend tests, serial run | 36 | 0 |
| Existing SVG and GLB tests | 3 | 0 |
| New SVG regression checks | 2 | 0 |
| Browser asset checks, Chromium | 14 | 0 |
| FP-01 Playwright regression checks | 9 | 0 |
| axe-core 4.14.1 asset-related page/theme scans | 8 | 0 |
| Client production build | 1 | 0 |

The pre-change browser run had 11 passes and 3 failures. The failures covered reduced motion in the study SVG, WebGL context-loss recovery, and viewer-module failure recovery. In the final app, axe recorded zero automated violations across the anatomy, initial poster, loaded viewer and failure poster in both themes. It recorded 233 contrast instances for manual review, including repeated elements across states; no hands-on screen-reader testing is claimed.

## 8. FP-03B catalog illustration inventory

The seed contains 32 exercises with stable slugs and database-assigned IDs. Before FP-03B, the catalog used **0 of 32 exercise SVGs**. The separate collection of 25 animated studies had eight poses that could be adapted for the catalog, three related drawings that were unsuitable for their catalog variants, and 14 files with no catalog match. The Push-Up detail already offered the separate PNG and unreviewed 3D preview recorded above.

**After FP-03B**, all 32 slugs have one dedicated static illustration on the library card, exercise detail, and workout-plan picker. Paths below are relative to `client/public/assets/`. Each new path is `exercise-illustrations/<catalog-slug>.svg`. Existing reference images supplied through the API take priority, with the matching local SVG as a fallback. The artwork is original FitTrack vector geometry. Eight stills adapt poses from FitTrack's earlier studies and 24 are new drawings. The production illustrations use a consistent 240 × 156 frame and descriptive text alternatives on detail pages. Card and picker illustrations are decorative because adjacent text already names each exercise.

| Catalog slug | Exercise | Existing study before FP-03B | Catalog illustration after FP-03B |
|---|---|---|---|
| `barbell-bench-press` | Barbell Bench Press | Missing | New |
| `incline-dumbbell-press` | Incline Dumbbell Press | Missing | New |
| `push-up` | Push-Up | `exercise-studies/push-up.svg` | Adapted opening pose with full framing and floor contact cues |
| `chest-press-machine` | Chest Press Machine | Missing | New |
| `lat-pulldown` | Lat Pulldown | Missing | New |
| `pull-up` | Pull-Up | Missing | New |
| `seated-cable-row` | Seated Cable Row | Missing | New |
| `one-arm-dumbbell-row` | One-Arm Dumbbell Row | Missing | New |
| `overhead-press` | Overhead Press | `exercise-studies/overhead-press.svg` | Adapted raised pose with barbell |
| `lateral-raise` | Lateral Raise | `exercise-studies/lateral-raise.svg` | Adapted raised pose with dumbbells |
| `rear-delt-fly` | Rear Delt Fly | Missing | New |
| `face-pull` | Face Pull | Missing | New |
| `barbell-curl` | Barbell Curl | Missing | New |
| `dumbbell-curl` | Dumbbell Curl | `exercise-studies/bicep-curl.svg` | Adapted curl pose with horizontal dumbbells |
| `hammer-curl` | Hammer Curl | `exercise-studies/hammer-curl.svg` | Adapted curl pose with upright dumbbells |
| `preacher-curl` | Preacher Curl | Missing | New |
| `cable-triceps-pushdown` | Cable Triceps Pushdown | Missing | New |
| `overhead-triceps-extension` | Overhead Triceps Extension | `exercise-studies/overhead-tricep-extension.svg` | Adapted bent-elbow pose with one dumbbell |
| `skull-crusher` | Skull Crusher | Missing | New |
| `close-grip-push-up` | Close-Grip Push-Up | Missing | New, with hands close together |
| `squat` | Barbell Back Squat | `exercise-studies/squat.svg` | Adapted lowered pose with barbell across the upper back |
| `leg-press` | Leg Press | Missing | New |
| `romanian-deadlift` | Romanian Deadlift | `exercise-studies/romanian-deadlift.svg` | Adapted hip hinge with barbell |
| `walking-lunge` | Walking Lunge | `exercise-studies/lunge.svg`, generic pose lacks the walking stride | New side view of a forward step |
| `plank` | Forearm Plank | `exercise-studies/plank.svg`, straight-arm variation | New forearm-supported pose |
| `crunch` | Crunch | `exercise-studies/crunch.svg`, legs extended and orientation unclear | New bent-knee curl on a mat |
| `dead-bug` | Dead Bug | Missing | New |
| `hanging-knee-raise` | Hanging Knee Raise | Missing | New |
| `brisk-walking` | Brisk Walking | Missing | New |
| `running` | Running | Missing | New |
| `cycling` | Stationary Cycling | Missing | New |
| `rowing-machine` | Rowing Machine | Missing | New |

The 14 other studies remain in `exercise-studies/` as supplemental artwork with no exact catalog match. These are `bent-over-row.svg`, `calf-raise.svg`, `deadlift.svg`, `dumbbell-shoulder-press.svg`, `front-raise.svg`, `glute-bridge.svg`, `good-morning.svg`, `high-knees.svg`, `jumping-jack.svg`, `kettlebell-swing.svg`, `reverse-lunge.svg`, `sumo-squat.svg`, `superman.svg`, and `wall-sit.svg`.

The catalog illustrations carry unreviewed concept-art status. Qualified review of movement and written exercise content remains open. The Push-Up GLB still requires its exact export record and independent rights and movement approvals. Its existing poster fallback remains available. The catalog SVGs use no downloaded third-party artwork or animation data. [Static illustration generator](../../scripts/generate-exercise-illustrations.mjs) · [Original study sources](../../client/public/assets/exercise-studies/SOURCES.md)

FP-04 aligned the landing navigation with the static anatomy artwork and labeled the written instructions as draft content on exercise detail pages. The illustration inventory, Push-Up GLB, poster, and review states carry forward. [Final-sprint verification](./QUALITY-VERIFICATION-REPORT.md#fp-04-final-sprint-verification)

## 9. Catalog movement studies

The 32 exact catalog slugs from the inventory above each map to `client/public/assets/exercise-motion/<catalog-slug>.svg`. Each file adapts the corresponding original FitTrack drawing with authored SVG joint and equipment motion. The forearm plank shows subtle breathing while maintaining the held position. Exercise details and the current workout exercise load the moving SVG on request. Static artwork remains available for reduced motion, failed downloads, cards, and picker rows.

The drawings and animation keyframes are unreviewed concept art. They do not change the verified-media policy or the separate approval status of the bundled Push-Up GLB. [Motion pose source](../../scripts/exercise-motion-poses.mjs)
