# Ninai website, version 3

A scroll-told homepage for Ninai. Carved stone and palm leaves, lit by data. The words come from the Executive Deck, made general so they fit any legacy system.

## Open it
1. Unzip and open the folder in VS Code.
2. Install the "Live Server" extension, right-click `index.html` and choose "Open with Live Server".
   Or run `npm start` in the terminal and open the address it prints.
3. Double-clicking `index.html` won't work: browsers block 3D files opened that way.

## Change it with Claude
Open Claude Code in this folder. It reads `CLAUDE.md` first, which holds the brand, content and scene rules.
Good first asks:
- "Change the headline on the first screen to …"
- "Replace the sample document screen with the screenshot in assets/screens"
- "Swap the Yaazhi relief for assets/models/yaazhi.glb"

## Where things are
- `index.html`: every word on the page, in deck order
- `css/site.css`: layout and look. `css/ninai-colours.css`: brand kit colours, unchanged
- `js/scene-guardian.js`, `scene-workflow.js`, `scene-temple.js`: the three 3D scenes
- `js/callouts.js`: the callouts on the four layers
- `js/kit.js`: glass leaves, letter streams, light cords, stone, floor, final colour
- `js/demos.js`: decoding text, small animations, the check, the seven module screens
- `content/ninai-facts.md`: the facts copy may use. `content/blender-asset-brief.md`: what to make in Blender

## Put it online
Upload the folder as it is to any static host. There is no build step and nothing loads from other sites.
