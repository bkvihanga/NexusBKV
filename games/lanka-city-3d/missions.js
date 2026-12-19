/* Metro City 3D — Multi-Stage Sleeping Dogs-Style Mission System */
(function () {
  window.MetroCity = window.MetroCity || {};

  var MISSION_DEFS = [
    { id: 'market_ambush', title: 'Market Ambush', reward: 200 },
    { id: 'stolen_delivery', title: 'Stolen Delivery', reward: 300 },
    { id: 'checkpoint_run', title: 'Checkpoint Run', reward: 350 }
  ];

  var CHECKPOINTS = [
    { x: 28, z: -28 },
    { x: -84, z: -84 },
    { x: 84, z: -84 },
    { x: 84, z: 28 },
    { x: 28, z: 84 },
    { x: -56, z: 28 }
  ];

  function lerpAngle(current, target, t) {
    var diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * Math.min(1, t);
  }

  function formatTime(sec) {
    var s = Math.max(0, Math.ceil(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function createOverheadChevron(colorHex, height) {
    var g = new THREE.Group();
    var cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 0.95, 8),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    cone.rotation.x = Math.PI;
    g.add(cone);
    g.position.y = height || 2.85;
    return g;
  }

  function MissionManager(scene, world) {
    this.scene = scene;
    this.world = world;
    this.active = false;
    this.currentId = null;
    this.stage = 'idle';
    this.missionIndex = 0;
    this.cooldown = 0;

    // Mission 1: 3 Gang Thugs
    this.thugs = [];

    // Mission 2: Stolen Delivery
    this.getawayCar = null;
    this.deliveryBeacon = null;

    // Mission 3: Timed Checkpoints
    this.checkpointIndex = 0;
    this.timeLeft = 0;
    this.checkpointBeacon = null;
  }

  MissionManager.prototype.isReady = function () {
    return !this.active && this.cooldown <= 0;
  };

  MissionManager.prototype.getNextMissionInfo = function () {
    return MISSION_DEFS[this.missionIndex % MISSION_DEFS.length];
  };

  MissionManager.prototype.startNextMission = function (playerPos) {
    if (this.active) return null;
    this.cleanupEntities();

    var def = this.getNextMissionInfo();
    this.active = true;
    this.currentId = def.id;
    this.world.setMissionMarkerVisible(false);

    if (def.id === 'market_ambush') {
      this._startMarketAmbush();
    } else if (def.id === 'stolen_delivery') {
      this._startStolenDelivery(playerPos);
    } else {
      this._startCheckpointRun();
    }
    return def;
  };

  /* ---------- Mission 1: Market Ambush (3 Gang Thugs) ---------- */
  MissionManager.prototype._startMarketAmbush = function () {
    this.stage = 'fight';
    var spawns = [
      { x: 52, z: -2 },
      { x: 60, z: -1 },
      { x: 56, z: 4 }
    ];
    for (var i = 0; i < spawns.length; i++) {
      var rig = window.MetroCity.buildHumanoidRig({
        skinColor: 0xc99368,
        jacketColor: i === 0 ? 0x991b1b : 0x3f101a,
        innerColor: 0x0f172a,
        pantsColor: 0x111827,
        shoeColor: 0xf43f5e,
        hairColor: 0x111111,
        accentColor: 0xfacc15,
        bandana: i === 0
      });
      var chev = createOverheadChevron(0xff2a44, 2.75);
      rig.root.add(chev);
      rig.root.position.set(spawns[i].x, 0, spawns[i].z);
      this.scene.add(rig.root);

      this.thugs.push({
        rig: rig,
        chevron: chev,
        position: new THREE.Vector3(spawns[i].x, 0, spawns[i].z),
        yaw: Math.PI,
        hp: i === 0 ? 95 : 70,
        maxHp: i === 0 ? 95 : 70,
        alive: true,
        hitFlash: 0,
        stagger: 0,
        attackCd: 0.7 + i * 0.35,
        attackAnim: 0,
        walkPhase: Math.random() * 6
      });
    }
  };

  /* ---------- Mission 2: Stolen Delivery (Intercept -> Deliver) ---------- */
  MissionManager.prototype._startStolenDelivery = function (playerPos) {
    this.stage = 'intercept';
    var carGroup = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.3, metalness: 0.55 });
    var darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });

    var chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.4), bodyMat);
    chassis.position.y = 0.78;
    chassis.castShadow = true;
    carGroup.add(chassis);
    var roof = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.68, 2.3), darkMat);
    roof.position.set(0, 1.5, -0.2);
    carGroup.add(roof);
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.88, 4.44), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    stripe.position.y = 0.79;
    carGroup.add(stripe);

    var wGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.28, 14);
    var wMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
    var wheels = [];
    var wPos = [[-1.05, 0.37, 1.35], [1.05, 0.37, 1.35], [-1.05, 0.37, -1.35], [1.05, 0.37, -1.35]];
    for (var i = 0; i < wPos.length; i++) {
      var wh = new THREE.Mesh(wGeo, wMat);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(wPos[i][0], wPos[i][1], wPos[i][2]);
      carGroup.add(wh);
      wheels.push(wh);
    }

    var chev = createOverheadChevron(0xff2a44, 3.25);
    carGroup.add(chev);

    var startNode = { x: 28, z: -28 };
    carGroup.position.set(startNode.x, 0, startNode.z);
    this.scene.add(carGroup);

    this.getawayCar = {
      mesh: carGroup,
      chevron: chev,
      wheels: wheels,
      position: new THREE.Vector3(startNode.x, 0, startNode.z),
      yaw: 0,
      speed: 14.5,
      hp: 140,
      maxHp: 140,
      ramCooldown: 0,
      prevNode: { x: startNode.x, z: startNode.z },
      targetNode: this._pickNextRoadNode(startNode.x, startNode.z, null, playerPos)
    };
  };

  MissionManager.prototype._spawnGoldBeacon = function (x, z, colorHex) {
    var g = new THREE.Group();
    g.position.set(x, 0.2, z);
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(3.8, 4.6, 36),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    var beam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 3.8, 18, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.22, depthWrite: false })
    );
    beam.position.y = 9.0;
    g.add(ring, beam);
    this.scene.add(g);
    return g;
  };

  /* ---------- Mission 3: Timed Escape / Checkpoint Run ---------- */
  MissionManager.prototype._startCheckpointRun = function () {
    this.stage = 'checkpoints';
    this.checkpointIndex = 0;
    this.timeLeft = 75;
    var cp = CHECKPOINTS[0];
    this.checkpointBeacon = this._spawnGoldBeacon(cp.x, cp.z, 0x22d3ee);
  };

  MissionManager.prototype._pickNextRoadNode = function (curX, curZ, prev, playerPos) {
    var coords = this.world.config.ROAD_COORDS;
    var xi = coords.indexOf(curX);
    var zi = coords.indexOf(curZ);
    var list = [];
    if (xi > 0) list.push({ x: coords[xi - 1], z: curZ });
    if (xi < coords.length - 1) list.push({ x: coords[xi + 1], z: curZ });
    if (zi > 0) list.push({ x: curX, z: coords[zi - 1] });
    if (zi < coords.length - 1) list.push({ x: curX, z: coords[zi + 1] });
    if (list.length === 0) return { x: 28, z: 28 };

    var best = list[0], bestScore = -Infinity;
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      var d = Math.hypot(n.x - playerPos.x, n.z - playerPos.z);
      var penalty = (prev && prev.x === n.x && prev.z === n.z) ? 45 : 0;
      var score = d - penalty + Math.random() * 24;
      if (score > bestScore) { bestScore = score; best = n; }
    }
    return best;
  };

  MissionManager.prototype.handleBulletHit = function (origin, dir, maxDist, damage, callbacks) {
    if (!this.active) return null;

    function hitSphere(cx, cy, cz, r) {
      var ocX = cx - origin.x, ocY = cy - origin.y, ocZ = cz - origin.z;
      var tca = ocX * dir.x + ocY * dir.y + ocZ * dir.z;
      if (tca < 0 || tca > maxDist) return -1;
      var dSq = (ocX * ocX + ocY * ocY + ocZ * ocZ) - tca * tca;
      return dSq <= r * r ? tca : -1;
    }

    if (this.currentId === 'market_ambush') {
      var bestIdx = -1, bestT = maxDist;
      for (var i = 0; i < this.thugs.length; i++) {
        var t = this.thugs[i];
        if (!t.alive) continue;
        var hitT = hitSphere(t.position.x, 1.15, t.position.z, 0.78);
        if (hitT > 0 && hitT < bestT) { bestT = hitT; bestIdx = i; }
      }
      if (bestIdx !== -1) {
        var tg = this.thugs[bestIdx];
        tg.hp -= damage;
        tg.hitFlash = 0.18;
        var hp = origin.clone().addScaledVector(dir, bestT);
        if (callbacks.onHit) callbacks.onHit(hp, false);
        if (tg.hp <= 0) {
          tg.alive = false;
          if (tg.rig.root.parent) tg.rig.root.parent.remove(tg.rig.root);
          if (this.thugs.every(function (x) { return !x.alive; })) this._completeMission(callbacks);
        }
        return { dist: bestT, point: hp };
      }
    } else if (this.currentId === 'stolen_delivery' && this.stage === 'intercept' && this.getawayCar) {
      var car = this.getawayCar;
      var ct = hitSphere(car.position.x, 1.0, car.position.z, 2.0);
      if (ct > 0) {
        car.hp -= damage;
        var cp = origin.clone().addScaledVector(dir, ct);
        if (callbacks.onHit) callbacks.onHit(cp, true);
        if (car.hp <= 0) this._advanceToDeliveryStage(callbacks);
        return { dist: ct, point: cp };
      }
    }
    return null;
  };

  MissionManager.prototype.handlePlayerMelee = function (attack, callbacks) {
    if (!this.active) return false;
    var hitAny = false;

    if (this.currentId === 'market_ambush') {
      for (var i = 0; i < this.thugs.length; i++) {
        var t = this.thugs[i];
        if (!t.alive) continue;
        var dx = t.position.x - attack.origin.x;
        var dz = t.position.z - attack.origin.z;
        var dist = Math.hypot(dx, dz);
        if (dist <= attack.range) {
          var dot = (dx * attack.forward.x + dz * attack.forward.z) / Math.max(0.01, dist);
          if (dot > 0.08 || dist < 1.55) {
            hitAny = true;
            t.hp -= attack.damage;
            t.hitFlash = 0.18;
            t.stagger = attack.isKick ? 0.55 : 0.32;
            var push = attack.isKick ? 2.4 : 1.0;
            var r = this.world.resolveCircleCollision(
              t.position.x + (dx / Math.max(0.1, dist)) * push,
              t.position.z + (dz / Math.max(0.1, dist)) * push,
              0.5
            );
            t.position.x = r.x;
            t.position.z = r.z;

            if (callbacks.onHit) callbacks.onHit(t.position.clone().add(new THREE.Vector3(0, 1.3, 0)), attack.isKick);

            if (t.hp <= 0) {
              t.alive = false;
              if (t.rig.root.parent) t.rig.root.parent.remove(t.rig.root);
            }
          }
        }
      }
      if (hitAny && this.thugs.every(function (x) { return !x.alive; })) {
        this._completeMission(callbacks);
      }
    } else if (this.currentId === 'stolen_delivery' && this.stage === 'intercept' && this.getawayCar) {
      var car = this.getawayCar;
      var cdx = car.position.x - attack.origin.x;
      var cdz = car.position.z - attack.origin.z;
      var cdist = Math.hypot(cdx, cdz);
      if (cdist <= attack.range + 1.45) {
        hitAny = true;
        car.hp -= attack.damage;
        if (callbacks.onHit) callbacks.onHit(car.position.clone().add(new THREE.Vector3(0, 1.3, 0)), attack.isKick);
        if (car.hp <= 0) this._advanceToDeliveryStage(callbacks);
      }
    }

    return hitAny;
  };

  MissionManager.prototype._advanceToDeliveryStage = function (callbacks) {
    if (this.getawayCar && this.getawayCar.mesh.parent) {
      this.getawayCar.mesh.parent.remove(this.getawayCar.mesh);
    }
    this.getawayCar = null;
    this.stage = 'deliver';
    this.deliveryBeacon = this._spawnGoldBeacon(-50, 42, 0xfbbf24);
    if (callbacks.onStage) callbacks.onStage('Package recovered! Deliver it to Home Safe House!');
  };

  MissionManager.prototype._completeMission = function (callbacks) {
    var def = this.getNextMissionInfo();
    this.cleanupEntities();
    this.active = false;
    this.currentId = null;
    this.stage = 'idle';
    this.missionIndex += 1;
    this.cooldown = 4.0;
    if (callbacks.onComplete) callbacks.onComplete(def.title, def.reward);
  };

  MissionManager.prototype._failMission = function (msg, callbacks) {
    this.cleanupEntities();
    this.active = false;
    this.currentId = null;
    this.stage = 'idle';
    this.cooldown = 3.0;
    if (callbacks.onFail) callbacks.onFail(msg);
  };

  MissionManager.prototype.update = function (dt, elapsed, player, activeVehicle, callbacks) {
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
      if (this.cooldown <= 0 && !this.active) this.world.setMissionMarkerVisible(true);
    }
    if (!this.active) return;

    var pPos = player.getActivePosition();

    if (this.currentId === 'market_ambush') {
      var aliveCount = 0;
      for (var i = 0; i < this.thugs.length; i++) {
        var t = this.thugs[i];
        if (!t.alive) continue;
        aliveCount++;

        if (t.hitFlash > 0) {
          t.hitFlash = Math.max(0, t.hitFlash - dt);
          t.rig.root.scale.setScalar(1 + t.hitFlash * 0.45);
        } else {
          t.rig.root.scale.setScalar(1);
        }

        if (t.attackCd > 0) t.attackCd = Math.max(0, t.attackCd - dt);
        if (t.attackAnim > 0) t.attackAnim = Math.max(0, t.attackAnim - dt);

        var dx = pPos.x - t.position.x;
        var dz = pPos.z - t.position.z;
        var dist = Math.hypot(dx, dz);

        // Vehicle ram instant heavy damage
        if (activeVehicle && Math.abs(activeVehicle.speed) > 4.2 && dist < activeVehicle.radius + 0.9) {
          t.hp -= 100;
          if (callbacks.onHit) callbacks.onHit(t.position.clone().add(new THREE.Vector3(0, 1.3, 0)), true);
          if (t.hp <= 0) {
            t.alive = false;
            if (t.rig.root.parent) t.rig.root.parent.remove(t.rig.root);
            continue;
          }
        }

        if (t.stagger > 0) {
          t.stagger = Math.max(0, t.stagger - dt);
        } else if (dist < 28 && dist > 1.85) {
          var step = 4.5 * dt;
          var r = this.world.resolveCircleCollision(
            t.position.x + (dx / dist) * step,
            t.position.z + (dz / dist) * step,
            0.5
          );
          t.position.x = r.x; t.position.z = r.z;
          t.yaw = lerpAngle(t.yaw, Math.atan2(dx, dz), dt * 9);
          t.walkPhase += dt * 9.5;
          var sw = Math.sin(t.walkPhase) * 0.52;
          t.rig.leftLeg.hip.rotation.x = sw;
          t.rig.rightLeg.hip.rotation.x = -sw;
          t.rig.leftArm.shoulder.rotation.x = -sw * 0.7;
          t.rig.rightArm.shoulder.rotation.x = sw * 0.7;
        } else if (dist <= 2.15 && !activeVehicle && t.attackCd <= 0) {
          t.attackCd = 1.35;
          t.attackAnim = 0.28;
          t.yaw = Math.atan2(dx, dz);
          if (callbacks.onPlayerHit) callbacks.onPlayerHit(9);
        }

        if (t.attackAnim > 0) {
          t.rig.rightArm.shoulder.rotation.x = -1.65 * Math.sin((t.attackAnim / 0.28) * Math.PI);
        }
        t.chevron.position.y = 2.75 + Math.sin(elapsed * 5 + i) * 0.24;
        t.chevron.rotation.y += dt * 3;
        t.rig.root.position.copy(t.position);
        t.rig.root.rotation.y = t.yaw;
      }
      if (aliveCount === 0) this._completeMission(callbacks);
    }

    if (this.currentId === 'stolen_delivery') {
      if (this.stage === 'intercept' && this.getawayCar) {
        var car = this.getawayCar;
        if (car.ramCooldown > 0) car.ramCooldown = Math.max(0, car.ramCooldown - dt);

        var tdx = car.targetNode.x - car.position.x;
        var tdz = car.targetNode.z - car.position.z;
        var tdist = Math.hypot(tdx, tdz);
        if (tdist < 2.2) {
          var prev = { x: car.targetNode.x, z: car.targetNode.z };
          car.targetNode = this._pickNextRoadNode(prev.x, prev.z, car.prevNode, pPos);
          car.prevNode = prev;
        } else {
          var st = car.speed * dt;
          car.position.x += (tdx / tdist) * st;
          car.position.z += (tdz / tdist) * st;
          car.yaw = lerpAngle(car.yaw, Math.atan2(tdx, tdz), dt * 7);
        }

        car.mesh.position.copy(car.position);
        car.mesh.rotation.y = car.yaw;
        car.chevron.position.y = 3.25 + Math.sin(elapsed * 5.2) * 0.28;
        car.chevron.rotation.y += dt * 3.2;
        for (var w = 0; w < car.wheels.length; w++) car.wheels[w].rotation.x += dt * 15;

        // Ramming check
        var pd = Math.hypot(car.position.x - pPos.x, car.position.z - pPos.z);
        if (activeVehicle && car.ramCooldown <= 0 && pd < activeVehicle.radius + 1.85 && Math.abs(activeVehicle.speed) > 4.2) {
          car.ramCooldown = 0.55;
          car.hp -= Math.round(40 + Math.abs(activeVehicle.speed) * 4);
          activeVehicle.speed *= 0.65;
          if (callbacks.onHit) callbacks.onHit(car.position.clone().add(new THREE.Vector3(0, 1.3, 0)), true);
          if (car.hp <= 0) this._advanceToDeliveryStage(callbacks);
        }
      } else if (this.stage === 'deliver') {
        if (this.deliveryBeacon) this.deliveryBeacon.rotation.y += dt * 1.4;
        if (Math.hypot(pPos.x - (-50), pPos.z - 42) < 6.2) {
          this._completeMission(callbacks);
        }
      }
    }

    if (this.currentId === 'checkpoint_run') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this._failMission("Time's up! Return to Central Plaza to retry.", callbacks);
        return;
      }
      var cp = CHECKPOINTS[this.checkpointIndex];
      if (this.checkpointBeacon) this.checkpointBeacon.rotation.y += dt * 1.8;
      if (Math.hypot(pPos.x - cp.x, pPos.z - cp.z) < 6.0) {
        if (this.checkpointBeacon && this.checkpointBeacon.parent) {
          this.checkpointBeacon.parent.remove(this.checkpointBeacon);
        }
        this.checkpointIndex++;
        if (this.checkpointIndex >= CHECKPOINTS.length) {
          this._completeMission(callbacks);
        } else {
          this.timeLeft += 4;
          var next = CHECKPOINTS[this.checkpointIndex];
          this.checkpointBeacon = this._spawnGoldBeacon(next.x, next.z, 0x22d3ee);
          if (callbacks.onStage) callbacks.onStage('Checkpoint ' + this.checkpointIndex + '/' + CHECKPOINTS.length + '! (+4s)');
        }
      }
    }
  };

  MissionManager.prototype.getBannerState = function (playerPos) {
    if (!this.active) return null;

    if (this.currentId === 'market_ambush') {
      var alive = this.thugs.filter(function (t) { return t.alive; });
      var dist = alive.length > 0 ? Math.round(Math.hypot(alive[0].position.x - playerPos.x, alive[0].position.z - playerPos.z)) : 0;
      return {
        active: true,
        title: 'MARKET AMBUSH',
        desc: dist > 18
          ? 'Head to Night Market Alley (' + dist + 'm) — ' + alive.length + '/3 thugs'
          : 'Defeat the gang thugs (' + alive.length + '/3 remaining)'
      };
    }

    if (this.currentId === 'stolen_delivery') {
      if (this.stage === 'intercept' && this.getawayCar) {
        var d = Math.round(Math.hypot(this.getawayCar.position.x - playerPos.x, this.getawayCar.position.z - playerPos.z));
        return {
          active: true,
          title: 'STOLEN DELIVERY',
          desc: 'Intercept & stop the getaway car (' + d + 'm)',
          hpPct: (this.getawayCar.hp / this.getawayCar.maxHp) * 100
        };
      }
      var hd = Math.round(Math.hypot(-50 - playerPos.x, 42 - playerPos.z));
      return {
        active: true,
        title: 'STOLEN DELIVERY',
        desc: 'Deliver package to Home Safe House (' + hd + 'm)'
      };
    }

    if (this.currentId === 'checkpoint_run') {
      var cp = CHECKPOINTS[this.checkpointIndex];
      var cd = cp ? Math.round(Math.hypot(cp.x - playerPos.x, cp.z - playerPos.z)) : 0;
      return {
        active: true,
        title: 'CHECKPOINT RUN',
        desc: 'Reach checkpoint ' + (this.checkpointIndex + 1) + '/' + CHECKPOINTS.length + ' (' + cd + 'm)',
        timer: formatTime(this.timeLeft)
      };
    }
    return null;
  };

  MissionManager.prototype.getMinimapTargets = function () {
    if (!this.active) return [];
    var out = [];
    if (this.currentId === 'market_ambush') {
      for (var i = 0; i < this.thugs.length; i++) {
        if (this.thugs[i].alive) out.push({ x: this.thugs[i].position.x, z: this.thugs[i].position.z, color: '#ef4444', label: 'T' });
      }
    } else if (this.currentId === 'stolen_delivery') {
      if (this.stage === 'intercept' && this.getawayCar) {
        out.push({ x: this.getawayCar.position.x, z: this.getawayCar.position.z, color: '#ef4444', label: 'C' });
      } else if (this.stage === 'deliver') {
        out.push({ x: -50, z: 42, color: '#fbbf24', label: '★' });
      }
    } else if (this.currentId === 'checkpoint_run') {
      var cp = CHECKPOINTS[this.checkpointIndex];
      if (cp) out.push({ x: cp.x, z: cp.z, color: '#22d3ee', label: '●' });
    }
    return out;
  };

  MissionManager.prototype.cleanupEntities = function () {
    for (var i = 0; i < this.thugs.length; i++) {
      if (this.thugs[i].rig.root.parent) this.thugs[i].rig.root.parent.remove(this.thugs[i].rig.root);
    }
    this.thugs = [];
    if (this.getawayCar && this.getawayCar.mesh.parent) {
      this.getawayCar.mesh.parent.remove(this.getawayCar.mesh);
    }
    this.getawayCar = null;
    if (this.deliveryBeacon && this.deliveryBeacon.parent) {
      this.deliveryBeacon.parent.remove(this.deliveryBeacon);
    }
    this.deliveryBeacon = null;
    if (this.checkpointBeacon && this.checkpointBeacon.parent) {
      this.checkpointBeacon.parent.remove(this.checkpointBeacon);
    }
    this.checkpointBeacon = null;
  };

  MissionManager.prototype.reset = function () {
    this.cleanupEntities();
    this.active = false;
    this.currentId = null;
    this.stage = 'idle';
    this.missionIndex = 0;
    this.cooldown = 0;
    this.world.setMissionMarkerVisible(true);
  };

  window.MetroCity.MissionManager = MissionManager;
})();
