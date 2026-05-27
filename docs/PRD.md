# Product Requirements Document: Accessible Alarm Clock PWA

## 1. Problem Statement

Existing alarm clock applications rely predominantly on auditory alerts, rendering them ineffective for users with hearing impairments. Conversely, alarm apps that focus on visual cues often lack the tactile or auditory reinforcement needed by users with visual impairments. Deafblind users are almost entirely excluded. There is no mainstream, lightweight, offline-capable alarm clock that combines audio, haptic, and visual alert channels into a single, customizable experience.

The Accessible Alarm Clock addresses this gap by delivering alarms through three independent sensory channels that users can enable or disable according to their needs.

## 2. User Personas

### Persona 1: Priya (Blind User, Age 34)

- **Context:** Works from home. Uses a screen reader (VoiceOver on iPhone) for all digital interactions.
- **Needs:** Spoken time announcements so she knows the exact time without looking at a screen. Escalating audio tones so a gentle alarm wakes her without startling. Full keyboard/screen-reader navigation.
- **Frustrations:** Most alarm apps have unlabeled buttons and inaccessible time pickers. Dismissing or snoozing requires precise tapping she cannot see.

### Persona 2: Marco (Deaf User, Age 27)

- **Context:** College student. Wears hearing aids during the day but removes them at night.
- **Needs:** Strong haptic vibration patterns that intensify until he wakes. High-contrast screen flash visible even in a lit room. Large, easy-to-find Dismiss/Snooze buttons.
- **Frustrations:** Standard phone alarms are inaudible without hearing aids. Visual-only alarms are too subtle.

### Persona 3: Amara (Deafblind User, Age 45)

- **Context:** Uses a Braille display paired with a smartphone. Limited residual vision (can perceive bright flashes at close range).
- **Needs:** All three channels active simultaneously — vibration is primary, bright screen flash is secondary, audio is tertiary for any residual hearing. Simple, predictable UI that does not change layout.
- **Frustrations:** Complex UIs with dynamic content are impossible to navigate on a Braille display. Multi-step dismissal flows cause missed alarms.

## 3. User Stories

1. **As a blind user**, I want the alarm to announce the current time aloud so that I know exactly what time it is when the alarm rings.
2. **As a deaf user**, I want to choose escalating vibration patterns so that the alarm wakes me even if I am in deep sleep.
3. **As a deafblind user**, I want to enable all alert channels simultaneously so that at least one sensory channel reaches me.
4. **As any user**, I want to set multiple alarms with labels so that I can distinguish between wake-up, medication, and meeting reminders.
5. **As any user**, I want to snooze an alarm for a configurable duration so that I can get a few more minutes of rest.
6. **As a screen reader user**, I want all controls to have descriptive ARIA labels so that I can navigate the app without sighted assistance.
7. **As any user**, I want the app to work offline after the first visit so that unreliable internet does not prevent my alarm from ringing.
8. **As a user with low vision**, I want high-contrast colors and large tap targets so that I can interact with the app without straining.
9. **As any user**, I want my alarms and settings to persist across sessions so that I do not have to reconfigure the app every time.
10. **As a user with photosensitive epilepsy**, I want the option to disable screen flashing so that visual alerts do not trigger a seizure.

## 4. Acceptance Criteria

| # | Criterion |
|---|-----------|
| AC-1 | Audio alerts use escalating frequency tones starting at 440 Hz, increasing every 5 seconds. |
| AC-2 | Spoken time announcement occurs at alarm trigger and repeats every 15 seconds. |
| AC-3 | Haptic vibration uses navigator.vibrate() with at least three distinct pattern intensities. |
| AC-4 | Visual flash overlay alternates colors at a configurable rate. |
| AC-5 | Users can independently enable/disable each alert channel (audio, haptic, visual). |
| AC-6 | Snooze duration is configurable (1, 2, 3, 5, 10, or 15 minutes). |
| AC-7 | All interactive elements have ARIA labels and are reachable via keyboard Tab navigation. |
| AC-8 | App passes WCAG 2.1 AA contrast requirements (4.5:1 for normal text, 3:1 for large text). |
| AC-9 | App installs as a PWA and works offline after first load. |
| AC-10 | Alarms and settings persist in LocalStorage across page reloads. |

## 5. Success Metrics

| Metric | Target |
|--------|--------|
| Lighthouse Accessibility score | >= 95 |
| Lighthouse PWA score | >= 90 |
| Time to interactive | < 2 seconds on 3G |
| Alarm trigger accuracy | Within 1 second of scheduled time |
| Keyboard-only task completion (set alarm, dismiss alarm) | 100% achievable |
| Screen reader task completion (VoiceOver, NVDA) | 100% achievable |

## 6. Design Decisions Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-05-26 | Vanilla JS, no framework | Minimizes bundle size for fast load on low-end devices; eliminates framework-specific accessibility pitfalls. |
| 2026-05-26 | Cache-first service worker | Ensures alarms work even when the device is offline or on a flaky connection. |
| 2026-05-26 | Escalating alert intensity | Prevents startle responses; gives the user time to orient before the alarm becomes urgent. |
| 2026-05-26 | CSS `prefers-reduced-motion` respected | Users with vestibular disorders or photosensitive epilepsy are protected from animation-triggered harm. |
| 2026-05-26 | `aria-live="assertive"` for state changes | Ensures screen readers announce alarm events immediately rather than waiting for the user to navigate. |
| 2026-05-26 | 48px minimum tap target | Exceeds WCAG 2.5.5 (44px) to accommodate users with motor impairments. |
