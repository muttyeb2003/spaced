# Spaced — Will it fit?

Open index.html directly in Chrome or Edge for an offline planner. No sign-in, keys, external application requests or installation required. WebGL enables 3D. A flat top view is available without it. Plans are saved in the current browser and origin. Saving the same name replaces the previous plan. A different file location or browser can have different saves.

## Plan a load

Edit the container using the smallest usable inside dimensions, then add up to 18 items. Include handles and wheels. Round usable space down and objects up. The optional weight limit applies only to entered weights. A missing weight prevents a complete weight check.

Tap an item to edit, rotate or duplicate it. Apply changes before using Move in top view. Drag the highlighted box or enter coordinates. All items must remain supported, inside and free of overlap. Use Undo for the last 30 layout changes within this session. Optimizing or editing dimensions or items resets manual placement. Packing steps use centimetres from the left, back and base.

The search tries several item orders with axis-aligned rigid boxes. It can miss workable layouts. Free volume may be fragmented. This estimate does not check openings, curved walls, individual loading paths, balance or securing the load. The movement animation illustrates order only.

## Local development

Use Node 22.18+ with npm. Run npm ci, npm test and npm run build. Run node check.js for Chrome interaction tests and preview images. Run node check-ar.js for simulated WebXR and offline checks. Set CHROME_PATH if Chrome is outside the default Windows location.

Run node serve.js and open http://127.0.0.1:4173/ on this computer for service worker caching. Only the application assets are served. Close old tabs after rebuilding to let a waiting worker activate. The static app consists of index.html, manifest.webmanifest, sw.js and both PNG icons. Retain LICENSES.txt with distributions.

## Experimental phone measurement

File mode uses manual input. For an Android phone, a local option with Android platform tools already installed is USB debugging on a trusted computer and adb reverse tcp:4173 tcp:4173 while the local server runs. Open http://localhost:4173/ in phone Chrome. Remove forwarding with adb reverse --remove tcp:4173 and turn debugging off when done. No public host is required.

Choose Measure in AR in an item or container form. Centre the ring at each endpoint on a tracked surface and tap Set start then Set end. Verify the editable centimetre result. Use the selected dimension or retake it. Exit returns to the original editor. Apply to update the plan. Retake after tracking interruptions. Requires immersive AR, hit testing, DOM overlay and camera permission. The app stores no camera images.

Before demonstrating, compare both edges of an A4 sheet (21 × 29.7 cm) and a longer tape-measured edge three times each on a textured surface. Record the raw estimates before rounding. Try denying permission, interrupt tracking, rotate the phone and exit mid-measurement. Check install and offline reopening in Chrome separately. Physical phone accuracy and installation are unverified.
