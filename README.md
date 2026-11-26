# angies.coding2 — portfolio site

A scroll-and-tap portfolio built around a 3D phone: an SMS conversation tells the story from music teacher to app developer, with an Avyra demo and an About Me page.

**This is version 2M.** It is version 2L with the code sorted into separate files. The design and behaviour are the same as 2L; `docs/VERIFICATION-2M.md` shows how that was checked.

Plain HTML, CSS and JavaScript. No build step, no framework, nothing to install.

## Run it locally in VS Code

1. Open the folder `angiescoding2-portfolio-2M` in VS Code (**File → Open Folder…**).
2. VS Code offers to install the recommended extension **Live Server**. Accept. (Or find "Live Server" by Ritwick Dey under Extensions.)
3. Right-click `index.html` and choose **Open with Live Server**. The site opens at `http://127.0.0.1:5500/` and reloads when you save a file.

Without the extension, open a terminal in the folder (**Terminal → New Terminal**) and run:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. This simple server does not support partial file requests, which Safari needs for video, so the About Me video may not play in Safari this way. Chrome is fine, and so is Live Server.

**Do not open `index.html` by double-clicking it.** Browsers block JavaScript modules on `file://` pages, so the 3D phone cannot load. The page still works, but after 8 seconds it shows the simpler fallback phone instead.

The site needs an internet connection for two things, as in 2L: Three.js (from the jsDelivr CDN, fixed at version 0.160.0) and the Google Fonts.

## What is where

```
index.html            the page: header, phone, About Me, menu, and the list of files to load
css/                  styles, numbered in the order they load
  00-page-shell.css     base rules Claude Artifacts used to add around the page
  01-tokens-base.css    colours, fonts and sizes for light and dark theme
  02-header-layout.css  header, navigation, page layout, side panel
  03-phone-stage.css    the phone body and the stage it stands on
  04-phone-screen.css   everything on the phone screen: lock screen, chat, Avyra demo
  05-responsive.css     adjustments for small and large screens
  06-phone-3d.css       how the HTML screen sits on the 3D phone
  07-chat-design.css    the chat's glass look, bubbles, buttons
  08-about.css          About Me page
  09-menu.css           hamburger menu
  10-about-text.css     About Me text: readability and the word-by-word focus effect
js/                   scripts, numbered in the order they load
  01-texts.js           every text in Swedish, English and Spanish
  02-conversation.js    conversation steps, About Me open/close, the pausable clock
  03-phone-motion.js    how the phone turns, tilts and pauses
  04-screens.js         lock screen, clock, chat messages and buttons
  05-avyra-demo.js      the Avyra demo inside the phone
  06-side-panel.js      the text panel beside the phone on wide screens
  07-language.js        language switching
  08-interaction.js     start, taps, swipes, wheel and keys
  09-menu.js            hamburger menu
  10-about.js           About Me: video button, localization, word-by-word reveal
  11-theme.js           light/dark toggle
  12-boot.js            starts everything
  13-phone3d-gate.js    decides between the 3D phone and the fallback phone
  phone3d/              the Three.js phone (ES modules)
    phone3d.js            loads Three.js and draws the phone
    phone-model.js        the phone's shape and materials
    studio.js             lights and reflections
assets/
  images/               lock-screen wallpaper, avatar, video poster
  video/                the About Me video
docs/                 verification report for this version, older notes, a checking tool
```

## Two things to know before editing

**The order of the files matters.** The stylesheets were written so that later ones adjust earlier ones, and the scripts share one global scope, so a function defined in one file is used in others. Keep the order in `index.html` as it is. If you add a file, add it at the end of its list.

**The code is kept exactly as it was in 2L.** Formatting a file (by hand or on save) reflows it completely: the site still works, but Git then shows every line as changed and the comparison with 2L in `docs/tools/` no longer matches. This folder includes `.vscode/settings.json`, which turns off format-on-save here.

Common places to look:

| To change | Open |
| --- | --- |
| Any text or translation | `js/01-texts.js` |
| Colours, fonts, light and dark theme | `css/01-tokens-base.css` |
| The order of the conversation | `js/02-conversation.js` |
| The word-by-word effect (speed, blur, focus line) | `js/10-about.js` and `css/10-about-text.css` |
| The About Me layout | `css/08-about.css` |
| Images and the video | `assets/` |

## Putting it on GitHub

Nothing in this folder publishes anything by itself. When you are ready:

```bash
git init
git add .
git commit -m "angies.coding2 portfolio, version 2M"
git branch -M main
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```

All paths in the project are relative, so the site also works from a subfolder address such as GitHub Pages (`https://<your-user>.github.io/<your-repo>/`).

If the repository is public, everything in the folder is public too, including the notes in `docs/`.

## Left as it was on purpose

These are not mistakes. They were kept so that 2M stays identical to 2L, and they are listed in the verification report:

- The browser tab title still reads "Angiescoding2 Test 2L".
- A few comments in the code mention old locations such as `three/phone3d.js` or `assets/avatar-angie.jpg`. The real references are updated; only the comments are old.
- `assets/images/lockscreen.jpg` is not used by the site any more. It was in 2L, so it is still here.
- One `<meta name="claude:…">` tag in `index.html` only means something inside Claude. It does nothing elsewhere.
- There is no favicon, so the browser shows its default tab icon.
