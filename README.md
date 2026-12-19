# Spaced — Will it fit?
Open index.html in Chrome or Edge with WebGL enabled. No installation, account or external calls required. Edit the container, then tap any item or add one. Layouts recalculate as you edit. Optimize replays the calculated sequence. Save stores in the current browser only. A plan with the same name replaces the previous one.
 
The solver tries axis-aligned arrangements of up to 18 rigid boxes with full support. It does not guarantee an optimum or a physically accessible loading path. Check clearances, actual vehicle shape and load safety. Manual measurements only in this build.

Development with Node 22+ and npm
- npm ci
- npm test
- npm run build to regenerate index.html from app.js, scene.js, style.css and pack.js
- node check.js for screenshot and interaction checks with Chromium installed. Set CHROME_PATH to the browser executable if required.
