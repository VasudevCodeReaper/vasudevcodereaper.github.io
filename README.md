# Vasudev Varshney, portfolio

<a href="https://vasudevcodereaper.github.io"><img src="img/share.jpg" width="100%" alt="The name Vasudev Varshney, crossing a bright blue star"></a>

**[See it live](https://vasudevcodereaper.github.io)**

The star is drawn by your graphics card, the compiler runs in the page, and you can hear SonicBoom send a message. All of it is plain HTML, CSS and JavaScript, with no build step.

## See it locally

    python3 -m http.server

Then open http://localhost:8000. (Opening `index.html` straight from disk works too, except for the Run button in HELL++, which needs a server.)

## Put a change online

Push to `main`. GitHub Pages shows it within a few minutes; there is nothing to build. To move the site to another address, change the address at the top of `index.html` (`canonical` and the `og:` lines, which link previews use).

## Change it

- **Text, projects, hackathons, links:** `index.html`.
- **Skills:** `data/skills.js`. One line per skill: its name, its logo, and for each project the file that shows it. The map lays itself out again.
- **A logo for a new skill:** `js/logos.js`.
- **LeetCode:** run `python3 tools/leetcode.py`. It reads the public profile and rewrites `data/leetcode.js`; the line, the table and the numbers around them follow. The same numbers are also typed into `index.html` for readers without JavaScript, and "Guardian" in the opening line is only there.
- **Colours and type:** the top of `css/site.css`. Each project panel has its own colours under its own heading in that file.

## What runs where

| On the page | From | Files |
| --- | --- | --- |
| The star, twice | A WebGL shader modelled on the artwork in ExoDetect; without WebGL a picture takes its place | `js/star.js`, `js/shared.js`, `js/hero.js`, `img/star.webp` |
| HELL++ | The real compiler, built from its C++ to WebAssembly; the picture replays weights that compiler printed | `js/hellc.js`, `js/compiler.js`, `js/hell.js`, `data/xor.js` |
| ClaimBack AI | Screenshots of the app with sample data | `img/claimback*.webp` |
| ExoDetect | NASA TESS light of L 98-59 (TIC 307210830, sector 2) after ExoDetect cleaned it | `data/tess.js`, `js/exo.js` |
| SonicBoom | Its encoder and decoder, ported from Python | `js/sonic.js` |
| Satellite_Sim | Its RK4 and J2 equations, ported from Python; the 160 orbits are made up | `js/globe.js`, `data/land.js` |
| Placement, Next Word, Heart Disease, Insurance | Pictures of their pages; every model runs live at its own address, `vasudevcodereaper.github.io/<repository>/` | `img/placement.webp`, `img/next-word.webp`, `img/heart.webp`, `img/insurance.webp` |
| My first game | The level and the physics read from the Godot project; one recorded run, found by a small search | `data/level.js`, `data/run.js`, `js/cards.js` |
| The map of skills | Written for this page | `data/skills.js`, `js/skills.js` |
| LeetCode | The public profile Vasudev_Varshney | `data/leetcode.js`, `js/results.js` |
| Scrolling and reveals | GSAP with ScrollTrigger and SplitText, and Lenis | `js/motion.js`, `js/lib/` |

Visitors who ask their system for less motion get the same page standing still.

## Rebuild the compiler

With [Emscripten](https://emscripten.org) installed and `hellplusplus` checked out next to this folder:

    F="-std=c++17 -Oz -fexceptions -sMODULARIZE=1 -sEXPORTED_RUNTIME_METHODS=FS,callMain -sINVOKE_RUN=0 -sEXIT_RUNTIME=0 -sALLOW_MEMORY_GROWTH=1 -sENVIRONMENT=web,worker,node -sFILESYSTEM=1 -sSINGLE_FILE=1 -sSINGLE_FILE_BINARY_ENCODE=0"
    S=../hellplusplus/src
    em++ $F -ffp-contract=off '-DHELL_VERSION="0.3.0"' $S/{main,lexer,parser,checker,ir,tensor,runtime}.cpp -sEXPORT_NAME=createHellc -o js/hellc.js

## Credits

Star data from NASA's TESS mission. Game art from Brackeys' Platformer Bundle. Logos from simple-icons (CC0). Movement with GSAP and Lenis. Type: Host Grotesk and JetBrains Mono.
