# Mosquito Simulator

One mosquito. Seven sleepless humans. A single-player 3D arcade game set in a fictional Karnataka home. The story advances from 9 PM to 6 AM over 30 missions. You can replay completed missions or start a fresh hardcore run.

## Play

Open index.html in a modern desktop browser. On mobile, use the hosted version in landscape. Tap Play, then hold W or push the left stick forward through the gold rings. Hold G or the Guide button for steering assistance. In mission two, stop by the gold counter marker and press E or tap Land. On mobile, swipe the right side of the view to steer. Use How to play for the full control guide. The speaker button toggles audio.

- Move with WASD. Drag to look, click the view for mouse capture when supported, or use arrow keys. Space rises, Z descends, Shift boosts.
- Hold F within 1.3 m to feed. Tap B within 2 m to buzz. Watch the attack countdown and tap X in the last half-second to dodge. In a web, tap X six times.
- E or R lands near a surface. Q highlights people and hazards. V activates the power selected in Skins. C cycles camera modes. Stop in Orbit and turn to see the front of your mosquito.
- Tab or M opens the map. P or Escape pauses. Gold drops of nectar restore stamina. Red drops earned at results buy cosmetic skins.
- In Play as Human, hold G to assist your aim, swap weapons with E, press V for the net and B for the fan. Aim until the crosshair turns green. Click or press F to swat.
- Progress, settings and records use localStorage on the current device and browser origin. A mission saves on completion. Clearing website data removes that progress. The offline file and online copies have independent saves.

## Host on GitHub Pages

1. Create a repository, for example mosquito-simulator.
2. Extract the ZIP and upload its contents directly into the repository root. Preserve the assets directory and filenames. You can leave out the optional developer folder.
3. In repository Settings, open Pages and choose Deploy from a branch. Choose main, choose / (root), then save.
4. Use the URL GitHub displays when deployment finishes. With the example name it will look like https://shreenivas-19.github.io/mosquito-simulator/ if uploaded under shreenivas-19.
5. Open the page online once to let the service worker cache the game. Offline reload depends on browser storage permissions and service worker support. For future updates, change the version in sw.js when replacing assets.

There is no server, external dependency download, account, API key or paid content required to play. WebGL 2 is the primary renderer. A Canvas software renderer uses the same 3D geometry when WebGL is unavailable. On slower machines try Settings → Graphics → Performance. If a file preview disables scripts, open the downloaded HTML in your browser.

## Developer notes

The game.js bundle is ready to run as shipped. The optional developer folder contains the unbundled JS modules, Node test driver and package manifest. Use Node 22 or newer. From developer, run npm install, npm test and npm run build. The build writes the main game.js next to index.html. CSS and HTML are already editable. No development commands are required to host the game.

The simulation tests drive steering, feeding, dodging, swatting and mission conditions using the real game rules and the house collision geometry. They omit display and audio and do not measure hardware performance. They use timed inputs, so their clear times differ from normal play.

The family members and their dialogue are fictional. The game uses stylized procedural 3D characters, synthesized audio and text dialogue, plus illustrated menu and ending artwork. See THIRD-PARTY.txt for dependency licenses.
