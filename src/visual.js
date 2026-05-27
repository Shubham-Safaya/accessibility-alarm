/**
 * Visual Alert Engine
 *
 * Uses CSS class toggles to produce screen-flash patterns for users
 * who are deaf or hard of hearing.
 *
 * Public API:
 *   VisualAlert.start(intensity)  — 'normal' | 'urgent'
 *   VisualAlert.stop()
 *   VisualAlert.isSupported()     — always true (fallback-safe)
 */

const VisualAlert = (() => {
  'use strict';

  let overlay = null;
  let isRunning = false;

  function getOverlay() {
    if (!overlay) {
      overlay = document.getElementById('flash-overlay');
    }
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'flash-overlay';
      overlay.className = 'flash-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      document.body.appendChild(overlay);
    }
    return overlay;
  }

  function start(intensity) {
    if (isRunning) stop();
    isRunning = true;

    const el = getOverlay();
    el.classList.remove('active', 'urgent');

    if (intensity === 'urgent') {
      el.classList.add('urgent');
    } else {
      el.classList.add('active');
    }
  }

  function stop() {
    isRunning = false;
    const el = getOverlay();
    el.classList.remove('active', 'urgent');
  }

  function isSupported() {
    // Visual flash is pure CSS — always available
    return true;
  }

  return { start, stop, isSupported };
})();
