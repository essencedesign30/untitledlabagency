# Local website QA — 2026-11-27

final result: passed

## Current scope

This report supersedes the earlier serif-hero/two-card review. The latest user instructions explicitly restore and enlarge the bold sans-serif headline, change the central M to L, require colorless glass with stronger refraction and dispersion, add the supplied loading sound, and replace the gallery with seven foreground artworks and a blurred background copy.

All work remains local. No commit, repository push, or deployment was performed.

## Visual sources and captures

- Material reference: `C:/Users/S/AppData/Local/Temp/codex-clipboard-40d34811-d3c3-4e52-ba40-e9227377a47f.png`.
- Selected generated material/form study: `output/imagegen/resin.png`, 1280 × 1280 pixels. Its green tint and original geometry intentionally differ from the final colorless L, as requested in subsequent user messages.
- Gallery composition reference: `C:/Users/S/AppData/Local/Temp/codex-clipboard-615925e8-b150-4af1-865a-a0223324dfc8.png`, 1448 × 1086 pixels.
- Local implementation: http://127.0.0.1:4178/ and `/#work`.
- Implementation screenshots: inline browser captures titled “Смотрю окончательное преломление текста через L”, “Сверяю финальную оптику с выбранным материалом”, and “Сверяю размытый фон и резкий передний план”. The browser emitted captures inline without a filesystem screenshot path.
- Desktop CSS viewport: 1448 × 1086, density approximately 1.0, gallery at its initial fourth/central work. Reference and implementation were emitted together in the same comparison input. No density resampling was needed.
- Additional viewport: 390 × 844, density approximately 1.0, enlarged headline, glass L and gallery. No horizontal document overflow was observed. The temporary viewport override was reset, the QA tab closed, and the main local preview refreshed and retained.
- Full-view and readable mobile captures covered the overall composition and focused details: refracted text/color fringes, contained case CTAs, image crops, navigation and typography. Further crops were unnecessary.

## Findings and comparison history

1. **[P1, fixed] Thin tubular hero resembled an outline.** Replaced it with a closed extrusion with broad front/back faces, rounded bevels and real depth. Subsequent user steering changed the initial folded M to L. Final capture shows an unmistakable volumetric L.
2. **[P1, fixed] Glass appeared flat/matte without meaningful refraction.** Added a perspective camera, studio environment, physical transmission, thickness/IOR and dispersion. A bounded optical buffer mirrors the live headline into the glass refraction pass. Final desktop capture visibly bends the letters through the L and shows subtle chromatic separation. The normal heading remains editable DOM text.
3. **[P2, fixed] Experimental curved tessellation introduced surface artifacts.** Removed that geometry experiment and retained a smooth closed beveled extrusion. Final capture has clean continuous faces and edges.
4. **[P1, fixed] Previous gallery had two large cards instead of the requested seven-image strip.** Rebuilt it with seven foreground windows, an enlarged active window and matching background artwork. The final equal-size reference comparison shows the requested structure, using studio artwork rather than copied reference photos.
5. **[P2, fixed] Background blur was invalidated by a `none blur(...)` filter combination.** Replaced the neutral filter with `brightness(1)`. Final browser inspection reports `brightness(1) blur(9px)`, and the final paired capture shows a soft background behind sharp foreground art. The same correction enables subtle bloom within the artwork windows.
6. **[P2, fixed] Fragment navigation could land above the intended section after the loader.** Realign the requested anchor after the loader is removed. The revised `/#work` reload capture opens on the gallery.
7. **[P2, fixed] Hero typography had drifted from the requested original.** Restored Helvetica/Arial bold and then increased its size per the latest instruction. Final desktop computed size is approximately 117.5 px at 1448 × 1086; mobile uses 9.25vw and remains within the page width.

No actionable P0/P1/P2 findings remain in the changed surfaces.

## Fidelity surfaces

