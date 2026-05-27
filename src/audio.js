/**
 * Audio Alert Engine
 *
 * Uses the Web Audio API for escalating frequency tones and the
 * Web Speech API for spoken time announcements. Volume ramps from
 * quiet to loud over the course of the alert.
 *
 * Public API:
 *   AudioAlert.start()   — begin the escalating audio alert
 *   AudioAlert.stop()    — silence everything and release resources
 *   AudioAlert.speakTime(date) — announce the current time once
 */

const AudioAlert = (() => {
  'use strict';

  // ---- State ----
  let audioCtx = null;
  let oscillator = null;
  let gainNode = null;
  let escalationTimer = null;
  let currentFrequency = 440;
  let currentVolume = 0.1;
  let speechUtterance = null;
  let isRunning = false;

  const FREQUENCY_START = 440;      // Hz — A4
  const FREQUENCY_STEP = 80;        // Hz added every interval
  const FREQUENCY_MAX = 1200;       // Hz ceiling
  const VOLUME_START = 0.1;
  const VOLUME_STEP = 0.08;
  const VOLUME_MAX = 0.9;
  const ESCALATION_INTERVAL = 5000; // ms
  const SPEAK_INTERVAL = 15000;     // ms — repeat spoken time

  // ---- Helpers ----

  function getAudioContext() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function formatSpokenTime(date) {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const period = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    const m = minutes < 10 ? `oh ${minutes}` : minutes;
    if (minutes === 0) {
      return `The time is ${h} ${period}`;
    }
    return `The time is ${h} ${m} ${period}`;
  }

  // ---- Tone generation ----

  function startTone() {
    const ctx = getAudioContext();
    gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(currentVolume, ctx.currentTime);
    gainNode.connect(ctx.destination);

    oscillator = ctx.createOscillator();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(currentFrequency, ctx.currentTime);
    oscillator.connect(gainNode);
    oscillator.start();
  }

  function escalate() {
    if (!isRunning) return;

    // Increase frequency
    currentFrequency = Math.min(currentFrequency + FREQUENCY_STEP, FREQUENCY_MAX);
    if (oscillator) {
      const ctx = getAudioContext();
      oscillator.frequency.setValueAtTime(currentFrequency, ctx.currentTime);
    }

    // Increase volume
    currentVolume = Math.min(currentVolume + VOLUME_STEP, VOLUME_MAX);
    if (gainNode) {
      const ctx = getAudioContext();
      gainNode.gain.setValueAtTime(currentVolume, ctx.currentTime);
    }
  }

  // ---- Speech ----

  function speak(text) {
    if (!('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    speechUtterance = new SpeechSynthesisUtterance(text);
    speechUtterance.rate = 0.9;
    speechUtterance.pitch = 1;
    speechUtterance.volume = 1;
    speechUtterance.lang = 'en-US';
    window.speechSynthesis.speak(speechUtterance);
  }

  // ---- Public ----

  function start() {
    if (isRunning) return;
    isRunning = true;

    currentFrequency = FREQUENCY_START;
    currentVolume = VOLUME_START;

    startTone();

    // Speak the time immediately, then on interval
    speakTime(new Date());

    let speakCounter = 0;
    escalationTimer = setInterval(() => {
      escalate();
      speakCounter += ESCALATION_INTERVAL;
      if (speakCounter >= SPEAK_INTERVAL) {
        speakCounter = 0;
        speakTime(new Date());
      }
    }, ESCALATION_INTERVAL);
  }

  function stop() {
    isRunning = false;

    if (escalationTimer) {
      clearInterval(escalationTimer);
      escalationTimer = null;
    }

    if (oscillator) {
      try { oscillator.stop(); } catch (_) { /* already stopped */ }
      oscillator.disconnect();
      oscillator = null;
    }

    if (gainNode) {
      gainNode.disconnect();
      gainNode = null;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    currentFrequency = FREQUENCY_START;
    currentVolume = VOLUME_START;
  }

  function speakTime(date) {
    // Briefly lower the tone so speech is audible
    if (gainNode && audioCtx) {
      gainNode.gain.setValueAtTime(0.03, audioCtx.currentTime);
      setTimeout(() => {
        if (gainNode && audioCtx && isRunning) {
          gainNode.gain.setValueAtTime(currentVolume, audioCtx.currentTime);
        }
      }, 3000);
    }
    speak(formatSpokenTime(date));
  }

  function isSupported() {
    return !!(window.AudioContext || window.webkitAudioContext);
  }

  return { start, stop, speakTime, isSupported };
})();
