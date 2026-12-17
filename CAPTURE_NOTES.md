# MatchPatch color reference and sample checks

## What changed

- Known brand/code entry bypasses camera estimation; an unrecognized code is retained without inventing a digital swatch or nearest color. Finish is optional and always user-supplied or unknown.
- 76 reference colors total: 12 digital RGB entries sourced from a manufacturer document; 64 legacy RGB references explicitly unverified. Manufacturer-sourced screen values are the default; users can include unverified references. Neither set represents a complete paint range.
- Brand filtering distinguishes empty catalog coverage from an unreliable capture. Source links, document version and review date are stored with sourced entries.
- Approximate candidates are ranked using CIEDE2000, with an explicit sRGB/D65 camera assumption. Modeled ΔE00 is not measured wall accuracy, physical-match confidence or a guarantee.
- Camera capture, selected paint reference and unestablished physical patch specification are separately labeled. The camera preview can switch between captured RGB and the selected paint reference.
- Users can record actual sample finish, material, lighting and observed match. Records stay in this browser's localStorage (maximum 100; last 5 displayed). Storage failure is explicit and falls back to the current session. No observations are uploaded or certified by MatchPatch.
- Ordering remains a demo. There is no payment, manufacturing or shipping request.

## Catalog evidence

Primary digital source: https://images.sherwin-williams.com/content_images/sw-pdf-sherwin-williams-colorc.pdf

Document identifier `ColorSnap digital swatches / 031319`; reviewed 2026-12-17. Published digital values may be old and are not physical paint measurements or proof of current retail availability.

Updated existing entries from that document: SW 7036, 7029, 7015, 7008, 7016, 7043, 7064, 7012, 7018 and 7048. Added sourced entries SW 7005 and 7006. RGB/HEX for every other reference is unverified. The official Benjamin Moore pages below confirm two identities/collections, not the legacy RGB values used here:

- https://www.benjaminmoore.com/en-us/paint-colors/color/oc-17/white-dove
- https://www.benjaminmoore.com/en-us/paint-colors/color/oc-65/chantilly-lace

The catalog exposes digital provenance rather than implying that every reference was verified. No LRV is inferred from camera RGB, HSL lightness, or unverified values.

## Ranking and provisional rejection rules

Color pipeline: assumed sRGB input → inverse sRGB transfer → XYZ D65 → CIELAB D65 → CIEDE2000, with kL=kC=kH=1. Both candidate and camera values use the same white point. No camera calibration, chromatic adaptation from unknown lighting, or spectral reflectance measurement is claimed.

CIEDE2000 replaced the redmean RGB ordering. The prior redmean function remains available for development comparison, but is not used for candidate ranking. Mathematical reference: Sharma, Wu & Dalal (2005), https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/. A correct mathematical implementation does not establish better physical matches; that comparison requires controlled paint/swatch and camera measurements.

Provisional rejection rules (developer-selected and uncalibrated): fewer than 8 readings; average luma ≤5 or ≥250; largest per-channel temporal standard deviation >12 RGB levels; nearest modeled ΔE00 >12, or no candidates in the selected catalog/filter. The ΔE00 cutoff is a software guardrail, not a universal commercial acceptance tolerance. Dark/light paint may be rejected despite being legitimate, and a stable lighting cast may pass despite being wrong.

## Reproducible checks

Run `npm test` with Node 20+. No dependencies are required. The suite includes 26 published CIEDE2000 numerical reference cases, sRGB/D65 conversion checks, capture lifecycle/race guards, brand/evidence filters, known and unknown codes, candidate rendering, storage success/failure, keyboard placement and preview-source separation.

The local server command is `npm run dev -- --host 127.0.0.1 --port 4173`. Synthetic camera routes under `/__test__/` are development-only and do not load in production `index.html`.

Before relying on a physical match, compare actual paint/patch samples and finishes in daylight, warm indoor light and mixed lighting. Test permission recovery, reset during capture/analysis, orientation, backgrounding, VoiceOver, zoom and placement controls on an iPhone. A user-recorded observation under one light is not proof under other lights or for other materials.