- **Typography:** original bold sans-serif restored, four Russian headline lines preserved, central scale enlarged. Case names remain centered at the top of their windows. Small labels remain legible on mobile.
- **Layout/rhythm:** seven horizontal foreground windows, taller active center, large background art and restrained section label/title. The image strip moves right with native downward page scrolling; manual drag, horizontal touch, arrows and keyboard selection remain available. CTAs were measured inside all seven card boundaries.
- **Color/tokens:** black canvas, white typography, colorless optical L, white highlights and spectral fringes. Added restrained bloom to white marks, text and scene elements while keeping the faint wide background illumination.
- **Image quality:** two existing works plus five generated visual experiments; no invented client commissions. Seven images load correctly. Art stays clipped within rounded windows. Five web JPEGs total approximately 0.9 MB; original PNGs are preserved under `output/imagegen/`.
- **Copy/content:** seven distinct work titles and case pages; generated studies explicitly labelled as visual experiments. Existing area tags, agency expertise content and navigation remain intact. The supplied sound is not renamed or presented as an original composition.

## Interaction and implementation checks

- PageDown moved the former center silhouette right: measured x approximately 606 → 1287 px while native scrollY increased approximately 3240 → 4419 px. The selected background changed with the newly centered work.
- Keyboard End selects the last work. Keyboard activation opens `/cases/silver`; ordinary pointer activation was also verified on a visible case CTA, opening `/cases/identity`.
- Case navigation, return to gallery, mobile menu, active pressed states and counter were checked.
- Central object still supports the existing click-to-solid interaction. Initial state is the glass L.
- Browser error/warning logs returned empty lists after the optical shader change.
- Loading audio: `dist/audio/bios-intro.wav`, duration 5 seconds. Playback verified after “Включить звук”; browser state reported `playing: true`. The sound fades during expansion and stops when the loader is removed. Autoplay rejection leaves an explicit sound control. No delayed sound starts after the loader closes.
- SHA-256 of the copied WAV matches the supplied original exactly.
- Fourteen local pages/media endpoints returned successful responses, including all seven cases, five new images and the WAV with `audio/wav` MIME type.
- JavaScript syntax checks, local asset packaging and `git diff --check` passed. Packaging is local only.

## Art generation record

Original files, web asset paths, exact prompts and built-in generation mode are documented in `output/imagegen/README.md`.

## Limits

- References guide visual structure/materials; UNTITLED LAB branding, Russian copy, generated studies and the explicitly requested L intentionally differ from the reference brands and objects.
- Responsive browser checks do not constitute performance measurements on a physical phone.
- A browser may require the visible sound button before allowing audio on a first visit; the website remains usable without enabling sound.

## Completion checklist

- [x] Volumetric colorless glass L with refraction and dispersion.
- [x] Restored and enlarged central headline.
- [x] Subtle bloom and retained faint background illumination.
- [x] Seven-image gallery, matching blurred backdrop and rightward scroll movement.
- [x] Contained names, images and case CTAs.
- [x] New study case pages and existing navigation.
- [x] Supplied loading audio and synchronized fade.
- [x] Desktop/mobile verification and local preview retained.
- [x] No publication or repository push.

## Latest local revision — 27 November 2026

This section supersedes the earlier gallery scroll behavior and the temporary ambient controls.

- Central glass L keeps its form and material while shrinking into the expertise dock. Removed the obsolete liquid simulation, reduced optical sampling and drawing resolution, capped the main scene at 30 fps (24 on coarse pointers), and deferred lower-page 3D scenes until approaching the viewport. No physical-device frame-rate claim is made.
- Added a centered horizontal object selector: L, UN and the supplied symbol, with context-sensitive interaction hints. Desktop panel height is about 44 px; narrow screens about 39 px. Solid geometry is created on first selection.
- Hero description is centered on two lines at desktop sizes. It wraps naturally on phones, retaining 40 px side margins. The L scales down on short desktop viewports to leave the description clear.
- Removed the temporary gradients inside all windows and restored their opaque backgrounds. Wide, faint static exterior shadows provide illumination behind the windows. Browser computed backgrounds for all four direction cards and all three contact windows returned `none` for background images; screenshots confirmed the exterior light.
- Disabled ambient playback by removing its script from the main, contact, studio and case pages. The corner sound control is absent. The supplied OGG remains available locally; the separate loading-screen WAV is retained.
- Gallery has no pinned extra scroll interval and no connection between page scroll and horizontal position. Wheel input over an actual work card moves the strip; empty surroundings scroll the page vertically. At either end, vertical scrolling can continue. Existing dragging, touch scrolling, keyboard selection, arrows and case links remain available.
- Final pointer-wheel checks: over a work card, horizontal position changed from about 601 px to 0 while page position stayed at about 2419 px. Outside the cards, page position increased to about 2779 px while horizontal position stayed at 0. Smooth scrolling stops correctly with fractional positions under browser zoom.
- Desktop preview checked at 1280 × 720; compact panel checked at 320 × 740 and 390 × 844. Final mobile screenshot confirmed no horizontal page overflow, no ambient control, and separation between sculpture, copy and object selector.
- Local audio endpoint supports byte ranges and correct MIME; full, prefix, suffix, open-ended and invalid-range responses were checked against the supplied bytes. Scripts pass syntax checks and the local package builds. Nothing was published or pushed.

