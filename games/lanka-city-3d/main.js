/* Metro City 3D — Phase 3 Main Controller: Audio, Interiors, Living City, Weapons & Wanted */
(function () {
  window.MetroCity = window.MetroCity || {};

  var SAVE_KEY = 'metro_city_save_v3';
  var LEGACY_KEYS = ['metro_city_save_v2', 'metro_city_save_v1'];

  var FOOD_ITEMS = {
    pork_bun: { name: 'Pork Curry Bun / Roast Pork', price: 25, hp: 50, energy: 30, boost: 0 },
    chicken_soup: { name: 'Hot Chicken Soup', price: 15, hp: 30, energy: 60, boost: 0 },
    kottu: { name: 'Kottu / Fried Rice', price: 35, hp: 100, energy: 100, boost: 20 }
  };

  var SNACK_ITEMS = {
    water: { name: 'Bottled Water', price: 8, hp: 0, energy: 20 },
    chips: { name: 'Spicy Chips', price: 12, hp: 20, energy: 15 }
  };

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerpAngle(current, target, t) {
    return current + normalizeAngle(target - current) * Math.min(1, t);
  }

  function Game() {
    this.container = document.getElementById('game-container');
    if (typeof THREE === 'undefined') {
      var err = document.getElementById('error-banner');
      if (err) err.classList.remove('hidden');
      var br = document.getElementById('btn-reload');
      if (br) br.addEventListener('click', function () { window.location.reload(); });
      return;
    }

    this.audio = new window.MetroCity.AudioEngine();
    this.hud = new window.MetroCity.HUD();
    this.keys = {};
    this.particles = [];
    this.tracers = [];
    this.elapsed = 0;
    this.lastTime = 0;
    this.started = false;
    this.transitioning = false;
    this.statusLock = false;
    this.fireHeld = false;

    // Camera state
    this.camYaw = 0;
    this.camPitch = 0.34;
    this.camDist = 7.4;
    this.zoomOffset = 0;
    this.camTarget = new THREE.Vector3(-50, 1.8, 32);
    this.pointerLocked = false;
    this.isDragging = false;
    this.dragMoved = 0;
    this.pointerDownTime = 0;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.lastMouseMoveTime = 0;

    // Touch state
    this.touchMode = false;
    this.touchInput = {
      joyX: 0, joyY: 0, joyPointerId: null,
      camPointerId: null, camLastX: 0, camLastY: 0,
      run: false, jump: false, gas: false, brake: false, fire: false
    };

    this._initRenderer();
    this.world = new window.MetroCity.World(this.scene);
    this.player = new window.MetroCity.Player(this.scene);
    this.vehicleManager = new window.MetroCity.VehicleManager(this.scene);
    this.cityLife = new window.MetroCity.CityLifeManager(this.scene, this.world);
    this.missions = new window.MetroCity.MissionManager(this.scene, this.world);

    this._loadProgress();
    this._bindEvents();
    this._bindTouchControls();

    var self = this;
    this.hud.bindWeaponSelect(function (id) {
      if (self.player.equipWeapon(id)) {
        self.audio.park();
      } else {
        self.hud.showToast('Visit Ironclad Armory (West) to unlock ' + id.toUpperCase() + '!', 'warning');
      }
    });

    var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (isTouch && window.innerWidth <= 1024) this._setTouchMode(true);

    this.hud.updateStats(this.player);
    this.hud.updateWeapons(this.player);
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  Game.prototype._initRenderer = function () {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2d2342);
    this.scene.fog = new THREE.FogExp2(0x3a2a47, 0.0052);

    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / Math.max(1, window.innerHeight), 0.2, 460);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (typeof THREE.ACESFilmicToneMapping !== 'undefined') {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
    }
    this.container.appendChild(this.renderer.domElement);

    var hemi = new THREE.HemisphereLight(0x88a2d8, 0x3b2c35, 0.74);
    this.scene.add(hemi);

    this.sun = new THREE.DirectionalLight(0xffbe88, 1.05);
    this.sun.position.set(55, 78, 45);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.width = 2048;
    this.sun.shadow.mapSize.height = 2048;
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 220;
    var sd = 68;
    this.sun.shadow.camera.left = -sd;
    this.sun.shadow.camera.right = sd;
    this.sun.shadow.camera.top = sd;
    this.sun.shadow.camera.bottom = -sd;
    this.sun.shadow.bias = -0.0006;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    var rim = new THREE.DirectionalLight(0x38bdf8, 0.35);
    rim.position.set(-70, 40, -90);
    this.scene.add(rim);
  };

  Game.prototype._exitPointerLock = function () {
    try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (e) {}
  };

  Game.prototype._requestPointerLock = function () {
    if (this.touchMode || !this.started || this._isAnyOverlayOpen()) return;
    try {
      var el = this.renderer.domElement;
      if (el && el.requestPointerLock && document.pointerLockElement !== el) {
        var r = el.requestPointerLock();
        if (r && typeof r.catch === 'function') r.catch(function () {});
      }
    } catch (e) {}
  };

  Game.prototype._isAnyOverlayOpen = function () {
    var helpModal = document.getElementById('help-modal');
    var helpOpen = helpModal && !helpModal.classList.contains('hidden');
    return !this.started || this.statusLock || helpOpen || this.hud.isFoodMenuOpen() || this.hud.isGunMenuOpen() || this.hud.isMartMenuOpen();
  };

  Game.prototype._startGame = function () {
    if (this.started) return;
    this.started = true;
    this.audio.unlock();

    var ts = document.getElementById('title-screen');
    if (ts) ts.classList.add('hidden');
    var hud = document.getElementById('hud');
    if (hud) hud.classList.remove('hidden');
    var wm = document.getElementById('watermark');
    if (wm) wm.classList.remove('hidden');

    this.camYaw = 0;
    this.camPitch = 0.32;
    this.camTarget.set(this.player.position.x, 1.75, this.player.position.z);
    this.hud.showToast('Welcome to Metro City 3D! Hospital is north across the avenue.', 'info');
  };

  Game.prototype._setTouchMode = function (on) {
    this.touchMode = !!on;
    document.body.classList.toggle('touch-active', this.touchMode);
    var tc = document.getElementById('touch-controls');
    if (tc) tc.classList.toggle('hidden', !this.touchMode);
    var btn = document.getElementById('btn-touch');
    if (btn) btn.classList.toggle('active', this.touchMode);
    if (this.touchMode) this._exitPointerLock();
  };

  Game.prototype._bindEvents = function () {
    var self = this;

    var btnPlay = document.getElementById('btn-play');
    if (btnPlay) btnPlay.addEventListener('click', function () { self._startGame(); });

    window.addEventListener('resize', function () {
      self.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      self.camera.updateProjectionMatrix();
      self.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    document.addEventListener('pointerlockchange', function () {
      self.pointerLocked = (document.pointerLockElement === self.renderer.domElement);
    });

    window.addEventListener('keydown', function (e) {
      var code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(code) !== -1) e.preventDefault();
      var wasDown = !!self.keys[code];
      self.keys[code] = true;
      if (wasDown) return;

      self.audio.unlock();

      if (!self.started) {
        if (code === 'Enter' || code === 'Space') self._startGame();
        return;
      }

      if (self.hud.isFoodMenuOpen()) {
        if (code === 'Digit1') self._buyFood('pork_bun');
        else if (code === 'Digit2') self._buyFood('chicken_soup');
        else if (code === 'Digit3') self._buyFood('kottu');
        else if (code === 'Escape' || code === 'KeyE') self.hud.closeFoodMenu();
        return;
      }

      if (self.hud.isGunMenuOpen()) {
        if (code === 'Digit1') self._buyGunOrAmmo('pistol');
        else if (code === 'Digit2') self._buyGunOrAmmo('smg');
        else if (code === 'Escape' || code === 'KeyE') self.hud.closeGunMenu();
        return;
      }

      if (self.hud.isMartMenuOpen()) {
        if (code === 'Escape' || code === 'KeyE') self.hud.closeMartMenu();
        return;
      }

      if (code === 'Digit1') self.player.equipWeapon('fists');
      else if (code === 'Digit2') { if (!self.player.equipWeapon('pistol')) self.hud.showToast('Buy Pistol ($150) at Ironclad Armory!', 'warning'); }
      else if (code === 'Digit3') { if (!self.player.equipWeapon('smg')) self.hud.showToast('Buy SMG ($350) at Ironclad Armory!', 'warning'); }
      else if (code === 'KeyR') { if (self.player.startReload()) self.audio.reload(); }
      else if (code === 'KeyE') self._triggerCurrentAction();
      else if (code === 'KeyF') self._tryAttackOrShoot();
      else if (code === 'KeyG' && self.player.inVehicle) {
        self.audio.horn();
        self.hud.showToast('Beep beep!', 'info');
      } else if (code === 'KeyH') self._toggleHelp();
      else if (code === 'Escape') {
        var modal = document.getElementById('help-modal');
        if (modal && !modal.classList.contains('hidden')) modal.classList.add('hidden');
      }
    });

    window.addEventListener('keyup', function (e) { self.keys[e.code] = false; });

    var dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', function (e) {
      if (!self.started || self._isAnyOverlayOpen()) return;
      self.audio.unlock();

      if (e.pointerType === 'touch') {
        if (self.touchInput.camPointerId === null) {
          self.touchInput.camPointerId = e.pointerId;
          self.touchInput.camLastX = e.clientX;
          self.touchInput.camLastY = e.clientY;
        }
        return;
      }

      if (e.button === 0) self.fireHeld = true;

      if (self.pointerLocked) {
        if (e.button === 0) self._tryAttackOrShoot();
        return;
      }

      self.isDragging = true;
      self.dragMoved = 0;
      self.pointerDownTime = performance.now();
      self.lastPointerX = e.clientX;
      self.lastPointerY = e.clientY;
    });

    window.addEventListener('pointermove', function (e) {
      if (!self.started) return;
      if (e.pointerType === 'touch' && e.pointerId === self.touchInput.camPointerId) {
        var tdx = e.clientX - self.touchInput.camLastX;
        var tdy = e.clientY - self.touchInput.camLastY;
        self.touchInput.camLastX = e.clientX;
        self.touchInput.camLastY = e.clientY;
        self.camYaw -= tdx * 0.0068;
        self.camPitch = Math.max(0.14, Math.min(1.08, self.camPitch + tdy * 0.0052));
        self.lastMouseMoveTime = performance.now();
        return;
      }
      if (self.pointerLocked) {
        self.camYaw -= (e.movementX || 0) * 0.0038;
        self.camPitch = Math.max(0.14, Math.min(1.08, self.camPitch + (e.movementY || 0) * 0.003));
        self.lastMouseMoveTime = performance.now();
        return;
      }
      if (self.isDragging) {
        var dx = e.clientX - self.lastPointerX;
        var dy = e.clientY - self.lastPointerY;
        self.lastPointerX = e.clientX;
        self.lastPointerY = e.clientY;
        self.dragMoved += Math.abs(dx) + Math.abs(dy);
        self.camYaw -= dx * 0.006;
        self.camPitch = Math.max(0.14, Math.min(1.08, self.camPitch + dy * 0.0046));
        self.lastMouseMoveTime = performance.now();
      }
    });

    window.addEventListener('pointerup', function (e) {
      if (e.button === 0) self.fireHeld = false;
      if (e.pointerId === self.touchInput.camPointerId) {
        self.touchInput.camPointerId = null;
        return;
      }
      if (!self.isDragging) return;
      self.isDragging = false;
      var ms = performance.now() - self.pointerDownTime;
      if (e.button === 0 && self.dragMoved < 6 && ms < 260 && self.started && !self._isAnyOverlayOpen()) {
        self._tryAttackOrShoot();
        if (!self.touchMode) self._requestPointerLock();
      }
    });

    dom.addEventListener('wheel', function (e) {
      if (!self.started) return;
      e.preventDefault();
      self.zoomOffset = Math.max(-2.5, Math.min(6.5, self.zoomOffset + e.deltaY * 0.006));
    }, { passive: false });

    // HUD buttons (blur after click so keys stay cleanly bound to gameplay)
    var btnTouch = document.getElementById('btn-touch');
    if (btnTouch) btnTouch.addEventListener('click', function () { self._setTouchMode(!self.touchMode); btnTouch.blur(); });

    var btnSound = document.getElementById('btn-sound');
    if (btnSound) {
      btnSound.addEventListener('click', function () {
        self.audio.unlock();
        self.audio.setMuted(!self.audio.muted);
        btnSound.textContent = self.audio.muted ? '🔇' : '🔊';
        btnSound.blur();
      });
    }

    var btnHelp = document.getElementById('btn-help');
    if (btnHelp) btnHelp.addEventListener('click', function () { self._toggleHelp(); btnHelp.blur(); });
    var btnCloseHelp = document.getElementById('btn-close-help');
    if (btnCloseHelp) btnCloseHelp.addEventListener('click', function () { self._toggleHelp(false); });
    var btnResume = document.getElementById('btn-resume');
    if (btnResume) btnResume.addEventListener('click', function () { self._toggleHelp(false); });
    var btnResetSave = document.getElementById('btn-reset-save');
    if (btnResetSave) btnResetSave.addEventListener('click', function () { self._resetGame(); self._toggleHelp(false); });
  };

  Game.prototype._bindTouchControls = function () {
    var self = this;
    var joy = document.getElementById('touch-joystick');
    var knob = document.getElementById('touch-stick-knob');
    if (joy && knob) {
      var maxR = 44;
      function upd(cx, cy) {
        var r = joy.getBoundingClientRect();
        var dx = cx - (r.left + r.width * 0.5), dy = cy - (r.top + r.height * 0.5);
        var d = Math.hypot(dx, dy);
        if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
        knob.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
        self.touchInput.joyX = dx / maxR;
        self.touchInput.joyY = -dy / maxR;
      }
      joy.addEventListener('pointerdown', function (e) {
        e.stopPropagation(); e.preventDefault();
        self.audio.unlock();
        self.touchInput.joyPointerId = e.pointerId;
        if (joy.setPointerCapture) joy.setPointerCapture(e.pointerId);
        upd(e.clientX, e.clientY);
      });
      joy.addEventListener('pointermove', function (e) {
        if (e.pointerId !== self.touchInput.joyPointerId) return;
        e.stopPropagation(); upd(e.clientX, e.clientY);
      });
      function rst(e) {
        if (e.pointerId !== self.touchInput.joyPointerId) return;
        self.touchInput.joyPointerId = null;
        self.touchInput.joyX = 0; self.touchInput.joyY = 0;
        knob.style.transform = 'translate(0px, 0px)';
      }
      joy.addEventListener('pointerup', rst);
      joy.addEventListener('pointercancel', rst);
    }

    function bindHold(id, prop) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', function (e) {
        e.stopPropagation(); e.preventDefault();
        self.audio.unlock();
        self.touchInput[prop] = true; el.classList.add('pressed');
      });
      function up() { self.touchInput[prop] = false; el.classList.remove('pressed'); }
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    }
    function bindTap(id, fn) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', function (e) {
        e.stopPropagation(); e.preventDefault();
        self.audio.unlock();
        el.classList.add('pressed'); fn();
      });
      function up() { el.classList.remove('pressed'); }
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    }

    bindHold('tbtn-run', 'run');
    bindHold('tbtn-jump', 'jump');
    bindTap('tbtn-interact', function () { self._triggerCurrentAction(); });
    bindTap('tbtn-weapon', function () {
      var next = self.player.cycleWeapon();
      self.hud.showToast('Equipped: ' + next.toUpperCase(), 'info');
    });
    bindTap('tbtn-reload', function () {
      if (self.player.startReload()) self.audio.reload();
    });
    // Hold-to-fire or tap-to-punch
    bindHold('tbtn-punch', 'fire');
    var tp = document.getElementById('tbtn-punch');
    if (tp) tp.addEventListener('pointerdown', function () { self._tryAttackOrShoot(); });

    bindHold('tbtn-gas', 'gas');
    bindHold('tbtn-brake', 'brake');
    bindTap('tbtn-horn', function () { self.audio.horn(); self.hud.showToast('Beep beep!', 'info'); });
    bindTap('tbtn-exit', function () { self._triggerCurrentAction(); });
  };

  Game.prototype._toggleHelp = function (forceState) {
    var modal = document.getElementById('help-modal');
    if (!modal) return;
    var show = typeof forceState === 'boolean' ? forceState : modal.classList.contains('hidden');
    modal.classList.toggle('hidden', !show);
    if (show) this._exitPointerLock();
  };

  /* ---------- Weapons, Shooting & Tracers ---------- */
  Game.prototype._tryAttackOrShoot = function () {
    if (this.player.inVehicle || this._isAnyOverlayOpen()) return;
    if (this.player.currentWeapon === 'fists') {
      if (this.player.startPunch()) this.audio.punch(this.player.comboStep === 3);
      return;
    }

    var shot = this.player.consumeShot(this.camYaw);
    if (shot.empty) {
      this.audio.emptyClick();
      return;
    }
    if (!shot.fired) return;

    this.audio.gunshot(shot.weapon.id);
    this._spawnBurst(shot.muzzle, 0xfde047, 4); // crisp muzzle flash spark

    // Aim ray from camera forward
    var dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    dir.normalize();
    var end = shot.muzzle.clone().addScaledVector(dir, shot.weapon.range);
    var hitPoint = end;
    var hitSomething = false;

    var self = this;
    var missionCb = this._makeMissionCallbacks();
    var mHit = this.missions.handleBulletHit(shot.muzzle, dir, shot.weapon.range, shot.weapon.damage, missionCb);
    if (mHit) {
      hitPoint = mHit.point;
      hitSomething = true;
    } else {
      var nHit = this.cityLife.checkBulletHit(shot.muzzle, dir, shot.weapon.range, shot.weapon.damage, {
        onCrime: function (stars, reason) { self.cityLife.addWanted(stars, reason, function (m, t) { self.hud.showToast(m, t); }); }
      });
      if (nHit) {
        hitPoint = nHit.point;
        hitSomething = true;
        this.audio.hit(false);
        this._spawnBurst(nHit.point, 0xf43f5e, 7);
      }
    }

    this._spawnTracer(shot.muzzle, hitPoint, 0xfef08a);
    this.hud.setCrosshair(true, hitSomething);

    // Shooting outdoors panics nearby civilians and can draw police attention
    if (!this.world.currentInterior) {
      this.cityLife.triggerPanic(this.player.position, 34);
      if (this.cityLife.wantedLevel === 0 && Math.random() < 0.35) {
        this.cityLife.addWanted(1, 'Public gunfire reported!', function (m, t) { self.hud.showToast(m, t); });
      }
    }
  };

  Game.prototype._spawnTracer = function (fromPos, toPos, colorHex) {
    var geo = new THREE.BufferGeometry().setFromPoints([fromPos.clone(), toPos.clone()]);
    var mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
    var line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line: line, life: 0.08 });
  };

  Game.prototype._spawnBurst = function (origin, colorHex, count) {
    var geo = new THREE.SphereGeometry(0.11, 6, 6);
    var mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (var i = 0; i < (count || 10); i++) {
      var m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      this.scene.add(m);
      var ang = Math.random() * Math.PI * 2;
      var spd = 2.0 + Math.random() * 4.8;
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd, vy: 2.2 + Math.random() * 4.2, vz: Math.sin(ang) * spd,
        life: 0.4 + Math.random() * 0.25, maxLife: 0.65
      });
    }
  };

  Game.prototype._updateEffects = function (dt) {
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 12 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.05, p.life / p.maxLife));
    }
    for (var t = this.tracers.length - 1; t >= 0; t--) {
      this.tracers[t].life -= dt;
      if (this.tracers[t].life <= 0) {
        if (this.tracers[t].line.parent) this.tracers[t].line.parent.remove(this.tracers[t].line);
        this.tracers[t].line.geometry.dispose();
        this.tracers.splice(t, 1);
      }
    }
  };

  /* ---------- Shops, Interiors & WASTED / BUSTED ---------- */
  Game.prototype._buyFood = function (itemId) {
    var item = FOOD_ITEMS[itemId];
    if (!item) return;
    if (this.player.money < item.price) { this.hud.showToast('Need $' + item.price + '!', 'warning'); return; }
    this.player.money -= item.price;
    this.player.health = Math.min(this.player.maxHealth, this.player.health + item.hp);
    this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + item.energy);
    if (item.boost > 0) this.player.applySprintBoost(item.boost);
    this.hud.showMoneyDelta(-item.price);
    this.audio.heal();
    this._spawnBurst(this.player.position.clone().add(new THREE.Vector3(0, 1.5, 0)), item.boost > 0 ? 0x22d3ee : 0xf59e0b, 14);
    this.hud.showToast('Ordered ' + item.name + ' (-$' + item.price + ')!', 'success');
    this.hud.updateStats(this.player);
  };

  Game.prototype._buyGunOrAmmo = function (id) {
    var w = this.player.weapons[id];
    if (!w) return;
    var cost = w.owned ? (id === 'pistol' ? 30 : 50) : (id === 'pistol' ? 150 : 350);
    if (this.player.money < cost) { this.hud.showToast('Need $' + cost + ' cash!', 'warning'); return; }
    this.player.money -= cost;
    var wasOwned = w.owned;
    this.player.addWeaponOrAmmo(id);
    this.hud.showMoneyDelta(-cost);
    this.audio.cash();
    this.hud.refreshGunMenu(this.player);
    this.hud.updateWeapons(this.player);
    this._saveProgress();
    this.hud.showToast(wasOwned ? ('Bought ' + w.name + ' ammo (-$' + cost + ')') : ('Purchased ' + w.name + '! Press ' + (id === 'pistol' ? '2' : '3') + ' to equip.'), 'success');
  };

  Game.prototype._buySnack = function (id) {
    var sn = SNACK_ITEMS[id];
    if (!sn) return;
    if (this.player.money < sn.price) { this.hud.showToast('Need $' + sn.price + '!', 'warning'); return; }
    this.player.money -= sn.price;
    this.player.health = Math.min(this.player.maxHealth, this.player.health + sn.hp);
    this.player.stamina = Math.min(this.player.maxStamina, this.player.stamina + sn.energy);
    this.hud.showMoneyDelta(-sn.price);
    this.audio.heal();
    this.hud.showToast('Bought ' + sn.name + ' (-$' + sn.price + ')', 'success');
  };

  Game.prototype._enterInterior = function (interiorId) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.audio.door();
    this.hud.setFade(true);
    var self = this;
    setTimeout(function () {
      var res = self.world.enterInterior(interiorId);
      if (res) {
        self.player.position.copy(res.spawnPos);
        self.player.yaw = res.yaw;
        self.camYaw = 0;
        self.camTarget.set(res.spawnPos.x, 1.75, res.spawnPos.z);
        self.hud.showToast('Entered ' + self.world.currentInterior.name, 'info');
      }
      setTimeout(function () { self.hud.setFade(false); self.transitioning = false; }, 120);
    }, 180);
  };

  Game.prototype._exitInterior = function () {
    if (this.transitioning) return;
    this.transitioning = true;
    this.audio.door();
    this.hud.setFade(true);
    var self = this;
    setTimeout(function () {
      var res = self.world.exitInterior();
      if (res) {
        self.player.position.copy(res.returnPos);
        self.player.yaw = res.yaw;
        self.camYaw = res.yaw + Math.PI;
        self.camTarget.set(res.returnPos.x, 1.75, res.returnPos.z);
      }
      setTimeout(function () { self.hud.setFade(false); self.transitioning = false; }, 120);
    }, 180);
  };

  Game.prototype._triggerDownedState = function (isBusted) {
    if (this.statusLock) return;
    this.statusLock = true;
    this._exitPointerLock();
    this.audio.bustedWasted();
    this.hud.showStatusOverlay(
      isBusted ? 'busted' : 'wasted',
      isBusted ? 'Processed at Metro Police Station (-$40 fine max)' : 'Recovering at Metro General Hospital (-$25 fee max)'
    );

    var self = this;
    setTimeout(function () {
      var fee = Math.min(isBusted ? 40 : 25, Math.floor(self.player.money));
      self.player.money -= fee;
      self.player.health = self.player.maxHealth;
      self.player.stamina = self.player.maxStamina;
      self.player.inVehicle = null;
      self.player.mesh.visible = true;
      self.cityLife.clearWanted();
      if (self.world.currentInterior) self.world.exitInterior();

      var sp = isBusted ? self.world.policeRespawn : self.world.hospitalRespawn;
      self.player.position.set(sp.x, 0, sp.z);
      self.player.yaw = sp.yaw;
      self.camYaw = sp.yaw + Math.PI;
      self.camTarget.set(sp.x, 1.75, sp.z);

      self.hud.showStatusOverlay(null);
      self.statusLock = false;
      self._saveProgress();
    }, 2400);
  };

  Game.prototype._makeMissionCallbacks = function () {
    var self = this;
    return {
      onHit: function (pos, isHeavy) {
        self.audio.hit(isHeavy);
        self._spawnBurst(pos, isHeavy ? 0xfacc15 : 0xf43f5e, isHeavy ? 14 : 9);
      },
      onPlayerHit: function (dmg) {
        self.audio.hit(false);
        if (self.player.takeDamage(dmg)) self._triggerDownedState(self.cityLife.wantedLevel > 0);
      },
      onStage: function (msg) {
        self.audio.missionStart();
        self.hud.showToast(msg, 'mission');
      },
      onComplete: function (title, reward) {
        self.player.money += reward;
        self.hud.showMoneyDelta(reward);
        self.audio.cash();
        self._spawnBurst(self.player.getActivePosition().clone().add(new THREE.Vector3(0, 1.8, 0)), 0xfacc15, 22);
        self._saveProgress();
        self.hud.showToast(title + ' Complete! Earned +$' + reward + '!', 'success');
      },
      onFail: function (msg) { self.hud.showToast(msg, 'warning'); }
    };
  };

  Game.prototype._getAvailableAction = function () {
    var self = this;
    if (this.player.inVehicle) {
      return {
        key: 'E', label: 'Exit ' + this.player.inVehicle.name,
        onClick: function () { self.player.exitVehicle(self.player.inVehicle, self.world); self.hud.showToast('Exited vehicle.', 'info'); }
      };
    }

    if (!this.world.currentInterior) {
      var nearV = this.vehicleManager.getNearestVehicle(this.player.position, 4.2);
      if (nearV) {
        return {
          key: 'E', label: 'Enter ' + nearV.name,
          onClick: function () {
            self.player.enterVehicle(nearV);
            self.camYaw = nearV.rotation + Math.PI;
            self.audio.park();
            if (nearV.isPolice) {
              self.cityLife.addWanted(1, 'Stole a Police Cruiser!', function (m, t) { self.hud.showToast(m, t); });
            } else {
              self.hud.showToast('Driving ' + nearV.name, 'info');
            }
          }
        };
      }
    }

    var zone = this.world.getZoneAt(this.player.position.x, this.player.position.z);
    if (!zone) return null;

    if (zone.type === 'interior_enter') {
      return { key: 'E', label: zone.label, onClick: function () { self._enterInterior(zone.interiorId); } };
    }
    if (zone.type === 'interior_exit') {
      return { key: 'E', label: zone.label, onClick: function () { self._exitInterior(); } };
    }
    if (zone.type === 'interior_service') {
      if (zone.id === 'hospital_heal') {
        return {
          key: 'E', label: zone.label,
          onClick: function () {
            var fee = self.player.money >= 15 ? 15 : 0;
            self.player.money -= fee;
            self.player.health = self.player.maxHealth;
            self.player.stamina = self.player.maxStamina;
            if (fee > 0) self.hud.showMoneyDelta(-fee);
            self.audio.heal();
            self.hud.showToast('Fully treated at Metro Hospital!' + (fee ? ' (-$15)' : ' (Free)'), 'success');
          }
        };
      }
      if (zone.id === 'club_bar') {
        return {
          key: 'E', label: zone.label,
          onClick: function () {
            if (self.player.money < 15) { self.hud.showToast('Need $15 for Energy Drink!', 'warning'); return; }
            self.player.money -= 15;
            self.player.health = Math.min(self.player.maxHealth, self.player.health + 35);
            self.player.stamina = self.player.maxStamina;
            self.player.applySprintBoost(15);
            self.hud.showMoneyDelta(-15);
            self.audio.heal();
            self.hud.showToast('Neon Energy Drink (-$15)! 15s Sprint Boost!', 'success');
          }
        };
      }
      if (zone.id === 'police_desk') {
        return {
          key: 'E', label: zone.label,
          onClick: function () {
            if (self.cityLife.wantedLevel <= 0) { self.hud.showToast('Your record is clean!', 'info'); return; }
            if (self.player.money < 50) { self.hud.showToast('Need $50 for bail!', 'warning'); return; }
            self.player.money -= 50;
            self.cityLife.reduceWanted(1);
            self.hud.showMoneyDelta(-50);
            self.audio.cash();
            self.hud.showToast('Bail paid (-$50)! Reduced Wanted level.', 'success');
          }
        };
      }
      if (zone.id === 'gun_counter') {
        return { key: 'E', label: zone.label, onClick: function () { self._exitPointerLock(); self.hud.openGunMenu(self.player, function (id) { self._buyGunOrAmmo(id); }); } };
      }
      if (zone.id === 'mart_counter') {
        return {
          key: 'E', label: zone.label,
          onClick: function () {
            self._exitPointerLock();
            self.hud.openMartMenu(self.player, function (sn) { self._buySnack(sn); }, function (hex) {
              self.player.setJacketColor(hex);
              self._saveProgress();
              self.audio.park();
              self.hud.showToast('New jacket equipped!', 'success');
            });
          }
        };
      }
    }
    if (zone.type === 'home') {
      return {
        key: 'E', label: 'Save, Rest & Clear Wanted',
        onClick: function () {
          self.player.health = self.player.maxHealth;
          self.player.stamina = self.player.maxStamina;
          if (self.cityLife.wantedLevel > 0) self.cityLife.clearWanted();
          self._saveProgress();
          self.audio.heal();
          self._spawnBurst(self.player.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x10b981, 14);
          self.hud.showToast('Saved at Home! Full HP, Energy & Wanted cleared.', 'success');
        }
      };
    }
    if (zone.type === 'food') {
      return {
        key: 'E', label: 'Open Colombo Street Kitchen Menu',
        onClick: function () { self._exitPointerLock(); self.hud.openFoodMenu(self.player, function (id) { self._buyFood(id); }); }
      };
    }
    if (zone.type === 'mission' && this.missions.isReady()) {
      var info = this.missions.getNextMissionInfo();
      return {
        key: 'E', label: 'Start: ' + info.title + ' ($' + info.reward + ')',
        onClick: function () {
          var st = self.missions.startNextMission(self.player.position);
          if (st) { self.audio.missionStart(); self.hud.showToast('Mission started: ' + st.title + '!', 'mission'); }
        }
      };
    }
    return null;
  };

  Game.prototype._triggerCurrentAction = function () {
    var a = this._getAvailableAction();
    if (a && typeof a.onClick === 'function') a.onClick();
  };

  Game.prototype._saveProgress = function () {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        money: Math.floor(this.player.money),
        health: Math.round(this.player.health),
        stamina: Math.round(this.player.stamina),
        jacketColor: this.player.jacketColor,
        missionIndex: this.missions.missionIndex,
        weapons: {
          pistol: { owned: this.player.weapons.pistol.owned, mag: this.player.weapons.pistol.mag, reserve: this.player.weapons.pistol.reserve },
          smg: { owned: this.player.weapons.smg.owned, mag: this.player.weapons.smg.mag, reserve: this.player.weapons.smg.reserve }
        }
      }));
    } catch (e) {}
  };

  Game.prototype._loadProgress = function () {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      for (var i = 0; !raw && i < LEGACY_KEYS.length; i++) raw = localStorage.getItem(LEGACY_KEYS[i]);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (typeof d.money === 'number') this.player.money = d.money;
      if (typeof d.health === 'number') this.player.health = Math.max(20, Math.min(100, d.health));
      if (typeof d.stamina === 'number') this.player.stamina = Math.max(20, Math.min(100, d.stamina));
      if (typeof d.jacketColor === 'number') this.player.setJacketColor(d.jacketColor);
      if (typeof d.missionIndex === 'number') this.missions.missionIndex = d.missionIndex;
      if (d.weapons) {
        if (d.weapons.pistol) {
          this.player.weapons.pistol.owned = !!d.weapons.pistol.owned;
          if (typeof d.weapons.pistol.mag === 'number') this.player.weapons.pistol.mag = d.weapons.pistol.mag;
          if (typeof d.weapons.pistol.reserve === 'number') this.player.weapons.pistol.reserve = d.weapons.pistol.reserve;
        }
        if (d.weapons.smg) {
          this.player.weapons.smg.owned = !!d.weapons.smg.owned;
          if (typeof d.weapons.smg.mag === 'number') this.player.weapons.smg.mag = d.weapons.smg.mag;
          if (typeof d.weapons.smg.reserve === 'number') this.player.weapons.smg.reserve = d.weapons.smg.reserve;
        }
      }
    } catch (e) {}
  };

  Game.prototype._resetGame = function () {
    try {
      localStorage.removeItem(SAVE_KEY);
      for (var i = 0; i < LEGACY_KEYS.length; i++) localStorage.removeItem(LEGACY_KEYS[i]);
    } catch (e) {}
    if (this.world.currentInterior) this.world.exitInterior();
    this.player.reset();
    this.vehicleManager.resetAll();
    this.cityLife.clearWanted();
    this.missions.reset();
    this.camYaw = 0; this.camPitch = 0.34; this.zoomOffset = 0;
    this.hud.showToast('Save reset! Fresh start in Metro City 3D.', 'info');
  };

  Game.prototype._updateCamera = function (dt) {
    if (!this.started) {
      var ang = this.elapsed * 0.14;
      this.camera.position.set(Math.sin(ang) * 76, 32 + Math.sin(this.elapsed * 0.25) * 4, Math.cos(ang) * 76);
      this.camera.lookAt(-12, 10, -24);
      return;
    }

    var activeV = this.player.inVehicle;
    var indoor = !!this.world.currentInterior;
    if (!activeV) {
      if (this.keys.ArrowLeft) this.camYaw += 2.2 * dt;
      if (this.keys.ArrowRight) this.camYaw -= 2.2 * dt;
      if (this.keys.ArrowUp) this.camPitch = Math.min(1.06, this.camPitch + 1.0 * dt);
      if (this.keys.ArrowDown) this.camPitch = Math.max(0.16, this.camPitch - 1.0 * dt);
    } else if (!this.isDragging && !this.pointerLocked && Math.abs(activeV.speed) > 1.8 && (performance.now() - this.lastMouseMoveTime) > 1400) {
      this.camYaw = lerpAngle(this.camYaw, activeV.rotation + Math.PI, dt * 2.8);
    }

    var desiredDist = indoor ? 5.2 : ((activeV ? 12.6 : 7.4) + this.zoomOffset);
    desiredDist = Math.max(3.8, Math.min(indoor ? 5.8 : 20, desiredDist));
    this.camDist += (desiredDist - this.camDist) * Math.min(1, dt * 5);

    var targetPos = activeV ? activeV.position : this.player.position;
    this.camTarget.lerp(new THREE.Vector3(targetPos.x, targetPos.y + (activeV ? 2.0 : 1.72), targetPos.z), Math.min(1, dt * 12));

    var hd = Math.cos(this.camPitch) * this.camDist;
    var cx = this.camTarget.x + Math.sin(this.camYaw) * hd;
    var cy = Math.max(1.2, Math.min(indoor ? 5.0 : 60, this.camTarget.y + Math.sin(this.camPitch) * this.camDist));
    var cz = this.camTarget.z + Math.cos(this.camYaw) * hd;
    if (indoor && this.world.currentInterior) {
      var ib = this.world.currentInterior.bounds;
      cx = Math.max(ib.minX + 0.35, Math.min(ib.maxX - 0.35, cx));
      cz = Math.max(ib.minZ + 0.35, Math.min(ib.maxZ - 0.35, cz));
    }
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(this.camTarget);

    var sx = Math.round(targetPos.x / 2) * 2, sz = Math.round(targetPos.z / 2) * 2;
    this.sun.target.position.set(sx, 0, sz);
    this.sun.position.set(sx - 48, 74, sz - 56);
  };

  Game.prototype._loop = function (now) {
    var self = this;
    requestAnimationFrame(function (t) { self._loop(t); });
    var dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    this.world.update(dt, this.elapsed);

    if (this.started) {
      var overlayOpen = this._isAnyOverlayOpen();
      var indoor = !!this.world.currentInterior;

      var tOn = document.getElementById('touch-onfoot'), tDr = document.getElementById('touch-driving');
      if (tOn && tDr) {
        tOn.classList.toggle('hidden', !!this.player.inVehicle);
        tDr.classList.toggle('hidden', !this.player.inVehicle);
      }

      var onFootInput = overlayOpen ? { forward: false, backward: false, left: false, right: false } : {
        forward: !!this.keys.KeyW, backward: !!this.keys.KeyS, left: !!this.keys.KeyA, right: !!this.keys.KeyD,
        moveX: this.touchInput.joyX, moveY: this.touchInput.joyY,
        sprint: !!(this.keys.ShiftLeft || this.keys.ShiftRight || this.touchInput.run),
        jump: !!(this.keys.Space || this.touchInput.jump)
      };
      this.player.update(dt, onFootInput, this.camYaw, this.world);

      // Hold-to-fire support for SMG (desktop left click / touch FIRE)
      if (!overlayOpen && !this.player.inVehicle && this.player.currentWeapon === 'smg' && (this.fireHeld || this.touchInput.fire)) {
        this._tryAttackOrShoot();
      }

      if (!indoor) {
        var driveControls = overlayOpen ? { throttle: 0, steer: 0, handbrake: true } : {
          throttle: (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) + (this.touchInput.gas ? 1 : 0) - (this.touchInput.brake ? 0.85 : 0) + (Math.abs(this.touchInput.joyY) > 0.15 ? this.touchInput.joyY : 0),
          steer: (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) + this.touchInput.joyX,
          handbrake: !!this.keys.Space
        };
        this.vehicleManager.update(dt, this.player.inVehicle, driveControls, this.world, function (v, zone) {
          self.audio.park();
          self.hud.showToast(v.name + ' parked in ' + zone.label + '!', 'success');
        });
      }

      var missionCb = this._makeMissionCallbacks();
      var atk = this.player.consumeAttackHit();
      if (atk) {
        this.missions.handlePlayerMelee(atk, missionCb);
        if (!indoor) {
          this.cityLife.handlePlayerMelee(atk, {
            onHit: missionCb.onHit,
            onCrime: function (stars, reason) { self.cityLife.addWanted(stars, reason, function (m, t) { self.hud.showToast(m, t); }); }
          });
        }
      }

      this.missions.update(dt, this.elapsed, this.player, this.player.inVehicle, missionCb);
      this.cityLife.update(dt, this.elapsed, this.player, this.player.inVehicle, this.vehicleManager.vehicles, {
        onCrime: function (stars, reason) { self.cityLife.addWanted(stars, reason, function (m, t) { self.hud.showToast(m, t); }); },
        onToast: function (m, t) { self.hud.showToast(m, t); },
        onPlayerDamage: function (dmg) {
          self.audio.hit(false);
          if (self.player.takeDamage(dmg)) self._triggerDownedState(self.cityLife.wantedLevel > 0);
        },
        onPoliceShoot: function (fromPos, toPos, dmg) {
          self.audio.gunshot('pistol');
          self._spawnTracer(fromPos, toPos, 0xff5a5a);
          if (Math.random() < 0.65 && self.player.takeDamage(dmg)) {
            self._triggerDownedState(true);
          }
        }
      });

      this._updateEffects(dt);

      // Web Audio per-frame updates
      var pPos = this.player.getActivePosition();
      this.audio.updateAmbient(true, indoor);
      this.audio.updateFootsteps(dt, this.player.moveSpeed > 0.8 && !this.player.inVehicle, this.player.moveSpeed > 9, this.player.onGround);
      this.audio.updateEngine(this.player.inVehicle);
      this.audio.updateSiren(dt, this.cityLife.wantedLevel, indoor);

      var clubIntensity = 0;
      if (indoor && this.world.currentInterior.id === 'club') clubIntensity = 1.0;
      else if (!indoor && this.world.clubPos) {
        var cd = Math.hypot(pPos.x - this.world.clubPos.x, pPos.z - this.world.clubPos.z);
        if (cd < 42) clubIntensity = Math.max(0, (1 - cd / 42) * 0.55);
      }
      this.audio.updateClubBeat(dt, clubIntensity);

      // HUD & Minimap updates
      this.hud.updateStats(this.player);
      this.hud.updateWeapons(this.player);
      this.hud.updateWanted(this.cityLife.wantedLevel, this.cityLife.escaping);
      this.hud.setCrosshair(!overlayOpen && !this.player.inVehicle && this.player.currentWeapon !== 'fists', false);
      this.hud.updateDistrict(indoor ? this.world.currentInterior.name : this.world.getDistrictAt(pPos.x, pPos.z));
      this.hud.setActionPrompt(overlayOpen ? null : this._getAvailableAction());
      this.hud.updateMissionBanner(this.missions.getBannerState(pPos));
      this.hud.updateSpeedometer(this.player.inVehicle);
      this.hud.setLockHintVisible(!this.pointerLocked && !this.touchMode && !overlayOpen);

      if (!indoor) {
        this.hud.renderMinimap({
          world: this.world,
          player: this.player,
          vehicles: this.vehicleManager.vehicles,
          activeVehicle: this.player.inVehicle,
          cameraYaw: this.camYaw,
          missionTargets: this.missions.getMinimapTargets(),
          policeEntities: this.cityLife.getMinimapEntities(),
          missionReady: this.missions.isReady()
        });
      }
    }

    this._updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  };

  window.MetroCity.Game = Game;
  window.addEventListener('DOMContentLoaded', function () {
    window.metroCityGame = new Game();
  });
})();
