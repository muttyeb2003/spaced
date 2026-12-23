# Spaced — Rooms and packing

Open index.html to start in Rooms. Use Packing for the original luggage planner. See PHONE.md for local phone and AR testing. Run node check-rooms.js for touch and room editor tests in addition to the checks below.

## Deployment

The private repository is [muttyeb2003/spaced](https://github.com/muttyeb2003/spaced). The production site is [spaced-mobile.vercel.app](https://spaced-mobile.vercel.app/).

Run `npm ci`, `npm test` and `npm run build` to reproduce the deployment. Vercel uses `vercel.json` and serves only the contents of `dist/`. Edit the source modules and stylesheets. The build regenerates index.html and sw.js. Keep local credentials and Vercel state out of commits.

## Arrange a room

Edit room size or create a new empty room from Rooms. Use the furniture catalogue to add up to 16 pieces. Enter dimensions or use guided AR where supported. Save before switching rooms. Names identify saved rooms. Storage defaults to this browser. Explicit sharing and file linking can transfer designs.

Open floor favours wall and corner placement. Window desk prioritizes a work surface near the fixed window. Bed access prioritizes side space. The search tests a limited set of positions and orders. Suggestions can coincide and are not guaranteed optimal. The entry square is reserved. Free area counts all floor without furniture, including the entry. The clearance hint checks the central part of bed sides and the front of selected furniture. It does not test paths, door swings or building rules.

Floor plan opens first. Drag furniture or tap to select a piece. Turn rotates it, Position sets exact distances, and Edit changes its details. The grid is 25 cm. Toggle Snap for 5 cm or 1 cm drag increments. The floor plan save icon downloads an SVG. Switch to 3D to orbit, try finishes and bed frames, toggle evening lighting and save a PNG with the camera button. Items, walls and decorative details are stylized. Dimensions determine each rectangular footprint. Switching suggestions and adding, removing or resizing furniture resets manual moves. Use Undo to go back.

## Packing
Open index.html directly in Chrome or Edge for an offline planner. No sign-in, keys, external application requests or installation required. WebGL enables 3D. A flat top view is available without it. Plans are saved in the current browser and origin. Saving the same name replaces the previous plan. A different file location or browser can have different saves.

## Plan a load

Edit the container using the smallest usable inside dimensions, then add up to 18 items. Include handles and wheels. Round usable space down and objects up. The optional weight limit applies only to entered weights. A missing weight prevents a complete weight check.

Tap an item to edit, rotate or duplicate it. Apply changes before using Move in top view. Drag the highlighted box or enter coordinates. All items must remain supported, inside and free of overlap. Use Undo for the last 30 layout changes within this session. Optimizing or editing dimensions or items resets manual placement. Packing steps use centimetres from the left, back and base.

After a quick guess the search tries every order, turn and corner until it finds a way or runs out of time. A no is only shown as final when everything was tried. Free volume may be fragmented. The estimate does not check curved walls, individual loading paths, balance or securing the load.

## Local development

Use Node 22.18+ with npm. Run npm ci, npm test and npm run build. Run node check.js for Chrome interaction tests and preview images. Run node check-ar.js for simulated WebXR and offline checks. Set CHROME_PATH if Chrome is outside the default Windows location.

Run node serve.js and open http://127.0.0.1:4173/ on this computer for service worker caching. Only the application assets are served. Close old tabs after rebuilding to let a waiting worker activate. The static app consists of index.html, manifest.webmanifest, sw.js and both PNG icons. Retain LICENSES.txt with distributions.

## Experimental phone measurement

File mode uses manual input. For an Android phone, a local option with Android platform tools already installed is USB debugging on a trusted computer and adb reverse tcp:4173 tcp:4173 while the local server runs. Open http://localhost:4173/ in phone Chrome. Remove forwarding with adb reverse --remove tcp:4173 and turn debugging off when done. No public host is required.

Choose Measure in AR in an item or container form. Centre the ring at each endpoint on a tracked surface and tap Set start then Set end. Verify the editable centimetre result. Use the selected dimension or retake it. Exit returns to the original editor. Apply to update the plan. Retake after tracking interruptions. Requires immersive AR, hit testing, DOM overlay and camera permission. The app stores no camera images.

Before demonstrating, compare both edges of an A4 sheet (21 × 29.7 cm) and a longer tape-measured edge three times each on a textured surface. Record the raw estimates before rounding. Try denying permission, interrupt tracking, rotate the phone and exit mid-measurement. Check install and offline reopening in Chrome separately. Physical phone accuracy and installation are unverified.

## Plan a home

House opens a multi-room example based on the first room you bring in. Edit up to 12 rectangular rooms. Use Draw room or enter exact positions and dimensions. Select each shared doorway’s width and offset. Zero closes it. A blueprint stays local and can be traced as a scaled background. Trace a fresh house replaces the layout on the first successful rectangle. Undo restores the previous plan.

Select a room, tap Furnish, adjust furniture, then tap Back to house to keep those changes in the house. This is separate from the named room library. One house is stored per browser origin. SVG export excludes the underlying blueprint.

Bathroom access tests a square of the selected width along a 5 cm grid. The path begins near the middle of one side of the first placed bed in the chosen room. It ends just inside a bathroom. The path can turn. Only placed objects and modelled walls count. The route lock rejects changes that remove an existing route while furnishing. Opening, wall and room edits in House can still block it. If a plan changes, check the route again. The estimate cannot certify accessibility or assess slopes, door swing, toilet transfers, hardware, fall hazards or turning requirements.

## Explore and compare

- Walk opens the current room in first person. Drag to look, use movement controls or WASD, and switch eye heights. The walk is a visual room preview. The house map handles connections between rooms.
- Light & style includes four finish presets and four optional placement preferences. The seasonal sun display estimates a patch of light through the back window at a chosen latitude and solar hour. Exterior obstacles, exact dates and local clock changes are excluded.
- Budget adds the prices you enter, in PKR, including unplaced items. Blank prices are flagged.
- View in AR uses a placed model at its planned scale on a compatible phone. Measure → Room dimensions → Auto scan floor samples visible floor points after you confirm a floor. The tool estimates a rectangular footprint over visible samples. Verify hidden edges and axis order and enter the height separately.
- Packing → Change searches 77 cars by brand, model and year. 39 have boot sizes measured by RiDC. The rest show litres from PakWheels where known and ask for three sizes once. Height starts as a 40 cm guess until you set yours. Specifications can differ across markets and variants. Unlisted vehicles can use custom measurements.

Run node check-house.js for the house, budget, car and lighting flows. Physical AR, camera permissions, accuracy, install behaviour and performance on a real Android phone still need testing.

## Room doors

Tap the door style below a room preview to change its width, height, offset from the front-left corner, hinge side or finish. Use Open door and Close door in 3D or floor view. A hinged panel reserves the full swing square. Sliding panels require free exterior track length on the selected side and reserve a narrow strip inside. Verify approach space separately. The House editor manages shared openings independently. Run node check-doors.js for phone-sized door tests.
## Projects, moving and design tools

Projects opens local room management. Save a copy before experimenting. Recover last edit retrieves the latest local draft. The draft is replaced when you edit again. Named room saves are separate. Use Share to download a JSON backup, then Projects to import it. A review link includes room data and prices in its URL fragment. Anyone with that link can see the snapshot. Feedback is returned through a message, without a central vote tally. Use Print to save a PDF proposal where your browser supports it.

Templates includes a gaming room, nursery, pet-friendly room, guest suite, kitchen, family lounge, study and an accessible bedroom concept. Under Finishes, adjust the back window, blinds, flooring, wall paint and LED lighting. Add stairs and columns from the catalogue. Use the dashed circle above the floor plan to estimate open turning space. Verify real clearances and mobility needs separately.

House supports independent floors and full-width shared openings between touching rectangles. Draw adjoining rectangles and use Open wall for an L-shaped space. Furniture stays within individual zones. Stairs are visual markers. The route checker operates on a single floor.

Use Projects → Shopping to compare two sets of manual prices. Moving includes a checklist, inventory and QR labels that contain the box name and contents in plain text. Use generic descriptions if a label might be visible to others. Packing includes a roof box preset and per-bag passenger or destination fields. The roof box is an example, not a rated capacity.

Projects → Settings toggles the dark interface and optional haptics on supported devices. Projects → Design challenges checks badges on this device. The gallery, recovery, prices and moving lists are browser-local. There is no account service, payment collection, public social feed or cross-device synchronization.

Run node check-projects.js to exercise room file transfer, two-browser review, moving labels, quote comparison, floor changes, styles and the roof box preset.

## Mobile studio

Use Projects for Photo scan, Blueprint and Live sync. The opening can be replayed in Settings. Reduced motion skips the opening. Use HTTPS or localhost for the detector. Deploy the entire detector folder alongside index.html. The detector runs on demand and needs internet for the initial model download. Pictures remain on the device. Review the predicted category and enter measured dimensions. Blueprint estimates one rectangular room from an upright image and known width.

Live sync exchanges one room using WebRTC data channels. Save both designs first, exchange invite and reply privately, and take turns editing. Keep both tabs open. Disconnect with the status button. Changing rooms stops sync. The optional Google STUN setting assists connection discovery. Restrictive networks may require sharing a snapshot instead. Supported desktop browsers can link a JSON file in a cloud-synced folder. Use only one writer. Folder sync depends on your provider. No hosted account storage is included.

Run node check-live.js in a network environment with local device discovery. Run node check-file.js for simulated file conflict tests. Set TEST_PHOTO to a local real furniture photo for node check-vision.js. The detector weights are bundled, and npm run build regenerates the browser scripts.


## Measuring with a photo

Works on any phone with a camera. Put an A4 sheet flat on the surface, photograph both, check the sheet's corners and drag the tape. sheet.js holds the maths, photo-measure.js the screens. Everything runs on the device. White sheets on white furniture are hard to find, and the app then says it isn't sure. Run node check-photo.js for the sample picture. The live AR buttons appear only where the browser reports AR support.

The start page pictures and the sample photo come from the app's own 3D. Redraw them with python3 art/make.py.