## Folder expertise revision — 28 November 2026

This revision replaces the previous expertise orbit and its three-object scroll transition with the requested single-item folder carousel.

- Reused the supplied folder photograph unchanged as `dist/art/expertise-folder.png`, with SVG layers for the back, interior light and front. The source texture, original mark and hand are retained. No generated replacement art was used.
- Exactly one icon is visible. Sequence: branding → identity → 3D mockups → bots. An arrow or horizontal swipe first returns the current icon behind the folder front, then brings out the next with a fan motion. Repeated requests are queued without showing multiple icons. Tapping the folder replays the current item.
- The current title and description appear above the centered icon. Interior light follows the active item's orange, blue, silver or mint color. Removed the animation-mode choices and direction tabs.
- Raised the composition. The photograph spans the page width so the arm reaches the actual right edge, including on phones. All photo layers move together vertically by 6 px over a slow 16-second cycle; reduced-motion preferences disable this motion.
- Browser checks verified all four directions, matching title/copy/light, one visible icon at each step, wraparound and swipes in both directions. At 390 × 844 the full composition fits, with no horizontal page overflow. Desktop measured photograph width was 1265 px against a 1265 px content area; screenshot confirmed the arm reaches the page edge.
- Restored stronger physical dispersion (3) without additional refraction samples. Retained an optical light field after the hero text leaves. Resizing now avoids redundant clearing of the WebGL drawing buffer and renders immediately whenever that buffer changes size. Captures during two mobile scroll steps showed L remaining visible. Temporary optical diagnostics were removed.
- Hero object controls hide earlier during the transition so they do not cover the raised expertise copy. Also clamped the loading sound fade to valid volume values when animation timestamps precede the fade start.
- All changes remain local. No deployment, repository commit or push.

### Larger icons and clearer hand movement

- Increased icon canvases from 120 px to about 278 px in the default desktop viewport, and from about 79 px to 165 px at mobile width 390. The narrowest checked viewport uses a 160 px icon.
- Tightened description measure to 40ch and reserved separate space for copy, the larger icon and the folder opening. Entry/exit paths and arrow positions now follow the responsive layout values. The enlarged models remain fully above the folder front at rest.
- Increased the synchronized photo-layer movement from 6 px to 16 px, retaining its slow 16-second period and reduced-motion support. Full-width arm alignment is preserved.
- Checked desktop and 390 × 844 / 320 × 740 layouts, one-item visibility and arrow switching after enlargement. At 320 px, measured page width did not overflow and the active identity canvas remained 52 px below the caption. Local changes only.

### Hero annotation and restored ambient control

- Added the exact `IBM PLEX MONO` label and three requested status lines beside the main composition, with a small decorative SVG barcode. On phones the annotation sits beneath the navigation, with the barcode aligned to its right.
- Vendored the original IBM Plex Mono Regular WOFF2 from the official IBM repository (49,248 bytes); retained its license in `IBM-PLEX-LICENSE.txt`. The browser confirmed that the local font loaded and is applied to the annotation.
- Restored the ambient toggle on all pages. It starts off, remembers an explicit user choice under its own preference key, and no longer follows the loading-sound toggle. The ambient audio defers loading until needed. Playback, looping, navigation to contacts, switching off, and persisted silence after returning to the homepage were verified.
- Checked desktop and mobile widths 390 and 320. The annotation, barcode, description, 3D controls and ambient button remain separate; at 320 px there is no horizontal overflow. The mobile sound control sits above the object selector while the hero is visible.
- All changes remain local; no publication or repository push.
