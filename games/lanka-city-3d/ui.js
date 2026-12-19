/* Metro City 3D — HUD, Food Stall Menu, Dynamic Panning Minimap & Toasts */
(function () {
  window.MetroCity = window.MetroCity || {};

  function HUD() {
    this.elHealthBar = document.getElementById('health-bar');
    this.elHealthText = document.getElementById('health-text');
    this.elStaminaBar = document.getElementById('stamina-bar');
    this.elStaminaText = document.getElementById('stamina-text');
    this.elMoneyText = document.getElementById('money-text');
    this.elMoneyDelta = document.getElementById('money-delta');
    this.elBoostPill = document.getElementById('boost-pill');
    this.elBoostTime = document.getElementById('boost-time');

    this.elActionPrompt = document.getElementById('action-prompt');
    this.elActionKey = document.getElementById('action-key');
    this.elActionLabel = document.getElementById('action-label');
    this.elSubPrompt = document.getElementById('sub-prompt');
    this.elLockHint = document.getElementById('lock-hint');

    this.elMissionBanner = document.getElementById('mission-banner');
    this.elMissionTitle = document.getElementById('mission-title');
    this.elMissionDesc = document.getElementById('mission-desc');
    this.elMissionTimer = document.getElementById('mission-timer');
    this.elThiefHpWrap = document.getElementById('thief-hp-wrap');
    this.elThiefHpBar = document.getElementById('thief-hp-bar');

    this.elToastContainer = document.getElementById('toast-container');
    this.elSpeedoWrap = document.getElementById('speedo-wrap');
    this.elSpeedoVehicle = document.getElementById('speedo-vehicle');
    this.elSpeedoValue = document.getElementById('speedo-value');
    this.elControlsPill = document.getElementById('controls-pill');
    this.elDistrictName = document.getElementById('district-name');

    this.elFoodMenu = document.getElementById('food-menu');
    this.elFoodCashText = document.getElementById('food-cash-text');
    this.elBtnCloseFood = document.getElementById('btn-close-food');

    this.elGunMenu = document.getElementById('gun-menu');
    this.elGunCashText = document.getElementById('gun-cash-text');
    this.elBtnCloseGun = document.getElementById('btn-close-gun');

    this.elMartMenu = document.getElementById('mart-menu');
    this.elMartCashText = document.getElementById('mart-cash-text');
    this.elBtnCloseMart = document.getElementById('btn-close-mart');

    this.elWantedStars = document.getElementById('wanted-stars');
    this.elStar1 = document.getElementById('star-1');
    this.elStar2 = document.getElementById('star-2');
    this.elStar3 = document.getElementById('star-3');

    this.elWeaponHotbar = document.getElementById('weapon-hotbar');
    this.elAmmoPistol = document.getElementById('ammo-pistol');
    this.elAmmoSmg = document.getElementById('ammo-smg');
    this.elReloadInd = document.getElementById('reload-indicator');
    this.elCrosshair = document.getElementById('crosshair');
    this.elFadeCurtain = document.getElementById('fade-curtain');
    this.elStatusOverlay = document.getElementById('status-overlay');
    this.elStatusTitle = document.getElementById('status-title');
    this.elStatusSub = document.getElementById('status-sub');
    this.elTouchPunch = document.getElementById('tbtn-punch');

    this._onGunBuy = null;
    this._onMartSnack = null;
    this._onMartOutfit = null;
    this._onWeaponSelect = null;

    this.minimapCanvas = document.getElementById('minimap');
    this.minimapCtx = this.minimapCanvas ? this.minimapCanvas.getContext('2d') : null;
    this.mapViewSpan = 152;

    this._currentActionHandler = null;
    this._deltaTimer = null;
    this._onFoodBuy = null;
    this._onFoodClose = null;

    var self = this;
    if (this.elActionPrompt) {
      this.elActionPrompt.addEventListener('click', function (e) {
        e.stopPropagation();
        if (typeof self._currentActionHandler === 'function') self._currentActionHandler();
      });
    }

    if (this.elBtnCloseFood) {
      this.elBtnCloseFood.addEventListener('click', function (e) {
        e.stopPropagation();
        self.closeFoodMenu();
      });
    }

    if (this.elFoodMenu) {
      var items = this.elFoodMenu.querySelectorAll('.food-item');
      for (var i = 0; i < items.length; i++) {
        (function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var id = btn.getAttribute('data-food');
            if (typeof self._onFoodBuy === 'function') self._onFoodBuy(id);
          });
        })(items[i]);
      }
    }

    if (this.elBtnCloseGun) {
      this.elBtnCloseGun.addEventListener('click', function (e) { e.stopPropagation(); self.closeGunMenu(); });
    }
    if (this.elGunMenu) {
      var gBtns = this.elGunMenu.querySelectorAll('[data-gun]');
      for (var gi = 0; gi < gBtns.length; gi++) {
        (function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (typeof self._onGunBuy === 'function') self._onGunBuy(btn.getAttribute('data-gun'));
          });
        })(gBtns[gi]);
      }
    }

    if (this.elBtnCloseMart) {
      this.elBtnCloseMart.addEventListener('click', function (e) { e.stopPropagation(); self.closeMartMenu(); });
    }
    if (this.elMartMenu) {
      var sBtns = this.elMartMenu.querySelectorAll('[data-snack]');
      for (var si = 0; si < sBtns.length; si++) {
        (function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (typeof self._onMartSnack === 'function') self._onMartSnack(btn.getAttribute('data-snack'));
          });
        })(sBtns[si]);
      }
      var oBtns = this.elMartMenu.querySelectorAll('[data-color]');
      for (var oi = 0; oi < oBtns.length; oi++) {
        (function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (typeof self._onMartOutfit === 'function') self._onMartOutfit(parseInt(btn.getAttribute('data-color'), 16));
          });
        })(oBtns[oi]);
      }
    }

    if (this.elWeaponHotbar) {
      var wSlots = this.elWeaponHotbar.querySelectorAll('.w-slot');
      for (var wi = 0; wi < wSlots.length; wi++) {
        (function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (typeof self._onWeaponSelect === 'function') self._onWeaponSelect(btn.getAttribute('data-weapon'));
            btn.blur();
          });
        })(wSlots[wi]);
      }
    }
  }

  HUD.prototype.updateStats = function (player) {
    var hp = Math.max(0, Math.min(player.maxHealth, Math.round(player.health)));
    var st = Math.max(0, Math.min(player.maxStamina, Math.round(player.stamina)));
    var hpPct = (hp / player.maxHealth) * 100;
    var stPct = (st / player.maxStamina) * 100;

    if (this.elHealthBar) {
      this.elHealthBar.style.width = hpPct + '%';
      this.elHealthBar.classList.toggle('low', hpPct < 30);
    }
    if (this.elHealthText) this.elHealthText.textContent = hp;
    if (this.elStaminaBar) this.elStaminaBar.style.width = stPct + '%';
    if (this.elStaminaText) this.elStaminaText.textContent = st;

    var moneyStr = '$' + Math.floor(player.money);
    if (this.elMoneyText) this.elMoneyText.textContent = moneyStr;
    if (this.elFoodCashText) this.elFoodCashText.textContent = moneyStr;
    if (this.elGunCashText) this.elGunCashText.textContent = moneyStr;
    if (this.elMartCashText) this.elMartCashText.textContent = moneyStr;

    if (this.elBoostPill && this.elBoostTime) {
      if (player.sprintBoostTimer > 0.2) {
        this.elBoostPill.classList.remove('hidden');
        this.elBoostTime.textContent = Math.ceil(player.sprintBoostTimer) + 's';
      } else {
        this.elBoostPill.classList.add('hidden');
      }
    }
  };

  HUD.prototype.updateDistrict = function (name) {
    if (this.elDistrictName && this.elDistrictName.textContent !== name) {
      this.elDistrictName.textContent = name;
    }
  };

  HUD.prototype.showMoneyDelta = function (amount) {
    if (!this.elMoneyDelta || !this.elMoneyText) return;
    if (this._deltaTimer) {
      clearTimeout(this._deltaTimer);
      this._deltaTimer = null;
    }
    var isPlus = amount >= 0;
    this.elMoneyDelta.textContent = (isPlus ? '+$' : '-$') + Math.abs(Math.round(amount));
    this.elMoneyDelta.className = 'money-delta ' + (isPlus ? 'plus' : 'minus');

    this.elMoneyText.classList.remove('pop');
    void this.elMoneyText.offsetWidth;
    this.elMoneyText.classList.add('pop');

    var self = this;
    this._deltaTimer = setTimeout(function () {
      self.elMoneyDelta.className = 'money-delta hidden';
    }, 1300);
  };

  HUD.prototype.setActionPrompt = function (promptObj) {
    if (!this.elActionPrompt) return;
    if (!promptObj) {
      this.elActionPrompt.classList.add('hidden');
      this._currentActionHandler = null;
      return;
    }
    this.elActionKey.textContent = promptObj.key || 'E';
    this.elActionLabel.textContent = promptObj.label || 'Interact';
    this._currentActionHandler = promptObj.onClick || null;
    this.elActionPrompt.classList.remove('hidden');
  };

  HUD.prototype.setSubPrompt = function (text) {
    if (!this.elSubPrompt) return;
    if (!text) { this.elSubPrompt.classList.add('hidden'); return; }
    this.elSubPrompt.textContent = text;
    this.elSubPrompt.classList.remove('hidden');
  };

  HUD.prototype.setLockHintVisible = function (visible) {
    if (this.elLockHint) this.elLockHint.classList.toggle('hidden', !visible);
  };

  HUD.prototype.openFoodMenu = function (player, onBuy, onClose) {
    if (!this.elFoodMenu) return;
    this._onFoodBuy = onBuy || null;
    this._onFoodClose = onClose || null;
    if (this.elFoodCashText) this.elFoodCashText.textContent = '$' + Math.floor(player.money);
    this.elFoodMenu.classList.remove('hidden');
  };

  HUD.prototype.closeFoodMenu = function () {
    if (!this.elFoodMenu || this.elFoodMenu.classList.contains('hidden')) return;
    this.elFoodMenu.classList.add('hidden');
    if (typeof this._onFoodClose === 'function') this._onFoodClose();
  };

  HUD.prototype.isFoodMenuOpen = function () {
    return this.elFoodMenu && !this.elFoodMenu.classList.contains('hidden');
  };

  HUD.prototype.openGunMenu = function (player, onBuy) {
    if (!this.elGunMenu) return;
    this._onGunBuy = onBuy || null;
    this.refreshGunMenu(player);
    this.elGunMenu.classList.remove('hidden');
  };

  HUD.prototype.refreshGunMenu = function (player) {
    if (this.elGunCashText) this.elGunCashText.textContent = '$' + Math.floor(player.money);
    var pSub = document.getElementById('gun-sub-pistol');
    var pPrice = document.getElementById('gun-price-pistol');
    if (player.weapons.pistol.owned) {
      if (pSub) pSub.textContent = 'Owned • Buy +24 reserve ammo';
      if (pPrice) pPrice.textContent = '$30';
    } else {
      if (pSub) pSub.textContent = 'High accuracy • 12-rd mag + 24 reserve';
      if (pPrice) pPrice.textContent = '$150';
    }
    var sSub = document.getElementById('gun-sub-smg');
    var sPrice = document.getElementById('gun-price-smg');
    if (player.weapons.smg.owned) {
      if (sSub) sSub.textContent = 'Owned • Buy +60 reserve ammo';
      if (sPrice) sPrice.textContent = '$50';
    } else {
      if (sSub) sSub.textContent = 'Rapid-fire auto • 30-rd mag + 60 reserve';
      if (sPrice) sPrice.textContent = '$350';
    }
  };

  HUD.prototype.closeGunMenu = function () {
    if (this.elGunMenu) this.elGunMenu.classList.add('hidden');
  };

  HUD.prototype.isGunMenuOpen = function () {
    return this.elGunMenu && !this.elGunMenu.classList.contains('hidden');
  };

  HUD.prototype.openMartMenu = function (player, onBuySnack, onSelectOutfit) {
    if (!this.elMartMenu) return;
    this._onMartSnack = onBuySnack || null;
    this._onMartOutfit = onSelectOutfit || null;
    if (this.elMartCashText) this.elMartCashText.textContent = '$' + Math.floor(player.money);
    this.elMartMenu.classList.remove('hidden');
  };

  HUD.prototype.closeMartMenu = function () {
    if (this.elMartMenu) this.elMartMenu.classList.add('hidden');
  };

  HUD.prototype.isMartMenuOpen = function () {
    return this.elMartMenu && !this.elMartMenu.classList.contains('hidden');
  };

  HUD.prototype.updateWanted = function (level, escaping) {
    if (!this.elWantedStars) return;
    if (!level || level <= 0) {
      this.elWantedStars.classList.add('hidden');
      return;
    }
    this.elWantedStars.classList.remove('hidden');
    this.elWantedStars.classList.toggle('escaping', !!escaping);
    if (this.elStar1) this.elStar1.classList.toggle('lit', level >= 1);
    if (this.elStar2) this.elStar2.classList.toggle('lit', level >= 2);
    if (this.elStar3) this.elStar3.classList.toggle('lit', level >= 3);
  };

  HUD.prototype.bindWeaponSelect = function (fn) {
    this._onWeaponSelect = fn;
  };

  HUD.prototype.updateWeapons = function (player) {
    if (!this.elWeaponHotbar) return;
    var slots = this.elWeaponHotbar.querySelectorAll('.w-slot');
    for (var i = 0; i < slots.length; i++) {
      var id = slots[i].getAttribute('data-weapon');
      var w = player.weapons[id];
      slots[i].classList.toggle('active', player.currentWeapon === id);
      slots[i].classList.toggle('locked', !w.owned);
    }
    if (this.elAmmoPistol) {
      this.elAmmoPistol.textContent = player.weapons.pistol.owned
        ? (player.weapons.pistol.mag + '/' + player.weapons.pistol.reserve)
        : 'LOCKED';
    }
    if (this.elAmmoSmg) {
      this.elAmmoSmg.textContent = player.weapons.smg.owned
        ? (player.weapons.smg.mag + '/' + player.weapons.smg.reserve)
        : 'LOCKED';
    }
    if (this.elReloadInd) {
      this.elReloadInd.classList.toggle('hidden', player.reloadTimer <= 0);
    }
    if (this.elTouchPunch) {
      this.elTouchPunch.textContent = player.currentWeapon === 'fists' ? 'HIT' : 'FIRE';
    }
  };

  HUD.prototype.setCrosshair = function (visible, hitFlash) {
    if (!this.elCrosshair) return;
    this.elCrosshair.classList.toggle('hidden', !visible);
    if (hitFlash) {
      this.elCrosshair.classList.add('hit');
      var ch = this.elCrosshair;
      setTimeout(function () { ch.classList.remove('hit'); }, 110);
    }
  };

  HUD.prototype.setFade = function (active) {
    if (this.elFadeCurtain) this.elFadeCurtain.classList.toggle('active', !!active);
  };

  HUD.prototype.showStatusOverlay = function (type, subtitle) {
    if (!this.elStatusOverlay) return;
    if (!type) {
      this.elStatusOverlay.classList.add('hidden');
      return;
    }
    this.elStatusOverlay.className = 'status-overlay ' + type;
    if (this.elStatusTitle) this.elStatusTitle.textContent = type.toUpperCase();
    if (this.elStatusSub) this.elStatusSub.textContent = subtitle || '';
  };

  HUD.prototype.showToast = function (message, type) {
    if (!this.elToastContainer) return;
    var toast = document.createElement('div');
    toast.className = 'toast ' + (type || 'info');
    toast.textContent = message;
    this.elToastContainer.appendChild(toast);

    while (this.elToastContainer.children.length > 4) {
      this.elToastContainer.removeChild(this.elToastContainer.firstChild);
    }
    setTimeout(function () {
      toast.classList.add('out');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 260);
    }, 3400);
  };

  HUD.prototype.updateMissionBanner = function (state) {
    if (!this.elMissionBanner) return;
    if (!state || !state.active) {
      this.elMissionBanner.classList.add('hidden');
      return;
    }
    this.elMissionBanner.classList.remove('hidden');
    this.elMissionTitle.textContent = state.title || 'MISSION';
    this.elMissionDesc.textContent = state.desc || '';

    if (state.timer) {
      this.elMissionTimer.textContent = state.timer;
      this.elMissionTimer.classList.remove('hidden');
    } else {
      this.elMissionTimer.classList.add('hidden');
    }

    if (typeof state.hpPct === 'number') {
      this.elThiefHpWrap.classList.remove('hidden');
      this.elThiefHpBar.style.width = Math.max(0, Math.min(100, state.hpPct)) + '%';
    } else {
      this.elThiefHpWrap.classList.add('hidden');
    }
  };

  HUD.prototype.updateSpeedometer = function (vehicle) {
    if (!this.elSpeedoWrap) return;
    if (!vehicle) {
      this.elSpeedoWrap.classList.add('hidden');
      if (this.elControlsPill) this.elControlsPill.classList.remove('hidden');
      return;
    }
    this.elSpeedoWrap.classList.remove('hidden');
    if (this.elControlsPill) this.elControlsPill.classList.add('hidden');
    this.elSpeedoVehicle.textContent = vehicle.name;
    this.elSpeedoValue.textContent = Math.round(Math.abs(vehicle.speed) * 3.6);
  };

  HUD.prototype.renderMinimap = function (ctxData) {
    var ctx = this.minimapCtx;
    if (!ctx) return;

    var w = this.minimapCanvas.width;
    var h = this.minimapCanvas.height;
    var world = ctxData.world;
    var pPos = ctxData.player.getActivePosition();
    var pYaw = ctxData.activeVehicle ? ctxData.activeVehicle.rotation : ctxData.player.yaw;

    // Smoothly zoom out when driving on the expanded map
    var targetSpan = ctxData.activeVehicle ? 220 : 150;
    this.mapViewSpan += (targetSpan - this.mapViewSpan) * 0.08;
    var span = this.mapViewSpan;
    var scale = w / span;
    var halfW = w * 0.5;
    var halfH = h * 0.5;

    function toMapX(wx) { return halfW + (wx - pPos.x) * scale; }
    function toMapY(wz) { return halfH + (wz - pPos.z) * scale; }

    ctx.fillStyle = '#0b1020';
    ctx.fillRect(0, 0, w, h);

    // City landmass
    ctx.fillStyle = '#1b2c25';
    ctx.fillRect(toMapX(-156), toMapY(-156), 312 * scale, 312 * scale);

    // District subtle tinting
    ctx.fillStyle = 'rgba(30, 58, 95, 0.35)'; // Downtown
    ctx.fillRect(toMapX(-156), toMapY(-156), 184 * scale, 128 * scale);
    ctx.fillStyle = 'rgba(124, 45, 18, 0.25)'; // Night Market
    ctx.fillRect(toMapX(28), toMapY(-28), 128 * scale, 112 * scale);

    // Road grid
    var roadCoords = world.config.ROAD_COORDS;
    var rw = world.config.ROAD_WIDTH * scale;
    ctx.fillStyle = '#3b4454';
    for (var i = 0; i < roadCoords.length; i++) {
      var rx = toMapX(roadCoords[i]);
      var rz = toMapY(roadCoords[i]);
      ctx.fillRect(rx - rw * 0.5, toMapY(-156), rw, 312 * scale);
      ctx.fillRect(toMapX(-156), rz - rw * 0.5, 312 * scale, rw);
    }

    // Center road hairlines
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    for (var j = 0; j < roadCoords.length; j++) {
      var lx = toMapX(roadCoords[j]);
      var ly = toMapY(roadCoords[j]);
      ctx.beginPath(); ctx.moveTo(lx, toMapY(-156)); ctx.lineTo(lx, toMapY(156)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(toMapX(-156), ly); ctx.lineTo(toMapX(156), ly); ctx.stroke();
    }
    ctx.setLineDash([]);

    // Building footprints
    for (var b = 0; b < world.minimapBuildings.length; b++) {
      var bd = world.minimapBuildings[b];
      ctx.fillStyle = bd.color || '#334155';
      ctx.fillRect(toMapX(bd.x - bd.w * 0.5), toMapY(bd.z - bd.d * 0.5), bd.w * scale, bd.d * scale);
    }

    // Parking zones
    for (var p = 0; p < world.parkingZones.length; p++) {
      var pz = world.parkingZones[p];
      var px = toMapX(pz.minX), py = toMapY(pz.minZ);
      var pw = (pz.maxX - pz.minX) * scale, pd = (pz.maxZ - pz.minZ) * scale;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.fillRect(px, py, pw, pd);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('P', px + pw * 0.5, py + pd * 0.5 + 0.5);
    }

    var pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.007);
    var edgePad = 10;

    function drawWaypointPip(wx, wz, color, label) {
      var mx = toMapX(wx), my = toMapY(wz);
      var clamped = false;
      if (mx < edgePad) { mx = edgePad; clamped = true; }
      else if (mx > w - edgePad) { mx = w - edgePad; clamped = true; }
      if (my < edgePad) { my = edgePad; clamped = true; }
      else if (my > h - edgePad) { my = h - edgePad; clamped = true; }

      if (clamped) {
        ctx.fillStyle = 'rgba(11, 15, 29, 0.85)';
        ctx.beginPath(); ctx.arc(mx, my, 7.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.25 + pulse * 0.3;
        ctx.beginPath(); ctx.arc(mx, my, 8 + pulse * 3, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(mx, my, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 7.5px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, mx, my + 0.5);
    }

    // Landmark zones
    for (var z = 0; z < world.zones.length; z++) {
      var zn = world.zones[z];
      if (zn.type === 'home') {
        drawWaypointPip(zn.x, zn.z, '#10b981', 'H');
      } else if (zn.type === 'food') {
        drawWaypointPip(zn.x, zn.z, '#f59e0b', 'K');
      } else if (zn.type === 'mission' && ctxData.missionReady) {
        drawWaypointPip(zn.x, zn.z, '#ec4899', '!');
      } else if (zn.type === 'interior_enter') {
        var sym = { hospital: '+', club: '♪', police: 'PD', gunshop: 'G', minimart: 'S' }[zn.icon] || 'E';
        var col = { hospital: '#f43f5e', club: '#c084fc', police: '#38bdf8', gunshop: '#fb923c', minimart: '#2dd4bf' }[zn.icon] || '#fff';
        drawWaypointPip(zn.x, zn.z, col, sym);
      }
    }

    // Active police pursuit dots
    var police = ctxData.policeEntities || [];
    for (var po = 0; po < police.length; po++) {
      drawWaypointPip(police[po].x, police[po].z, police[po].color, police[po].label);
    }

    // Vehicles
    for (var v = 0; v < ctxData.vehicles.length; v++) {
      var vh = ctxData.vehicles[v];
      if (vh === ctxData.activeVehicle) continue;
      var vx = toMapX(vh.position.x), vy = toMapY(vh.position.z);
      ctx.fillStyle = vh.type === 'tuktuk' ? '#facc15' : '#22d3ee';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.rect(vx - 3.2, vy - 3.2, 6.4, 6.4); ctx.fill(); ctx.stroke();
    }

    // Active Mission Targets (clamped to edge so player never gets lost in the big city!)
    var targets = ctxData.missionTargets || [];
    for (var t = 0; t < targets.length; t++) {
      var tg = targets[t];
      drawWaypointPip(tg.x, tg.z, tg.color || '#ef4444', tg.label || '!');
    }

    // Camera view cone centered on player
    var camDirX = -Math.sin(ctxData.cameraYaw);
    var camDirZ = -Math.cos(ctxData.cameraYaw);
    var camAng = Math.atan2(camDirZ, camDirX);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(halfW, halfH);
    ctx.arc(halfW, halfH, 22, camAng - 0.42, camAng + 0.42);
    ctx.closePath();
    ctx.fill();

    // Player heading arrow
    ctx.save();
    ctx.translate(halfW, halfH);
    ctx.rotate(Math.atan2(Math.cos(pYaw), Math.sin(pYaw)));
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-4.8, -4.6);
    ctx.lineTo(-2.4, 0);
    ctx.lineTo(-4.8, 4.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  window.MetroCity.HUD = HUD;
})();
