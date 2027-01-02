# The website of DarkHorizon Project

https://darkhorizonproject.com/

| File | What it is |
| --- | --- |
| `index.html` | The front page, for all projects |
| `apps/index.html` | The page of the apps for Windows, with the live demos |
| `com-manding/`, `ram-ming/`, `sys-torming/`, `rec-koning/`, `cap-turing/`, `missile-ing/` | One page for each app |
| `dark-horizon-code/`, `animations/`, `sculpt-ing/` | One page for each of these projects. `animations/viewer/` plays the clips, with [three.js](https://threejs.org/) |
| `knightwalker/` | The website of Knightwalker, as its own project makes it. **Do not change it here**, it is written over |
| `side.html`, `side.css` | The bar on top of every page, the panel with all projects that its button opens, and the letters |
| `count.html` | Counts the visits, with Cloudflare Web Analytics and without cookies. It is not on the pages of Knightwalker, which promise "no tracking" |
| `side.py` | Puts that bar and the counter into every page, and brings in the website of Knightwalker |
| `site.css` | The look the pages share. Each project has a class with its colour |
| `hole.js` | The black hole in the first screen: in the colours of the apps on the front page, in the colour of the project on its own page. It stands still for people who switched animations off, and is left out without a graphics card |
| `name.js` | The small hole in the name on the front page, which bends the letters and follows the pointer |
| `fonts/` | Archivo, under the SIL Open Font License |
| `demo.js` | The live demos, with sample apps |
| `apps.json` | The list of apps that Com-Manding shows. It asks for this file each time it is opened |

**Every download button of the apps leads to Com-Manding**, which installs them. It finds new versions on GitHub by itself, so nothing here has to change after a release.

**The address for visitors** is support@ at this domain. It stands in `#contact` of the front page, and Cloudflare sends what arrives there on to ATLAS-XV.

**For a new project:** give it a page with the two lines `<!-- projects --><!-- /projects -->` after `<body>`, a line in `side.html` and a colour in `side.css`, then run `python side.py`. Show it on the front page too.

**For a new app:** do the same, and add it to `apps.json`, with a release file of a project of ATLAS-XV on GitHub. `src/Core.cs` of Com-Manding says what each line may hold. One that breaks a rule is left out without a word, so open Com-Manding afterwards and look.

**Knightwalker:** `.github/workflows/knightwalker.yml` looks four times a day whether its website has changed, and renews the copy here. To do it at once, run that workflow by hand on GitHub.

Knightwalker and Dark Horizon Code are not open source: their pictures and texts belong to ATLAS-XV, and parts of Knightwalker to the people named in its credits. The animations and the picture of Sculpt-Ing are CC0.
