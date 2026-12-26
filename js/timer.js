// Timestamp-accurate Smart Rest Timer (2–3 min dual-zone & 2 min flat)
// Web Audio API chimes (zero external audio files) + Vibration + Screen Wake Lock

class RestTimerController {
  constructor() {
    this.state = {
      active: false,
      exerciseName: '',
      setLabel: '',
      minRestSec: 120,
      maxRestSec: 180,
      startedAt: 0,
      minAlertFired: false,
      maxAlertFired: false,
      elapsedSec: 0,
      phase: 'resting' // 'resting' | 'ready' | 'done'
    };
    this.intervalId = null;
    this.listeners = new Set();
    this.audioCtx = null;
    this.wakeLock = null;
    this.getSettings = () => ({ soundEnabled: true, vibrationEnabled: true });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (this.state.active) {
          this.tick();
          this.acquireWakeLock();
        }
      }
    });
  }

  configure(getSettingsFn) {
    this.getSettings = getSettingsFn;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => this.listeners.delete(fn);
  }

  emit() {
    const snap = this.getSnapshot();
    for (const fn of this.listeners) fn(snap);
  }

  getSnapshot() {
    const s = this.state;
    const isWindow = s.maxRestSec > s.minRestSec;
    const remainingToMin = Math.max(0, Math.ceil(s.minRestSec - s.elapsedSec));
    const remainingToMax = Math.max(0, Math.ceil(s.maxRestSec - s.elapsedSec));

    let displaySec = remainingToMin;
    let progress = s.minRestSec > 0 ? Math.min(1, s.elapsedSec / s.minRestSec) : 1;

    if (isWindow && s.phase === 'ready') {
      displaySec = remainingToMax;
      const windowDur = s.maxRestSec - s.minRestSec;
      progress = windowDur > 0 ? Math.min(1, (s.elapsedSec - s.minRestSec) / windowDur) : 1;
    } else if (s.phase === 'done') {
      displaySec = 0;
      progress = 1;
    }

    return {
      ...s,
      isWindow,
      remainingToMin,
      remainingToMax,
      displaySec,
      progress
    };
  }

  unlockAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.audioCtx) this.audioCtx = new AudioCtx();
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
    } catch {
      // AudioContext unavailable
    }
  }

  playTone(pattern = 'gentle') {
    const settings = this.getSettings();
    if (settings?.vibrationEnabled && navigator.vibrate) {
      try {
        if (pattern === 'gentle') navigator.vibrate([120, 80, 120]);
        else navigator.vibrate([220, 90, 220, 90, 260]);
      } catch {
        // Ignore vibrate errors
      }
    }

    if (!settings?.soundEnabled) return;
    try {
      this.unlockAudio();
      if (!this.audioCtx) return;
      const now = this.audioCtx.currentTime;

      const beep = (freq, startOffset, dur, gainPeak = 0.16) => {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + dur + 0.02);
      };

      if (pattern === 'gentle') {
        // Soft ocean-teal ready chime (C5 -> G5)
        beep(523.25, 0, 0.22, 0.14);
        beep(783.99, 0.2, 0.3, 0.16);
      } else {
        // Firm start-next-set triple chime (E5 -> G5 -> C6)
        beep(659.25, 0, 0.18, 0.18);
        beep(783.99, 0.18, 0.18, 0.18);
        beep(1046.5, 0.36, 0.38, 0.22);
      }
    } catch {
      // Ignore audio errors
    }
  }

  async acquireWakeLock() {
    try {
      if ('wakeLock' in navigator && !this.wakeLock) {
        this.wakeLock = await navigator.wakeLock.request('screen');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
        });
      }
    } catch {
      // Wake lock denied or unsupported
    }
  }

  async releaseWakeLock() {
    try {
      if (this.wakeLock) {
        await this.wakeLock.release();
        this.wakeLock = null;
      }
    } catch {
      this.wakeLock = null;
    }
  }

  start({ exerciseName, setLabel, minRestSec = 120, maxRestSec = 180 }) {
    this.unlockAudio();
    this.stop(false);

    this.state = {
      active: true,
      exerciseName: exerciseName || 'Rest',
      setLabel: setLabel || '',
      minRestSec,
      maxRestSec: Math.max(minRestSec, maxRestSec),
      startedAt: Date.now(),
      minAlertFired: false,
      maxAlertFired: false,
      elapsedSec: 0,
      phase: 'resting'
    };

    this.acquireWakeLock();
    this.intervalId = setInterval(() => this.tick(), 250);
    this.emit();
  }

  adjust(deltaSec) {
    if (!this.state.active) return;
    // Positive deltaSec adds more rest time (shifts startedAt forward, capped so elapsed >= 0)
    const newMin = Math.max(15, this.state.minRestSec + deltaSec);
    const diff = this.state.maxRestSec - this.state.minRestSec;
    this.state.minRestSec = newMin;
    this.state.maxRestSec = Math.max(newMin, newMin + diff);

    if (this.state.elapsedSec < this.state.minRestSec) {
      this.state.minAlertFired = false;
      this.state.maxAlertFired = false;
      this.state.phase = 'resting';
    } else if (this.state.elapsedSec < this.state.maxRestSec) {
      this.state.maxAlertFired = false;
      this.state.phase = 'ready';
    }
    this.tick();
  }

  tick() {
    if (!this.state.active) return;
    const elapsed = (Date.now() - this.state.startedAt) / 1000;
    this.state.elapsedSec = Math.max(0, elapsed);

    const isWindow = this.state.maxRestSec > this.state.minRestSec;

    if (isWindow) {
      if (elapsed >= this.state.maxRestSec) {
        this.state.phase = 'done';
        if (!this.state.maxAlertFired) {
          this.state.maxAlertFired = true;
          this.state.minAlertFired = true;
          this.playTone('firm');
        }
      } else if (elapsed >= this.state.minRestSec) {
        this.state.phase = 'ready';
        if (!this.state.minAlertFired) {
          this.state.minAlertFired = true;
          this.playTone('gentle');
        }
      } else {
        this.state.phase = 'resting';
      }
    } else {
      if (elapsed >= this.state.minRestSec) {
        this.state.phase = 'done';
        if (!this.state.maxAlertFired) {
          this.state.maxAlertFired = true;
          this.state.minAlertFired = true;
          this.playTone('firm');
        }
      } else {
        this.state.phase = 'resting';
      }
    }

    this.emit();
  }

  stop(emitUpdate = true) {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.state.active = false;
    if (emitUpdate) this.emit();
  }
}

export function formatTimeMMSS(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export const restTimer = new RestTimerController();
