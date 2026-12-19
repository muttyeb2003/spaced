# Spaced on your Samsung phone

## Try the room planner immediately

Copy Spaced.html to the phone over USB and open it in Chrome. If the phone opens a document viewer or blocks scripts, use the local server below. The standalone file supports manual measurements. Tap Packing to switch to luggage.

## Test AR privately over USB

1. On this Windows computer, double-click Start-local.cmd in the Spaced folder. Keep its terminal open. It runs Node on 127.0.0.1 only. No public website is created.
2. On your Galaxy, enable Developer options if needed by tapping Build number seven times under Settings → About phone → Software information. Turn on USB debugging in Developer options. Connect by USB data cable and approve debugging only for your trusted computer.
3. Open Chrome on both devices. On Windows enter chrome://inspect/#devices in the address bar. Enable Discover USB devices. Once your phone appears, open Port forwarding. Add port 4173 with destination 127.0.0.1:4173, check Enable port forwarding and click Done.
4. On the phone enter http://localhost:4173/ in Chrome. Keep the USB connection and computer browser open. If your phone cannot start immersive AR, use manual entry. Chrome and the device must support hit testing and DOM overlay.
5. Choose Measure → Table → Scan 3 dimensions. Point the centre ring at the projection of the front left corner on the floor, front right on the floor, either back corner on the floor, then the highest surface. Keep the first three points level. Use the outermost edges, including any tabletop overhang. Retake if tracking drifts. Review all three values before placing the model. You can also measure one edge using Measure in AR. Compare against a tape before trusting an estimate.
6. When done, disable port forwarding, turn USB debugging off and press Ctrl+C in the Windows terminal.

The camera workflow is experimental. It calculates a rectangular envelope from your points and uses a model you select. It cannot recognize a piece, reconstruct its exact shape or scan through obstructions. Camera images stay on the device.

[Chrome USB port forwarding instructions](https://developer.chrome.com/docs/devtools/remote-debugging/local-server)
