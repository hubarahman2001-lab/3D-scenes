**Live: https://hubarahman2001-lab.github.io/3D-scenes/**

# 3D Scenes

Two small 3D worlds you can look around in. Drag to turn the view, scroll or pinch to zoom, tap to interact. Nothing to install; it runs in the browser.

## Neon Run (game)
A hover-bike runner on a neon city highway (`neon-run/`). Swipe or tap left/right, arrow keys on a laptop. Dodge the pink walls, grab cyan cells to build a x8 multiplier; speed climbs to 248 km/h. Screen shake, hit-stop, slow-mo crash, speed streaks and a small synth soundtrack. Best score saved on the phone only.

**Design resources used (11 Dec 2026):** game-dev skills repo (gamedev-skills/awesome-gamedev-agent-skills): read game-feel (trauma shake, hit-stop), game-ui-ux, threejs-scene-setup, threejs-materials-lighting, shader-programming, prototype-fast. Orbitron font (SIL OFL, `fonts/LICENSE-orbitron.txt`). OhMyGame was tried but is an Electron app that needs AI keys, so it could not run in this workspace.

## Reef (underwater)

Schools of fish, drifting jellyfish, coral, swaying kelp, light shafts, rising bubbles and a whale far in the haze. Tap the water to scatter the fish. Feed drops food that the fish chase. Drift turns the slow camera spin on or off. Sound adds a quiet ocean hum and bubble pops.

## Garden (misty pond)
Rebuilt on 11 Dec 2026 to match the misty-pond reference: a real mirror pond (the trees and sky reflect in it, with ripples and a sun glint), four weeping willows with swaying strands, broadleaf trees, reeds and pampas plumes, wildflower banks, lily pads, ducks, drifting mist, light shafts and pollen. Four times of day (Misty dawn, Day, Golden, Dusk with fireflies). Tap the grass to plant a flower, tap the water for a ripple, press Wind for a gust, Explore to walk beside the pond.

## Run it

Open `index.html` through any web server (modules do not load from a plain file). On GitHub Pages it works as is: Settings, Pages, deploy from `main`.

## Fonts

Instrument Serif, Fraunces and Nunito, self-hosted (SIL Open Font License, licences in `fonts/`). three.js r170 is bundled in `vendor/`.

## Copyright

© 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell.

## Design resources used
11 Dec 2026 (Garden rebuild): opened the threejs-game-skills overview page only (its reference files could not be read from here); everything else, including the reflecting water, was written from scratch. Reflector.js is the three.js addon, vendored (MIT).

Checked on 10 Dec 2026 against the free design skills saved in the tool book, read in full: Emil Kowalski's animation review rules (strong ease-out curves, no animation from scale 0, no ease-in on UI, press scale 0.97, reduced motion respected) and Charles' design-principles floors (44px touch targets, 12px minimum text, 16px inputs, hover effects only on real pointers, visible focus, pinch-zoom never locked). Plus the house rules in RULEBOOK.md: drawn SVG icons instead of emoji, self-hosted fonts, its own look.

## Explore mode (walk or swim)
Press Explore in the Garden to walk through it, or in the Reef to swim. Desktop: click the scene, then W A S D (Space up and Shift down in the Reef), mouse to look, Esc to stop. Phone: left stick moves, drag to look. The original orbit view is still there when Explore is off.


## Textures
The Garden ground uses a photo-scanned texture (Ground037) from ambientCG, licence CC0 (free for any use, including commercial). Files and a credit note are in `garden/textures/`.
