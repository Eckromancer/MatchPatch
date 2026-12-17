# MatchPatch capture and demo limits

Results are approximate candidates from a limited 74-color catalog, not verified paint matches. Finish cannot be inferred from RGB; it is shown as unknown. Compare physical paint samples before choosing paint or a patch. Ordering is a demonstration and creates no order, payment, manufacturing or shipping request.

## Provisional rejection rules

These are developer-selected heuristics, not calibrated accuracy, probabilities or confidence thresholds. Passing them does not establish a correct physical match.

- Fewer than 8 of the intended 10 readings.
- Average luma <=5 or >=250 using 0.299R + 0.587G + 0.114B.
- Largest per-channel temporal population standard deviation >12 RGB levels.
- Nearest catalog candidate redmean RGB distance >80.

Legitimate dark/light paint can be rejected, while a stable lighting cast can pass and still be wrong. Device processing, lighting, finish and catalog data remain limitations.

## Testing

Use Node 20+ and run `npm test` (no dependencies). Eleven code/DOM-mock tests cover lifecycle races, unsupported/rejected/ignored/verified locks, sample-region mapping, result quality, candidate counts, keyboard placement and shared demo behavior. They do not validate physical camera accuracy or full browser accessibility.

`npm run dev -- --host 127.0.0.1 --port 4173` serves the local app. Development-only routes under `/__test__/` provide synthetic camera data or errors: unsupported, rejected, verified, unstable, poor, denied, busy, missing. Production index.html does not load these fixtures. Synthetic camera data is not real-world validation.

On iPhone, repeat scans of known physical paint swatches in daylight, warm light and mixed light. Check sampled region alignment, portrait/landscape, camera denial/retry, reset during stabilization/countdown/analysis, app switching, VoiceOver, zoom, placement controls and both demo actions. Record incorrect candidates and reject messages, not just repeatability.
