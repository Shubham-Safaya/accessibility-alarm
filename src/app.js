/**
 * Accessible Alarm Clock — Main Application
 *
 * Manages alarm CRUD, scheduling, ringing state machine, settings,
 * and LocalStorage persistence. Coordinates AudioAlert, HapticAlert,
 * and VisualAlert engines.
 *
 * Alarm state machine:
 *   idle  ->  ringing  ->  snoozed  ->  ringing  ->  idle
 *                      ->  idle (dismissed)
 */

(() => {
  'use strict';

  // =====================================================================
  // Constants
  // =====================================================================
  const STORAGE_KEY_ALARMS = 'a11y_alarm_alarms';
  const STORAGE_KEY_SETTINGS = 'a11y_alarm_settings';
  const SNOOZE_MINUTES = 5;
  const CLOCK_TICK_MS = 1000;
  const CHECK_INTERVAL_MS = 1000;

  // =====================================================================
  // Default settings
  // =====================================================================
  const DEFAULT_SETTINGS = {
    audioEnabled: true,
    hapticEnabled: true,
    visualEnabled: true,
    snoozeDuration: SNOOZE_MINUTES,
  };

  // =====================================================================
  // Application state
  // =====================================================================
  let alarms = [];          // Array of alarm objects
  let settings = { ...DEFAULT_SETTINGS };
  let state = 'idle';       // 'idle' | 'ringing' | 'snoozed'
  let ringingAlarmId = null;
  let snoozeTimerId = null;
  let clockTimerId = null;
  let checkTimerId = null;
  let editingAlarmId = null; // null = adding new

  // =====================================================================
  // DOM references
  // =====================================================================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {};

  function cacheDom() {
    dom.clockTime = $('#clock-time');
    dom.clockDate = $('#clock-date');
    dom.alarmList = $('#alarm-list');
    dom.emptyState = $('#alarm-empty');
    dom.addAlarmBtn = $('#add-alarm-btn');
    dom.modalBackdrop = $('#alarm-modal-backdrop');
    dom.modalTitle = $('#alarm-modal-title');
    dom.modalTimeInput = $('#alarm-time-input');
    dom.modalLabelInput = $('#alarm-label-input');
    dom.modalSaveBtn = $('#alarm-modal-save');
    dom.modalCancelBtn = $('#alarm-modal-cancel');
    dom.modalDeleteBtn = $('#alarm-modal-delete');
    dom.settingsAudio = $('#setting-audio');
    dom.settingsHaptic = $('#setting-haptic');
    dom.settingsVisual = $('#setting-visual');
    dom.settingsSnooze = $('#setting-snooze');
    dom.ringingOverlay = $('#ringing-overlay');
    dom.ringingTime = $('#ringing-time');
    dom.ringingLabel = $('#ringing-label');
    dom.dismissBtn = $('#dismiss-btn');
    dom.snoozeBtn = $('#snooze-btn');
    dom.snoozeBanner = $('#snooze-banner');
    dom.snoozeCountdown = $('#snooze-countdown');
    dom.liveRegion = $('#live-region');
  }

  // =====================================================================
  // Utility
  // =====================================================================

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function formatTime12(hours, minutes) {
    const period = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    const m = String(minutes).padStart(2, '0');
    return `${h}:${m} ${period}`;
  }

  function formatTimeHHMM(hours, minutes) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  function announce(message) {
    if (dom.liveRegion) {
      dom.liveRegion.textContent = message;
    }
  }

  // =====================================================================
  // Persistence
  // =====================================================================

  function saveAlarms() {
    try {
      localStorage.setItem(STORAGE_KEY_ALARMS, JSON.stringify(alarms));
    } catch (e) {
      console.error('Failed to save alarms', e);
    }
  }

  function loadAlarms() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_ALARMS);
      if (raw) alarms = JSON.parse(raw);
    } catch (e) {
      console.error('Failed to load alarms', e);
      alarms = [];
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings', e);
    }
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (raw) settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch (e) {
      settings = { ...DEFAULT_SETTINGS };
    }
  }

  // =====================================================================
  // Clock
  // =====================================================================

  function updateClock() {
    const now = new Date();
    dom.clockTime.textContent = formatTime12(now.getHours(), now.getMinutes());

    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dom.clockDate.textContent = now.toLocaleDateString('en-US', options);
  }

  function startClock() {
    updateClock();
    clockTimerId = setInterval(updateClock, CLOCK_TICK_MS);
  }

  // =====================================================================
  // Alarm checking
  // =====================================================================

  function checkAlarms() {
    if (state !== 'idle') return;

    const now = new Date();
    const currentH = now.getHours();
    const currentM = now.getMinutes();

    for (const alarm of alarms) {
      if (!alarm.enabled) continue;
      if (alarm.hours === currentH && alarm.minutes === currentM && !alarm.firedToday) {
        alarm.firedToday = true;
        saveAlarms();
        triggerAlarm(alarm);
        break;
      }
    }

    // Reset firedToday flag when the minute changes
    for (const alarm of alarms) {
      if (alarm.firedToday && (alarm.hours !== currentH || alarm.minutes !== currentM)) {
        alarm.firedToday = false;
      }
    }
  }

  function startAlarmChecker() {
    checkTimerId = setInterval(checkAlarms, CHECK_INTERVAL_MS);
  }

  // =====================================================================
  // Alarm state machine
  // =====================================================================

  function triggerAlarm(alarm) {
    state = 'ringing';
    ringingAlarmId = alarm.id;

    // Update ringing overlay
    dom.ringingTime.textContent = formatTime12(alarm.hours, alarm.minutes);
    dom.ringingLabel.textContent = alarm.label || 'Alarm';
    dom.ringingOverlay.hidden = false;
    dom.ringingOverlay.focus();

    announce(`Alarm ringing: ${alarm.label || 'Alarm'} at ${formatTime12(alarm.hours, alarm.minutes)}`);

    // Start alert channels based on settings
    if (settings.audioEnabled) {
      AudioAlert.start();
    }
    if (settings.hapticEnabled && HapticAlert.isSupported()) {
      HapticAlert.start('escalating');
    }
    if (settings.visualEnabled) {
      VisualAlert.start('normal');
    }
  }

  function dismissAlarm() {
    state = 'idle';
    ringingAlarmId = null;

    AudioAlert.stop();
    HapticAlert.stop();
    VisualAlert.stop();

    dom.ringingOverlay.hidden = true;
    dom.snoozeBanner.hidden = true;

    if (snoozeTimerId) {
      clearTimeout(snoozeTimerId);
      snoozeTimerId = null;
    }

    announce('Alarm dismissed');
  }

  function snoozeAlarm() {
    if (state !== 'ringing') return;

    state = 'snoozed';
    const snoozedId = ringingAlarmId;

    AudioAlert.stop();
    HapticAlert.stop();
    VisualAlert.stop();

    dom.ringingOverlay.hidden = true;
    dom.snoozeBanner.hidden = false;

    const duration = (settings.snoozeDuration || SNOOZE_MINUTES) * 60 * 1000;
    let remaining = duration;

    announce(`Alarm snoozed for ${settings.snoozeDuration || SNOOZE_MINUTES} minutes`);

    // Countdown display
    function updateSnoozeCountdown() {
      const mins = Math.floor(remaining / 60000);
      const secs = Math.floor((remaining % 60000) / 1000);
      dom.snoozeCountdown.textContent = `${mins}:${String(secs).padStart(2, '0')}`;
    }

    updateSnoozeCountdown();
    const countdownTimer = setInterval(() => {
      remaining -= 1000;
      if (remaining <= 0) {
        clearInterval(countdownTimer);
        return;
      }
      updateSnoozeCountdown();
    }, 1000);

    snoozeTimerId = setTimeout(() => {
      clearInterval(countdownTimer);
      dom.snoozeBanner.hidden = true;
      if (state === 'snoozed') {
        state = 'idle';
        const alarm = alarms.find((a) => a.id === snoozedId);
        if (alarm) {
          triggerAlarm(alarm);
        }
      }
    }, duration);
  }

  // =====================================================================
  // Alarm CRUD
  // =====================================================================

  function addAlarm(hours, minutes, label) {
    const alarm = {
      id: generateId(),
      hours,
      minutes,
      label: label || '',
      enabled: true,
      firedToday: false,
    };
    alarms.push(alarm);
    saveAlarms();
    renderAlarms();
    announce(`Alarm added: ${formatTime12(hours, minutes)} ${label}`);
    return alarm;
  }

  function updateAlarm(id, hours, minutes, label) {
    const alarm = alarms.find((a) => a.id === id);
    if (!alarm) return;
    alarm.hours = hours;
    alarm.minutes = minutes;
    alarm.label = label;
    alarm.firedToday = false;
    saveAlarms();
    renderAlarms();
    announce(`Alarm updated: ${formatTime12(hours, minutes)} ${label}`);
  }

  function deleteAlarm(id) {
    const alarm = alarms.find((a) => a.id === id);
    alarms = alarms.filter((a) => a.id !== id);
    saveAlarms();
    renderAlarms();
    if (alarm) {
      announce(`Alarm deleted: ${formatTime12(alarm.hours, alarm.minutes)}`);
    }
  }

  function toggleAlarm(id) {
    const alarm = alarms.find((a) => a.id === id);
    if (!alarm) return;
    alarm.enabled = !alarm.enabled;
    alarm.firedToday = false;
    saveAlarms();
    renderAlarms();
    announce(`Alarm ${alarm.enabled ? 'enabled' : 'disabled'}: ${formatTime12(alarm.hours, alarm.minutes)}`);
  }

  // =====================================================================
  // Rendering
  // =====================================================================

  function renderAlarms() {
    dom.alarmList.innerHTML = '';

    if (alarms.length === 0) {
      dom.emptyState.hidden = false;
      return;
    }

    dom.emptyState.hidden = true;

    // Sort by time
    const sorted = [...alarms].sort((a, b) => a.hours * 60 + a.minutes - (b.hours * 60 + b.minutes));

    sorted.forEach((alarm) => {
      const li = document.createElement('li');
      li.className = 'alarm-item';
      li.setAttribute('role', 'listitem');

      const timeSpan = document.createElement('span');
      timeSpan.className = 'alarm-item-time';
      timeSpan.textContent = formatTime12(alarm.hours, alarm.minutes);

      const labelSpan = document.createElement('span');
      labelSpan.className = 'alarm-item-label';
      labelSpan.textContent = alarm.label || 'Alarm';

      const actions = document.createElement('div');
      actions.className = 'alarm-item-actions';

      // Toggle
      const toggleBtn = document.createElement('button');
      toggleBtn.className = 'alarm-toggle';
      toggleBtn.setAttribute('role', 'switch');
      toggleBtn.setAttribute('aria-checked', alarm.enabled ? 'true' : 'false');
      toggleBtn.setAttribute('aria-label', `${alarm.enabled ? 'Disable' : 'Enable'} alarm at ${formatTime12(alarm.hours, alarm.minutes)}`);
      toggleBtn.addEventListener('click', () => toggleAlarm(alarm.id));

      // Edit
      const editBtn = document.createElement('button');
      editBtn.className = 'btn btn-outline';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', `Edit alarm at ${formatTime12(alarm.hours, alarm.minutes)}`);
      editBtn.addEventListener('click', () => openModal(alarm.id));

      actions.appendChild(toggleBtn);
      actions.appendChild(editBtn);

      li.appendChild(timeSpan);
      li.appendChild(labelSpan);
      li.appendChild(actions);
      dom.alarmList.appendChild(li);
    });
  }

  // =====================================================================
  // Modal
  // =====================================================================

  function openModal(alarmId) {
    editingAlarmId = alarmId || null;

    if (editingAlarmId) {
      const alarm = alarms.find((a) => a.id === editingAlarmId);
      if (!alarm) return;
      dom.modalTitle.textContent = 'Edit Alarm';
      dom.modalTimeInput.value = formatTimeHHMM(alarm.hours, alarm.minutes);
      dom.modalLabelInput.value = alarm.label || '';
      dom.modalDeleteBtn.hidden = false;
    } else {
      dom.modalTitle.textContent = 'Add Alarm';
      dom.modalTimeInput.value = '';
      dom.modalLabelInput.value = '';
      dom.modalDeleteBtn.hidden = true;
    }

    dom.modalBackdrop.hidden = false;
    dom.modalTimeInput.focus();
    trapFocus(dom.modalBackdrop);
  }

  function closeModal() {
    dom.modalBackdrop.hidden = true;
    editingAlarmId = null;
    dom.addAlarmBtn.focus();
  }

  function saveModal() {
    const timeVal = dom.modalTimeInput.value;
    if (!timeVal) {
      dom.modalTimeInput.focus();
      announce('Please enter a time for the alarm');
      return;
    }

    const [h, m] = timeVal.split(':').map(Number);
    const label = dom.modalLabelInput.value.trim();

    if (editingAlarmId) {
      updateAlarm(editingAlarmId, h, m, label);
    } else {
      addAlarm(h, m, label);
    }

    closeModal();
  }

  function deleteFromModal() {
    if (editingAlarmId) {
      deleteAlarm(editingAlarmId);
    }
    closeModal();
  }

  // =====================================================================
  // Focus trap for modals (accessibility)
  // =====================================================================

  function trapFocus(container) {
    const focusable = container.querySelectorAll(
      'button:not([hidden]):not([disabled]), input:not([hidden]):not([disabled]), select:not([hidden]):not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    function handleTab(e) {
      if (e.key !== 'Tab') return;
      if (container.hidden) {
        container.removeEventListener('keydown', handleTab);
        return;
      }
      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    container.addEventListener('keydown', handleTab);
  }

  // =====================================================================
  // Settings
  // =====================================================================

  function renderSettings() {
    dom.settingsAudio.checked = settings.audioEnabled;
    dom.settingsHaptic.checked = settings.hapticEnabled;
    dom.settingsVisual.checked = settings.visualEnabled;
    dom.settingsSnooze.value = String(settings.snoozeDuration);
  }

  function bindSettings() {
    dom.settingsAudio.addEventListener('change', () => {
      settings.audioEnabled = dom.settingsAudio.checked;
      saveSettings();
      announce(`Audio alerts ${settings.audioEnabled ? 'enabled' : 'disabled'}`);
    });

    dom.settingsHaptic.addEventListener('change', () => {
      settings.hapticEnabled = dom.settingsHaptic.checked;
      saveSettings();
      announce(`Haptic alerts ${settings.hapticEnabled ? 'enabled' : 'disabled'}`);
    });

    dom.settingsVisual.addEventListener('change', () => {
      settings.visualEnabled = dom.settingsVisual.checked;
      saveSettings();
      announce(`Visual alerts ${settings.visualEnabled ? 'enabled' : 'disabled'}`);
    });

    dom.settingsSnooze.addEventListener('change', () => {
      const val = parseInt(dom.settingsSnooze.value, 10);
      if (val > 0 && val <= 30) {
        settings.snoozeDuration = val;
        saveSettings();
        announce(`Snooze duration set to ${val} minutes`);
      }
    });
  }

  // =====================================================================
  // Event binding
  // =====================================================================

  function bindEvents() {
    dom.addAlarmBtn.addEventListener('click', () => openModal(null));

    dom.modalSaveBtn.addEventListener('click', saveModal);
    dom.modalCancelBtn.addEventListener('click', closeModal);
    dom.modalDeleteBtn.addEventListener('click', deleteFromModal);

    // Close modal on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!dom.modalBackdrop.hidden) {
          closeModal();
        }
        if (state === 'ringing') {
          snoozeAlarm();
        }
      }
    });

    // Close modal on backdrop click
    dom.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.modalBackdrop) closeModal();
    });

    // Ringing controls
    dom.dismissBtn.addEventListener('click', dismissAlarm);
    dom.snoozeBtn.addEventListener('click', snoozeAlarm);

    // Keyboard shortcut for dismiss (Enter) and snooze (Space) while ringing
    document.addEventListener('keydown', (e) => {
      if (state !== 'ringing') return;
      if (e.key === 'Enter') {
        e.preventDefault();
        dismissAlarm();
      }
    });

    bindSettings();
  }

  // =====================================================================
  // Service Worker registration
  // =====================================================================

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('../sw.js').then((reg) => {
        console.log('Service Worker registered:', reg.scope);
      }).catch((err) => {
        console.warn('Service Worker registration failed:', err);
      });
    }
  }

  // =====================================================================
  // Init
  // =====================================================================

  function init() {
    cacheDom();
    loadAlarms();
    loadSettings();
    renderAlarms();
    renderSettings();
    bindEvents();
    startClock();
    startAlarmChecker();
    registerServiceWorker();

    // Feature-detection warnings
    if (!HapticAlert.isSupported()) {
      console.info('Vibration API not supported on this device — haptic alerts will be skipped.');
    }
    if (!AudioAlert.isSupported()) {
      console.info('Web Audio API not supported — audio alerts will be skipped.');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
