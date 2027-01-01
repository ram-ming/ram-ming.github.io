# The website of Com-Manding, Ram-Ming, Sys-Torming, Rec-Koning, Cap-Turing and Missile-Ing

https://darkhorizonproject.com/

| File | What it is |
| --- | --- |
| `index.html` | The first page, for all apps |
| `com-manding/index.html`, `ram-ming/index.html`, `sys-torming/index.html`, `rec-koning/index.html`, `cap-turing/index.html`, `missile-ing/index.html` | One page for each app |
| `site.css` | The look they share. `.com` is blue, `.ram` is orange, `.sys` is yellow, `.rec` is red, `.cap` is purple, `.mis` is teal |
| `hole.js` | The black hole behind every page, in the colours of the apps. It stands still for people who switched animations off, and is left out without a graphics card |
| `demo.js` | The live demos, with sample apps |
| `apps.json` | The list of apps that Com-Manding shows. It asks for this file each time it is opened |

**Every download button leads to Com-Manding**, which installs the apps. It finds new versions on GitHub by itself, so nothing here has to change after a release.

**For a new app:** add it to `apps.json`, with a release file of a project of ATLAS-XV on GitHub, and give it a page of its own. `src/Core.cs` of Com-Manding says what each line may hold. One that breaks a rule is left out without a word, so open Com-Manding afterwards and look.
