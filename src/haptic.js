/**
 * Haptic Alert Engine
 *
 * Uses the Vibration API (navigator.vibrate) to deliver tactile
 * feedback in escalating patterns.
 *
 * Pattern types:
 *   gentle    — short pulses with long pauses
 *   urgent    — rapid continuous buzzing
 *   escalating — starts gentle, becomes urgent over time
 *
 * Public API:
 *   HapticAlert.start(patternType)
 *   HapticAlert.stop()
 *   HapticAlert.isSupported()
 */

const HapticAlert = (() => {
  'use strict';

  let intervalId = null;
  let isRunning = false;
  let escalationLevel = 0;

  // Vibration patterns: [vibrate, pause, vibrate, pause, ...]  (ms)
  const PATTERNS = {
    gentle: [200, 800, 200, 800, 200, 1600],
    urgent: [400, 100, 400, 100, 600, 100, 600, 100],
    escalating: [
      // Level 0 — gentle
      [200, 1000, 200, 1000],
      // Level 1 — moderate
      [300, 500, 300, 500, 300, 500],
      // Level 2 — intense
      [400, 200, 400, 200, 400, 200],
      // Level 3 — urgent
      [500, 100, 500, 100, 500, 100, 500, 100],
    ],
  };

  const ESCALATION_INTERVAL = 10000; // ms between escalation steps

  function vibrate(pattern) {
    if (!isSupported()) return;
    navigator.vibrate(pattern);
  }

  function patternDuration(pattern) {
    return pattern.reduce((sum, v) => sum + v, 0);
  }

  function startRepeating(pattern) {
    vibrate(pattern);
    const duration = patternDuration(pattern);
    intervalId = setInterval(() => {
      vibrate(pattern);
    }, duration + 200); // small gap between repetitions
  }

  function start(type) {
    if (isRunning) stop();
    isRunning = true;
    escalationLevel = 0;

    if (type === 'escalating') {
      runEscalating();
    } else {
      const pattern = PATTERNS[type] || PATTERNS.gentle;
      startRepeating(pattern);
    }
  }

  function runEscalating() {
    const levels = PATTERNS.escalating;

    function applyLevel() {
      if (!isRunning) return;
      const level = Math.min(escalationLevel, levels.length - 1);
      // Clear previous repeating vibration
      if (intervalId) clearInterval(intervalId);
      startRepeating(levels[level]);
      escalationLevel++;
    }

    applyLevel();
    intervalId = null; // will be set inside applyLevel -> startRepeating

    // Escalate periodically
    const escTimer = setInterval(() => {
      if (!isRunning) {
        clearInterval(escTimer);
        return;
      }
      if (escalationLevel < levels.length) {
        applyLevel();
      }
    }, ESCALATION_INTERVAL);

    // Store for cleanup — overwrite intervalId so stop() clears repeating vibration
    const originalStop = stop;
    // We just clear the escalation timer in our stop() below.
    // The repeating vibration interval is handled by startRepeating / stop.
  }

  function stop() {
    isRunning = false;
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    if (isSupported()) {
      navigator.vibrate(0); // cancel vibrations
    }
    escalationLevel = 0;
  }

  function isSupported() {
    return 'vibrate' in navigator;
  }

  return { start, stop, isSupported };
})();
