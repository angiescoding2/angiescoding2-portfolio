# AngiesCoding2

### Where creativity meets code.

**Mobile App Development · UX/UI Design · Creative Web Development**

## About the project

AngiesCoding2 is my personal interactive developer portfolio — a space where I bring together creativity, design and programming.

Coming from a background in music and education, I've always been fascinated by the process of turning ideas into experiences. Today, as a mobile app development student, I'm exploring how technology can become another form of creative expression.

Rather than building a traditional portfolio, I wanted to create something that feels personal, interactive and memorable.

The result is a portfolio built around a 3D smartphone, where visitors can explore my story, discover my projects and experience my development journey through an interactive conversation.

## Features

- Interactive 3D smartphone with realistic materials, lighting and reflections.
- Conversation-based storytelling experience.
- Scroll, drag, tap and swipe interactions.
- Interactive Avyra app demo.
- Responsive layouts for mobile, tablet and desktop.
- Light and dark themes.
- Multilingual support: English, Swedish and Spanish.
- Animated About Me section with video and word-by-word text reveal.
- Fallback phone interface when the 3D experience cannot be loaded.

## Tech stack

| Technology | Purpose |
|---|---|
| HTML5 | Structure and content |
| CSS3 | Styling, responsive design and animations |
| JavaScript | Application logic and user interactions |
| Three.js | 3D modelling, rendering and lighting |
| Git & GitHub | Version control and project development |
| Visual Studio Code | Development environment |

The portfolio is built with vanilla HTML, CSS and JavaScript, without a frontend framework or build process.

Three.js version 0.160.0 is loaded through the jsDelivr CDN. Google Fonts is used for typography.

## Architecture

The project is organized into separate files to improve readability, maintainability and future development while preserving the original design and functionality.

| File or directory | Responsibility |
|---|---|
| `index.html` | Main structure and resource loading |
| `css/` | Styling, design tokens, layouts and animations |
| `js/` | Application logic, navigation and interactions |
| `js/phone3d/` | 3D phone model, rendering and lighting |
| `assets/images/` | Images, wallpapers and visual assets |
| `assets/video/` | About Me video |
| `.vscode/` | Development environment configuration |
| `.gitignore` | Version control exclusions |

### Core JavaScript modules

| Module | Responsibility |
|---|---|
| `01-texts.js` | Translations and multilingual content |
| `02-conversation.js` | Conversation flow |
| `03-phone-motion.js` | Phone rotation and movement |
| `04-screens.js` | Lock screen and chat interface |
| `05-avyra-demo.js` | Interactive Avyra experience |
| `06-side-panel.js` | Desktop content panel |
| `07-language.js` | Language switching |
| `08-interaction.js` | Touch, mouse and keyboard interactions |
| `09-menu.js` | Navigation menu |
| `10-about.js` | About Me interactions and animations |
| `11-theme.js` | Theme switching |
| `12-boot.js` | Application initialization |
| `13-phone3d-gate.js` | 3D loading and fallback handling |

### 3D architecture

| Module | Responsibility |
|---|---|
| `phone3d.js` | Three.js initialization and rendering |
| `phone-model.js` | Smartphone geometry and materials |
| `studio.js` | Lighting and reflections |

The CSS and JavaScript loading order is intentional and should be preserved. Classic JavaScript files currently share a global scope, while the Three.js implementation uses ES modules.

## Getting started

No package installation or build process is required.

1. Open the project folder in Visual Studio Code.
2. Install the Live Server extension by Ritwick Dey.
3. Right-click `index.html`.
4. Select **Open with Live Server**.

The portfolio will open in your browser.

A local HTTP server is required for JavaScript modules to load correctly. Opening the HTML file directly may activate the fallback phone experience instead.

An internet connection is required to load Three.js and Google Fonts.

## Development & testing

Version 2M introduces a more structured file architecture while preserving the visual design and functionality of the previous version.

The refactoring was accompanied by regression checks, visual comparisons and interaction testing across desktop, tablet and mobile viewport sizes.

Further testing on physical devices, additional browsers and accessibility features is part of the ongoing development process.

## Roadmap

- [x] Interactive 3D smartphone
- [x] Conversation-based portfolio experience
- [x] Avyra app demonstration
- [x] Multilingual support
- [x] Light and dark themes
- [x] Responsive layouts
- [x] Modular file organization
- [ ] Interactive project gallery
- [ ] CartNote — Android development project
- [ ] Jorges Lastbilar — client website
- [ ] Individual project case studies
- [ ] Expanded accessibility and performance testing
- [ ] Official portfolio launch

## About me

I'm a mobile app development student with a background in music and education, a passion for UX/UI design and a curiosity for how things work behind the screen.

AngiesCoding2 is more than a portfolio. It is a living documentation of my growth as a developer, designer and creative thinker.

I believe that learning is a continuous process, and this portfolio will evolve alongside me — one idea, one project and one line of code at a time.

## Let's connect

- GitHub: [angiescoding2](https://github.com/angiescoding2)
- Email: angies.coding2@gmail.com

---

**Designed with curiosity. Built with purpose. Evolving with every line of code.**

AngiesCoding2