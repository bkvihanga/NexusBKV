/* Metro City 3D — Full Web Audio API Sound Engine (Zero External MP3s) */
(function () {
  window.MetroCity = window.MetroCity || {};

  function AudioEngine() {
    this.muted = false;
    this.unlocked = false;
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;

    // Continuous beds
    this.ambientGain = null;
    this.engineOsc = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.sirenOsc = null;
    this.sirenGain = null;
    this.sirenPhase = 0;

    // Cadence timers
    this.stepTimer = 0;
    this.clubTimer = 0;
    this.clubStep = 0;
  }

  AudioEngine.prototype.unlock = function () {
    if (this.unlocked && this.ctx) {
      try {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
      } catch (e) {}
      return;
    }
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.85;
      this.masterGain.connect(this.ctx.destination);

      // Shared white noise buffer for footsteps, gunshots, ambient wind/hum, hi-hat
      var len = Math.floor(this.ctx.sampleRate * 1.5);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var data = this.noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      this._initAmbientBed();
      this._initEngineBed();
      this._initSirenBed();

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      this.unlocked = true;
    } catch (e) {
      // Never throw if Web Audio is blocked
    }
  };

  AudioEngine.prototype._initAmbientBed = function () {
    try {
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      var filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 115;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.0;

      src.connect(filter);
      filter.connect(this.ambientGain);
      this.ambientGain.connect(this.masterGain);
      src.start();
    } catch (e) {}
  };

  AudioEngine.prototype._initEngineBed = function () {
    try {
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 48;

      this.engineOsc2 = this.ctx.createOscillator();
      this.engineOsc2.type = 'triangle';
      this.engineOsc2.frequency.value = 96;

      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 240;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc.start();
      this.engineOsc2.start();
    } catch (e) {}
  };

  AudioEngine.prototype._initSirenBed = function () {
    try {
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'triangle';
      this.sirenOsc.frequency.value = 660;

      var filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      filter.Q.value = 1.6;

      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.value = 0;

      this.sirenOsc.connect(filter);
      filter.connect(this.sirenGain);
      this.sirenGain.connect(this.masterGain);
      this.sirenOsc.start();
    } catch (e) {}
  };

  AudioEngine.prototype.setMuted = function (muted) {
    this.muted = !!muted;
    try {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.04);
      }
    } catch (e) {}
  };

  AudioEngine.prototype.playTone = function (freq, duration, type, volume, freqEnd) {
    if (!this.ctx || this.muted || !this.masterGain) return;
    try {
      var now = this.ctx.currentTime;
      var osc = this.ctx.createOscillator();
      var gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      gain.gain.setValueAtTime(volume || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {}
  };

  AudioEngine.prototype.playNoise = function (duration, filterFreq, filterType, volume) {
    if (!this.ctx || this.muted || !this.noiseBuffer || !this.masterGain) return;
    try {
      var now = this.ctx.currentTime;
      var src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      var filter = this.ctx.createBiquadFilter();
      filter.type = filterType || 'bandpass';
      filter.frequency.value = filterFreq || 1200;

      var gain = this.ctx.createGain();
      gain.gain.setValueAtTime(volume || 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, Math.random() * 0.6, duration + 0.02);
    } catch (e) {}
  };

  /* ---------- Per-Frame Continuous Audio Updates ---------- */
  AudioEngine.prototype.updateAmbient = function (active, indoor) {
    if (!this.ambientGain || !this.ctx) return;
    try {
      var target = (!active || this.muted) ? 0 : (indoor ? 0.008 : 0.028);
      this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
    } catch (e) {}
  };

  AudioEngine.prototype.updateFootsteps = function (dt, moving, sprinting, onGround) {
    if (!this.ctx || this.muted || !moving || !onGround) {
      this.stepTimer = 0.08;
      return;
    }
    this.stepTimer -= dt;
    if (this.stepTimer <= 0) {
      this.stepTimer = sprinting ? 0.25 : 0.42;
      var pitch = sprinting ? 105 : 86;
      this.playTone(pitch + Math.random() * 14, 0.055, 'sine', sprinting ? 0.065 : 0.042, 42);
      this.playNoise(0.045, 700 + Math.random() * 300, 'bandpass', sprinting ? 0.032 : 0.02);
    }
  };

  AudioEngine.prototype.updateEngine = function (activeVehicle) {
    if (!this.engineGain || !this.engineOsc || !this.ctx) return;
    try {
      var now = this.ctx.currentTime;
      if (!activeVehicle || this.muted) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.08);
        return;
      }
      var spd = Math.abs(activeVehicle.speed);
      var ratio = Math.min(1, spd / (activeVehicle.maxSpeed || 24));
      var baseFreq = activeVehicle.type === 'tuktuk' ? 68 : 48;
      var targetFreq = baseFreq + ratio * (activeVehicle.type === 'tuktuk' ? 112 : 106);

      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(targetFreq * 2.02, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(200 + ratio * 520, now, 0.08);
      this.engineGain.gain.setTargetAtTime(0.028 + ratio * 0.038, now, 0.08);
    } catch (e) {}
  };

  AudioEngine.prototype.updateSiren = function (dt, wantedLevel, indoor) {
    if (!this.sirenGain || !this.sirenOsc || !this.ctx) return;
    try {
      var now = this.ctx.currentTime;
      if (!wantedLevel || wantedLevel <= 0 || this.muted) {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.12);
        return;
      }
      this.sirenPhase += dt * (2.6 + wantedLevel * 0.45);
      var freq = 640 + (0.5 + 0.5 * Math.sin(this.sirenPhase)) * 340;
      this.sirenOsc.frequency.setTargetAtTime(freq, now, 0.04);
      var vol = indoor ? 0.014 : (0.034 + wantedLevel * 0.009);
      this.sirenGain.gain.setTargetAtTime(vol, now, 0.1);
    } catch (e) {}
  };

  AudioEngine.prototype.updateClubBeat = function (dt, intensity) {
    if (!this.ctx || this.muted || intensity <= 0.04) return;
    this.clubTimer -= dt;
    if (this.clubTimer <= 0) {
      // ~124 BPM eighth-note pulse
      this.clubTimer = 0.242;
      var step = this.clubStep % 8;
      this.clubStep++;

      if (step % 2 === 0) {
        // Punchy sub kick
        this.playTone(128, 0.18, 'sine', 0.13 * intensity, 40);
      } else {
        // Offbeat crisp hi-hat
        this.playNoise(0.055, 6500, 'highpass', 0.04 * intensity);
      }
      if (step === 0 || step === 3 || step === 6) {
        var bassNotes = [55, 55, 65.4, 73.4];
        var bn = bassNotes[Math.floor((this.clubStep / 8) % bassNotes.length)];
        this.playTone(bn, 0.22, 'sawtooth', 0.03 * intensity, bn * 0.98);
      }
    }
  };

  /* ---------- One-Shot SFX ---------- */
  AudioEngine.prototype.punch = function (isKick) {
    this.playNoise(isKick ? 0.16 : 0.09, isKick ? 550 : 950, 'bandpass', isKick ? 0.1 : 0.065);
    this.playTone(isKick ? 115 : 165, isKick ? 0.16 : 0.1, 'triangle', isKick ? 0.18 : 0.12, 42);
  };

  AudioEngine.prototype.hit = function (isHeavy) {
    this.playTone(isHeavy ? 190 : 240, isHeavy ? 0.16 : 0.11, 'square', isHeavy ? 0.11 : 0.08, 52);
    this.playNoise(0.07, 1400, 'bandpass', isHeavy ? 0.09 : 0.06);
  };

  AudioEngine.prototype.gunshot = function (weaponId) {
    var isSmg = weaponId === 'smg';
    this.playNoise(isSmg ? 0.085 : 0.16, isSmg ? 1600 : 1100, 'lowpass', isSmg ? 0.18 : 0.26);
    this.playTone(isSmg ? 220 : 165, isSmg ? 0.075 : 0.14, 'sawtooth', isSmg ? 0.13 : 0.19, 36);
  };

  AudioEngine.prototype.reload = function () {
    this.playTone(420, 0.05, 'square', 0.06, 260);
    var s = this;
    setTimeout(function () { s.playTone(620, 0.07, 'square', 0.07, 880); }, 180);
  };

  AudioEngine.prototype.emptyClick = function () {
    this.playTone(760, 0.035, 'square', 0.05, 420);
  };

  AudioEngine.prototype.horn = function () {
    this.playTone(370, 0.22, 'sawtooth', 0.06);
    this.playTone(466, 0.22, 'sawtooth', 0.05);
  };

  AudioEngine.prototype.cash = function () {
    this.playTone(587, 0.09, 'triangle', 0.09);
    var s = this;
    setTimeout(function () { s.playTone(880, 0.2, 'triangle', 0.1); }, 85);
    setTimeout(function () { s.playTone(1174, 0.24, 'triangle', 0.07); }, 165);
  };

  AudioEngine.prototype.heal = function () {
    this.playTone(440, 0.1, 'sine', 0.08);
    var s = this;
    setTimeout(function () { s.playTone(554, 0.1, 'sine', 0.08); }, 75);
    setTimeout(function () { s.playTone(659, 0.22, 'sine', 0.09); }, 150);
  };

  AudioEngine.prototype.park = function () {
    this.playTone(523, 0.08, 'sine', 0.07);
    var s = this;
    setTimeout(function () { s.playTone(659, 0.14, 'sine', 0.07); }, 95);
  };

  AudioEngine.prototype.door = function () {
    this.playTone(180, 0.12, 'triangle', 0.08, 120);
    this.playNoise(0.08, 600, 'lowpass', 0.04);
  };

  AudioEngine.prototype.missionStart = function () {
    this.playTone(392, 0.12, 'sawtooth', 0.055);
    var s = this;
    setTimeout(function () { s.playTone(523, 0.2, 'sawtooth', 0.065); }, 120);
  };

  AudioEngine.prototype.bustedWasted = function () {
    this.playTone(165, 0.45, 'sawtooth', 0.12, 82);
    var s = this;
    setTimeout(function () { s.playTone(123, 0.65, 'triangle', 0.14, 55); }, 140);
  };

  window.MetroCity.AudioEngine = AudioEngine;
})();
