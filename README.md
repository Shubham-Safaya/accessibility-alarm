# Accessible Alarm Clock PWA

[![Deploy to GitHub Pages](https://github.com/Shubham-Safaya/accessibility-alarm/actions/workflows/deploy.yml/badge.svg)](https://github.com/Shubham-Safaya/accessibility-alarm/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![WCAG 2.1 AA](https://img.shields.io/badge/WCAG-2.1%20AA-green.svg)](#accessibility)
[![PWA Ready](https://img.shields.io/badge/PWA-Ready-blueviolet.svg)](#pwa)

A multi-sensory alarm clock designed for users with visual impairments, hearing impairments, or both. It delivers alerts through three independent channels — audio, haptic, and visual — so users can configure the combination that works for their needs.

<!-- Screenshot placeholder: replace with actual screenshot -->
<!-- ![App screenshot](docs/screenshot.png) -->

## Features

- **Audio alerts** — Escalating frequency tones (Web Audio API) and spoken time announcements (Web Speech API) with volume ramping.
- **Haptic alerts** — Vibration patterns via the Vibration API with gentle, urgent, and escalating intensities.
- **Visual alerts** — Full-screen color flash overlay using CSS animations with normal and urgent modes.
- **Multiple alarms** — Create, edit, delete, enable/disable individual alarms with labels.
- **Snooze** — Configurable snooze duration (1 to 15 minutes) with countdown display.
- **Offline support** — Service worker caches all assets; works without an internet connection after first visit.
- **Persistent storage** — Alarms and settings saved to LocalStorage.
- **Keyboard navigable** — Every action is reachable via Tab, Enter, Escape, and Space.
- **Screen reader friendly** — ARIA roles, labels, live regions, and focus management throughout.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Markup | Semantic HTML5 |
| Styles | Vanilla CSS (custom properties, media queries) |
| Logic | Vanilla JavaScript (ES2020, no framework) |
| Audio | Web Audio API, Web Speech API |
| Haptic | Vibration API (`navigator.vibrate`) |
| Offline | Service Worker, Cache API |
| Storage | LocalStorage |
| Deployment | GitHub Pages via GitHub Actions |

## Getting Started

### Prerequisites

A modern browser (Chrome, Edge, Firefox, Safari 16+). No build tools or package managers required.

### Local Development

1. Clone the repository:
   ```bash
   git clone https://github.com/Shubham-Safaya/accessibility-alarm.git
   cd accessibility-alarm
   ```

2. Serve the files with any static HTTP server:
   ```bash
   # Using Python
   python3 -m http.server 8000

   # Or using npx
   npx serve .
   ```

3. Open `http://localhost:8000/src/` in your browser.

### Installing as a PWA

1. Visit the deployed site in Chrome or Edge.
2. Click the install prompt in the address bar (or use the browser menu).
3. The app will install to your home screen and work offline.

## Accessibility

This app targets **WCAG 2.1 Level AA** compliance:

- **Perceivable:** High-contrast colors (4.5:1+ ratio), large text, `aria-live` regions for dynamic content.
- **Operable:** 48px minimum tap targets, full keyboard navigation, skip links, focus trapping in modals.
- **Understandable:** Consistent layout, clear labels, predictable behavior.
- **Robust:** Semantic HTML, ARIA roles and attributes, works with VoiceOver, NVDA, and JAWS.

Additional considerations:
- `prefers-reduced-motion` media query disables animations for users with vestibular disorders.
- `prefers-color-scheme: dark` provides automatic dark mode.
- `forced-colors` media query ensures visibility in Windows High Contrast Mode.

## Project Structure

```
accessibility-alarm/
  src/
    index.html        Main page
    styles.css         High-contrast accessible styles
    app.js             Application logic and state management
    audio.js           Web Audio API + Speech Synthesis engine
    haptic.js          Vibration API patterns
    visual.js          Screen flash overlay
    manifest.json      PWA manifest
  sw.js               Service worker for offline caching
  docs/
    PRD.md             Product Requirements Document
  .github/
    workflows/
      deploy.yml       GitHub Pages deployment
  README.md
  .gitignore
```

## Browser Support

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Web Audio API | Yes | Yes | Yes | Yes |
| Speech Synthesis | Yes | Yes | Yes | Yes |
| Vibration API | Yes | Yes | No | Yes |
| Service Worker | Yes | Yes | Yes | Yes |

Note: The Vibration API is not supported in Safari/iOS. Haptic alerts will be silently skipped on unsupported browsers; audio and visual channels remain fully functional.

## License

MIT
