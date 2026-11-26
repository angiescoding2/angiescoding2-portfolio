# Verification of version 2M against version 2L

2M is 2L with the code moved into separate files. This report lists what was changed, how it was checked, and every difference found, including small ones.

Tested in headless Chromium with software rendering. Not tested: Safari, a real iPhone, VoiceOver, and loading Three.js and Google Fonts from the internet (the test machine has no access to them; local copies of the same versions were used, as for 2L).

## What was changed

| Change | Detail |
| --- | --- |
| Styles | The one `<style>` block became 10 files in `css/`, cut at 2L's own section comments, linked in the same order |
| Scripts | The main script became 12 files in `js/`, cut the same way, loaded in the same order; the small 3D start script became `js/13-phone3d-gate.js` |
| 3D phone modules | `three/` moved to `js/phone3d/`, files byte-identical |
| Images and video | Moved to `assets/images/` and `assets/video/`, files byte-identical |
| Paths | 3 `url()` paths in CSS, the video `src` and `poster`, and the module tag were updated to the new folders |
| `index.html` | Now a complete HTML page (`<!doctype>`, `<html lang="sv">`, `<head>`, `<body>`), which Claude Artifacts used to add |
| `css/00-page-shell.css` | New file holding the base rules Claude Artifacts used to add around the page, copied exactly |
| Added, not part of the site | `README.md`, `.gitignore`, `.vscode/` (Live Server recommendation, format-on-save off), `docs/` |

No line of CSS or JavaScript was rewritten.

## Checks and results

**1. The files are 2L, cut up (`docs/tools/verify-split.py`).** The script joins the files in load order, undoes the path updates and compares with 2L character by character: 48,313 characters of CSS, 58,423 of JavaScript, 10,538 of markup, plus every moved file byte by byte. 19 of 19 checks pass.

**2. Existing regression suite (42 runs, 1,161 checks).** Same suite as for 2L, with one expectation updated for the new video and poster paths. 41 runs passed. One check in one run failed ("words follow each other at least 55 ms apart", desktop 1440 light): it ran while another test was using the processor. Run again on its own it passed, on 2M and on 2L. Final: 1,161 of 1,161.

**3. Before/after, still screens.** 2L (inside the exact page shell Claude publishes it in) and 2M were driven through the same 28–29 stops: lock screen, chat, chapters, contact, About Me top/middle/bottom, menu, Avyra demo, theme switch, in Swedish, English and Spanish. At each stop every element, its position and size, every computed CSS value and the screenshot were compared.

| Screen | Themes | CSS values compared | Value differences | Pixel differences |
| --- | --- | --- | --- | --- |
| Phone 390×844 | light, dark | 8.9 million | 0 | 0 |
| Small phone 320×568 | light, dark | 8.9 million | 0 | 0 |
| Tablet 820×1180 | light, dark | 8.9 million | 0 | 0 |
| Phone 390×844, fallback phone | light | 4.4 million | 0 | 0 |
| Desktop 1280×800 | light, dark | 8.6 million | 0 | see below |
| Desktop 1440×900 | light, dark | 8.6 million | 0 | see below |
| Desktop, fallback phone | light, dark | 8.5 million | 0 | see below |

Also equal in every run: the 372 stylesheet rules as the browser holds them, all texts in three languages, the conversation steps, the page's global names, and the reveal settings.

**Desktop pixels.** On the desktop sizes, 6 to 11 of 28 screenshots per run differ in small areas (from 4 pixels to about 17,000 of 1–1.3 million), while every CSS value is equal. Comparing 2L with itself gives the same kind and size of differences (8 and 11 of 28 screenshots in the two control runs). So the test setup does not draw the desktop page identically twice, and pixel-exact equality on desktop is not proven by screenshots. It rests on the identical code and identical computed values.

**4. Animations, step by step.** With a clock the test moves by hand, both versions were stepped 0.1 s at a time and compared at each step (phone position, conversation state), and transitions were stopped part-way and compared.

| Run | Time steps | Steps differing | Words revealed | Reveal differences |
| --- | --- | --- | --- | --- |
| Phone 390, dark | 1,346 | 0 | 171 | 0 |
| Tablet 820, light | 1,336 | 0 | 98 | 0 |
| Desktop 1440, light | 1,475 | 49 | 172 | 0 |

- Word-by-word reveal: same words, same order, same delays in every jump; 55 ms between words, 1000 ms per word; waiting words at opacity 0.1 and blur 8px; progress kept when switching to English and Spanish. Screens stopped 0.4 s into the reveal are identical.
- Menu opening, languages unfolding, menu closing, About Me opening and closing, stopped part-way: identical values.
- Desktop: the 49 differing steps are the phone's rotation before the chat starts, off by 0.022° (1 ms). 2L compared with itself shows the same 49. It comes from how the test starts its clock.
- One phone screenshot ("chat started") differs in 11 pixels by one colour step out of 255, while 4 transitions were running. Tablet: 0.
- Video: same file, 910×512, 5.04 s, loads without error in both.

**5. The comparison can see small changes.** A copy of 2M with one spacing value changed by 1 px and one colour by one step was reported as different at all 15 stops.

**6. Running outside Claude.** Served by a real local server from a subfolder (as on GitHub Pages): all files load, no missing files. Opened by double-click (`file://`): the browser blocks the 3D module and the fallback phone appears; chat works.

## Differences from 2L

1. Many small files instead of one. The browser makes about 25 more small requests on first load.
2. `<html lang="sv">` is now in the file. In 2L the script set the same value at start.
3. Tab title unchanged: "Angiescoding2 Test 2L".
4. The `<meta name="claude:viewport-fit-sides">` tag is kept; it has no effect outside Claude.
5. Comments that mention old paths were not edited (`three/phone3d.js` in `js/03-phone-motion.js` and `css/06-phone-3d.css`, `assets/avatar-angie.jpg` in `css/07-chat-design.css`).
6. `assets/images/lockscreen.jpg` is unused, as in 2L.
7. No favicon. Claude supplied the tab icon before.
8. Safe-area padding (`env(safe-area-inset-*)`) is in the page shell as before, but its effect on a real iPhone outside Claude was not tested.
9. 2L's test screenshots (`docs/screenshots-2L`, 2 MB) were not copied. 2L's notes are in `docs/history/`.

Carried over unchanged from 2L: reopening About Me keeps the old scroll position when animations are on.
