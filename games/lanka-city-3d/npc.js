/* Metro City 3D — Living City: Pedestrians, AI Traffic & Police Wanted System */
(function () {
  window.MetroCity = window.MetroCity || {};

  var PED_JACKETS = [0x2563eb, 0x059669, 0xd97706, 0x7c3aed, 0xdb2777, 0x475569, 0x0d9488, 0xc2410c, 0x64748b];
  var PED_SKINS = [0xd49a6a, 0xc68652, 0xe0b692, 0x9f6b47];
  var TRAFFIC_COLORS = [0xe2e8f0, 0x94a3b8, 0xb91c1c, 0xca8a04, 0x1e40af, 0x15803d, 0x7e22ce];

  function lerpAngle(current, target, t) {
    var diff = target - current;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return current + diff * Math.min(1, t);
  }

  function raySphereHit(origin, dir, center, radius, maxDist) {
    var ocX = center.x - origin.x;
    var ocY = center.y - origin.y;
    var ocZ = center.z - origin.z;
    var tca = ocX * dir.x + ocY * dir.y + ocZ * dir.z;
    if (tca < 0 || tca > maxDist) return -1;
    var dSq = (ocX * ocX + ocY * ocY + ocZ * ocZ) - tca * tca;
    if (dSq > radius * radius) return -1;
    return tca;
  }

  function makeSimpleCarMesh(colorHex, isPolice) {
    var g = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: isPolice ? 0x111827 : colorHex, roughness: 0.35, metalness: 0.5 });
    var glassMat = new THREE.MeshStandardMaterial({ color: 0x3b6088, roughness: 0.15, metalness: 0.72, transparent: true, opacity: 0.8 });

    var chassis = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.72, 4.1), bodyMat);
    chassis.position.y = 0.7;
    chassis.castShadow = true;
    g.add(chassis);

    var cabin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.58, 2.05), isPolice ? new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 }) : bodyMat);
    cabin.position.set(0, 1.32, -0.15);
    cabin.castShadow = true;
    g.add(cabin);

    var glass = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.34, 1.4), glassMat);
    glass.position.set(0, 1.32, -0.15);
    g.add(glass);

    // Headlights & taillights
    var hlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    var hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), hlMat);
    hlL.position.set(-0.62, 0.74, 2.07);
    var hlR = hlL.clone(); hlR.position.x = 0.62;
    g.add(hlL, hlR);

    var tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    var tlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.08), tlMat);
    tlL.position.set(-0.62, 0.76, -2.07);
    var tlR = tlL.clone(); tlR.position.x = 0.62;
    g.add(tlL, tlR);

    var wGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 12);
    var wMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.9 });
    var wPos = [[-0.98, 0.35, 1.25], [0.98, 0.35, 1.25], [-0.98, 0.35, -1.25], [0.98, 0.35, -1.25]];
    var wheels = [];
    for (var i = 0; i < wPos.length; i++) {
      var w = new THREE.Mesh(wGeo, wMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wPos[i][0], wPos[i][1], wPos[i][2]);
      g.add(w);
      wheels.push(w);
    }

    var lightRed = null, lightBlue = null;
    if (isPolice) {
      lightRed = new THREE.MeshBasicMaterial({ color: 0xff2a44 });
      lightBlue = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      var rL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.15, 0.22), lightRed);
      rL.position.set(-0.3, 1.68, -0.15);
      var bR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.15, 0.22), lightBlue);
      bR.position.set(0.3, 1.68, -0.15);
      g.add(rL, bR);
    }

    return { mesh: g, wheels: wheels, lightRed: lightRed, lightBlue: lightBlue };
  }

  function makeSimpleTukTukMesh() {
    var g = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 });
    var stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    var tub = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.68, 1.7), bodyMat);
    tub.position.set(0, 0.62, -0.4);
    g.add(tub);
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.12, 1.74), stripeMat);
    stripe.position.set(0, 0.72, -0.4);
    g.add(stripe);
    var nose = new THREE.Mesh(new THREE.SphereGeometry(0.54, 10, 8), bodyMat);
    nose.position.set(0, 0.7, 0.78);
    g.add(nose);
    var canopy = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.2, 2.2), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
    canopy.position.set(0, 1.82, -0.18);
    g.add(canopy);
    var wGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10);
    var wMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.9 });
    var wheels = [];
    var wPos = [[0, 0.28, 1.05], [-0.76, 0.28, -0.88], [0.76, 0.28, -0.88]];
    for (var i = 0; i < wPos.length; i++) {
      var w = new THREE.Mesh(wGeo, wMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wPos[i][0], wPos[i][1], wPos[i][2]);
      g.add(w);
      wheels.push(w);
    }
    return { mesh: g, wheels: wheels };
  }

  function CityLifeManager(scene, world) {
    this.scene = scene;
    this.world = world;
    this.pedestrians = [];
    this.traffic = [];
    this.officers = [];
    this.cruisers = [];

    // Wanted Star System (0..3)
    this.wantedLevel = 0;
    this.escapeTimer = 0;
    this.escaping = false;
    this.crimeCooldown = 0;
    this.policeSpawnTimer = 0;

    this._spawnPedestrians(18);
    this._spawnTraffic(7);
  }

  /* ---------- Pedestrians ---------- */
  CityLifeManager.prototype._spawnPedestrians = function (count) {
    var roads = [-84, -28, 28, 84];
    var makeRig = window.MetroCity.buildHumanoidRig;
    if (!makeRig) return;

    for (var i = 0; i < count; i++) {
      var road = roads[i % roads.length];
      var isNS = (i % 2 === 0);
      var side = (i % 4 < 2) ? 7.6 : -7.6;
      var along = -95 + Math.random() * 190;
      var x = isNS ? (road + side) : along;
      var z = isNS ? along : (road + side);

      var rig = makeRig({
        skinColor: PED_SKINS[i % PED_SKINS.length],
        jacketColor: PED_JACKETS[i % PED_JACKETS.length],
        innerColor: 0xe2e8f0,
        pantsColor: 0x1e293b,
        shoeColor: 0xf8fafc,
        accentColor: 0x38bdf8
      });
      rig.root.position.set(x, 0.16, z);
      this.scene.add(rig.root);

      this.pedestrians.push({
        rig: rig,
        position: new THREE.Vector3(x, 0.16, z),
        axis: isNS ? 'z' : 'x',
        dir: Math.random() > 0.5 ? 1 : -1,
        laneCoord: road + side,
        speed: 2.3 + Math.random() * 1.1,
        yaw: 0,
        hp: 40,
        alive: true,
        respawnTimer: 0,
        panicTimer: 0,
        panicDir: new THREE.Vector3(),
        walkPhase: Math.random() * 6
      });
    }
  };

  CityLifeManager.prototype.triggerPanic = function (origin, radius) {
    radius = radius || 34;
    for (var i = 0; i < this.pedestrians.length; i++) {
      var p = this.pedestrians[i];
      if (!p.alive) continue;
      var dx = p.position.x - origin.x;
      var dz = p.position.z - origin.z;
      var d = Math.hypot(dx, dz);
      if (d < radius && d > 0.05) {
        p.panicTimer = 6.5;
        p.panicDir.set(dx / d, 0, dz / d);
      }
    }
  };

  /* ---------- AI Traffic Cars & Tuk-Tuks ---------- */
  CityLifeManager.prototype._spawnTraffic = function (count) {
    var lanes = [-84, -28, 28, 84];
    for (var i = 0; i < count; i++) {
      var isTuk = (i === 2 || i === 5);
      var built = isTuk ? makeSimpleTukTukMesh() : makeSimpleCarMesh(TRAFFIC_COLORS[i % TRAFFIC_COLORS.length], false);
      var isNS = (i % 2 === 0);
      var road = lanes[i % lanes.length];
      var dir = (i % 4 < 2) ? 1 : -1;
      var laneOff = dir > 0 ? 3.1 : -3.1;
      var along = -90 + (i * 29) % 180;

      var x = isNS ? road - laneOff : along;
      var z = isNS ? along : road + laneOff;
      var yaw = isNS ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);

      built.mesh.position.set(x, 0, z);
      built.mesh.rotation.y = yaw;
      this.scene.add(built.mesh);

      this.traffic.push({
        mesh: built.mesh,
        wheels: built.wheels,
        position: new THREE.Vector3(x, 0, z),
        axis: isNS ? 'z' : 'x',
        dir: dir,
        yaw: yaw,
        baseSpeed: isTuk ? 8.5 : (10.2 + (i % 3) * 1.1),
        speed: 8.5,
        radius: isTuk ? 1.25 : 1.55
      });
    }
  };

  /* ---------- Police & Wanted System ---------- */
  CityLifeManager.prototype.addWanted = function (stars, reason, onToast) {
    if (this.crimeCooldown > 0 && stars < 2) return;
    this.crimeCooldown = 2.0;
    var prev = this.wantedLevel;
    this.wantedLevel = Math.min(3, Math.max(this.wantedLevel, prev + stars));
    this.escapeTimer = 15;
    this.escaping = false;
    if (this.wantedLevel > prev && typeof onToast === 'function') {
      onToast('WANTED ' + '★'.repeat(this.wantedLevel) + ' — ' + (reason || 'Police alerted!'), 'mission');
    }
  };

  CityLifeManager.prototype.reduceWanted = function (amount) {
    this.wantedLevel = Math.max(0, this.wantedLevel - (amount || 1));
    if (this.wantedLevel === 0) this.clearWanted();
  };

  CityLifeManager.prototype.clearWanted = function () {
    this.wantedLevel = 0;
    this.escapeTimer = 0;
    this.escaping = false;
    for (var i = 0; i < this.officers.length; i++) {
      if (this.officers[i].rig.root.parent) this.officers[i].rig.root.parent.remove(this.officers[i].rig.root);
    }
    this.officers = [];
    for (var j = 0; j < this.cruisers.length; j++) {
      if (this.cruisers[j].mesh.parent) this.cruisers[j].mesh.parent.remove(this.cruisers[j].mesh);
    }
    this.cruisers = [];
  };

  CityLifeManager.prototype._spawnOfficerNear = function (pPos) {
    var makeRig = window.MetroCity.buildHumanoidRig;
    if (!makeRig) return;
    var ang = Math.random() * Math.PI * 2;
    var dist = 28 + Math.random() * 14;
    var rx = Math.max(-130, Math.min(130, pPos.x + Math.cos(ang) * dist));
    var rz = Math.max(-130, Math.min(130, pPos.z + Math.sin(ang) * dist));
    var res = this.world.resolveCircleCollision(rx, rz, 0.52);

    var rig = makeRig({
      skinColor: 0xc99368,
      jacketColor: 0x1e3a8a,
      innerColor: 0x93c5fd,
      pantsColor: 0x0f172a,
      shoeColor: 0x0f172a,
      accentColor: 0xfacc15,
      sunglasses: true
    });
    rig.root.position.set(res.x, 0, res.z);
    this.scene.add(rig.root);

    this.officers.push({
      rig: rig,
      position: new THREE.Vector3(res.x, 0, res.z),
      yaw: 0,
      hp: 80,
      alive: true,
      shootCd: 1.4 + Math.random() * 0.6,
      hitFlash: 0,
      walkPhase: 0
    });
  };

  CityLifeManager.prototype._spawnCruiserNear = function (pPos) {
    var built = makeSimpleCarMesh(0x111827, true);
    var ang = Math.random() * Math.PI * 2;
    var x = Math.max(-130, Math.min(130, pPos.x + Math.cos(ang) * 44));
    var z = Math.max(-130, Math.min(130, pPos.z + Math.sin(ang) * 44));
    built.mesh.position.set(x, 0, z);
    this.scene.add(built.mesh);

    this.cruisers.push({
      mesh: built.mesh,
      wheels: built.wheels,
      lightRed: built.lightRed,
      lightBlue: built.lightBlue,
      position: new THREE.Vector3(x, 0, z),
      yaw: 0,
      speed: 14.5,
      hp: 150,
      ramCd: 0
    });
  };

  /* ---------- Combat Hit Checks ---------- */
  CityLifeManager.prototype.handlePlayerMelee = function (attack, callbacks) {
    var hit = false;
    // Check police officers
    for (var i = 0; i < this.officers.length; i++) {
      var o = this.officers[i];
      if (!o.alive) continue;
      var dx = o.position.x - attack.origin.x;
      var dz = o.position.z - attack.origin.z;
      var d = Math.hypot(dx, dz);
      if (d <= attack.range) {
        hit = true;
        o.hp -= attack.damage;
        o.hitFlash = 0.16;
        if (callbacks.onHit) callbacks.onHit(o.position.clone().add(new THREE.Vector3(0, 1.3, 0)), attack.isKick);
        if (callbacks.onCrime) callbacks.onCrime(1, 'Assaulted police officer!');
        if (o.hp <= 0) {
          o.alive = false;
          if (o.rig.root.parent) o.rig.root.parent.remove(o.rig.root);
        }
      }
    }
    // Check pedestrians
    for (var j = 0; j < this.pedestrians.length; j++) {
      var p = this.pedestrians[j];
      if (!p.alive) continue;
      var pdx = p.position.x - attack.origin.x;
      var pdz = p.position.z - attack.origin.z;
      var pd = Math.hypot(pdx, pdz);
      if (pd <= attack.range) {
        hit = true;
        p.hp -= attack.damage;
        this.triggerPanic(attack.origin, 32);
        if (callbacks.onHit) callbacks.onHit(p.position.clone().add(new THREE.Vector3(0, 1.3, 0)), false);
        if (callbacks.onCrime) callbacks.onCrime(1, 'Attacked a civilian!');
        if (p.hp <= 0) {
          p.alive = false;
          p.respawnTimer = 8.0;
          p.rig.root.visible = false;
        }
      }
    }
    return hit;
  };

  CityLifeManager.prototype.checkBulletHit = function (origin, dir, maxDist, damage, callbacks) {
    var hitDist = maxDist;
    var hitPoint = null;
    var hitType = null;
    var target = null;

    for (var i = 0; i < this.officers.length; i++) {
      var o = this.officers[i];
      if (!o.alive) continue;
      var t = raySphereHit(origin, dir, new THREE.Vector3(o.position.x, 1.15, o.position.z), 0.72, hitDist);
      if (t > 0 && t < hitDist) { hitDist = t; hitType = 'officer'; target = o; }
    }
    for (var j = 0; j < this.pedestrians.length; j++) {
      var p = this.pedestrians[j];
      if (!p.alive) continue;
      var pt = raySphereHit(origin, dir, new THREE.Vector3(p.position.x, 1.15, p.position.z), 0.68, hitDist);
      if (pt > 0 && pt < hitDist) { hitDist = pt; hitType = 'ped'; target = p; }
    }
    for (var c = 0; c < this.cruisers.length; c++) {
      var cr = this.cruisers[c];
      var ct = raySphereHit(origin, dir, new THREE.Vector3(cr.position.x, 1.0, cr.position.z), 1.85, hitDist);
      if (ct > 0 && ct < hitDist) { hitDist = ct; hitType = 'cruiser'; target = cr; }
    }

    if (!target) return null;
    hitPoint = origin.clone().addScaledVector(dir, hitDist);

    if (hitType === 'officer') {
      target.hp -= damage;
      target.hitFlash = 0.16;
      if (callbacks.onCrime) callbacks.onCrime(1, 'Shot at police!');
      if (target.hp <= 0) {
        target.alive = false;
        if (target.rig.root.parent) target.rig.root.parent.remove(target.rig.root);
      }
    } else if (hitType === 'ped') {
      target.hp -= damage;
      this.triggerPanic(hitPoint, 36);
      if (callbacks.onCrime) callbacks.onCrime(1, 'Civilian harmed!');
      if (target.hp <= 0) {
        target.alive = false;
        target.respawnTimer = 8.0;
        target.rig.root.visible = false;
      }
    } else if (hitType === 'cruiser') {
      target.hp -= damage;
      if (target.hp <= 0) {
        if (target.mesh.parent) target.mesh.parent.remove(target.mesh);
        this.cruisers.splice(this.cruisers.indexOf(target), 1);
      }
    }

    return { dist: hitDist, point: hitPoint, type: hitType };
  };

  /* ---------- Per-Frame Update ---------- */
  CityLifeManager.prototype.update = function (dt, elapsed, player, activeVehicle, playerVehicles, callbacks) {
    if (this.crimeCooldown > 0) this.crimeCooldown = Math.max(0, this.crimeCooldown - dt);
    var indoor = !!this.world.currentInterior;
    var pPos = player.getActivePosition();

    // Hide/pause city entities while player is inside an interior room? Keep running lightly.
    if (!indoor) {
      // 1. Update Pedestrians
      for (var i = 0; i < this.pedestrians.length; i++) {
        var p = this.pedestrians[i];
        if (!p.alive) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            p.alive = true;
            p.hp = 40;
            p.panicTimer = 0;
            p.rig.root.visible = true;
          }
          continue;
        }

        var vx = 0, vz = 0, spd = p.speed;
        if (p.panicTimer > 0) {
          p.panicTimer -= dt;
          spd = 7.2;
          vx = p.panicDir.x * spd;
          vz = p.panicDir.z * spd;
          p.rig.leftArm.shoulder.rotation.x = -2.4;
          p.rig.rightArm.shoulder.rotation.x = -2.4;
        } else {
          if (p.axis === 'z') vz = p.dir * spd;
          else vx = p.dir * spd;
          if ((p.axis === 'z' && Math.abs(p.position.z) > 132) || (p.axis === 'x' && Math.abs(p.position.x) > 132)) {
            p.dir *= -1;
          }
        }

        var nx = p.position.x + vx * dt;
        var nz = p.position.z + vz * dt;
        var res = this.world.resolveCircleCollision(nx, nz, 0.45);
        if (res.hit && p.panicTimer <= 0) p.dir *= -1;
        p.position.x = res.x; p.position.z = res.z;
        p.yaw = lerpAngle(p.yaw, Math.atan2(vx, vz), dt * 9);

        p.walkPhase += dt * (p.panicTimer > 0 ? 15 : 7.5);
        var sw = Math.sin(p.walkPhase) * (p.panicTimer > 0 ? 0.72 : 0.42);
        p.rig.leftLeg.hip.rotation.x = sw;
        p.rig.rightLeg.hip.rotation.x = -sw;
        if (p.panicTimer <= 0) {
          p.rig.leftArm.shoulder.rotation.x = -sw * 0.7;
          p.rig.rightArm.shoulder.rotation.x = sw * 0.7;
        }
        p.rig.root.position.copy(p.position);
        p.rig.root.rotation.y = p.yaw;

        // Check if player vehicle bumps pedestrian
        if (activeVehicle && Math.abs(activeVehicle.speed) > 4.5) {
          var bd = Math.hypot(p.position.x - activeVehicle.position.x, p.position.z - activeVehicle.position.z);
          if (bd < activeVehicle.radius + 0.65) {
            p.alive = false; p.respawnTimer = 8; p.rig.root.visible = false;
            this.triggerPanic(p.position, 30);
            if (callbacks.onCrime) callbacks.onCrime(1, 'Hit a pedestrian!');
          }
        }
      }

      // 2. Update AI Traffic Vehicles (yield cleanly when blocked ahead)
      for (var t = 0; t < this.traffic.length; t++) {
        var car = this.traffic[t];
        var fwdX = Math.sin(car.yaw);
        var fwdZ = Math.cos(car.yaw);
        var blocked = false;

        // Yield for player or active player vehicle
        var dpx = pPos.x - car.position.x, dpz = pPos.z - car.position.z;
        var aheadP = dpx * fwdX + dpz * fwdZ;
        var sideP = Math.abs(-dpx * fwdZ + dpz * fwdX);
        if (aheadP > 0 && aheadP < 11.5 && sideP < 3.0) blocked = true;

        // Yield for parked/other player vehicles
        if (!blocked && playerVehicles) {
          for (var pv = 0; pv < playerVehicles.length; pv++) {
            var ov = playerVehicles[pv];
            var ovx = ov.position.x - car.position.x, ovz = ov.position.z - car.position.z;
            var oa = ovx * fwdX + ovz * fwdZ;
            var os = Math.abs(-ovx * fwdZ + ovz * fwdX);
            if (oa > 0 && oa < 10.5 && os < 2.8) { blocked = true; break; }
          }
        }

        // Yield for other traffic cars
        if (!blocked) {
          for (var t2 = 0; t2 < this.traffic.length; t2++) {
            if (t === t2) continue;
            var oc = this.traffic[t2];
            var ox = oc.position.x - car.position.x, oz = oc.position.z - car.position.z;
            var a2 = ox * fwdX + oz * fwdZ;
            var s2 = Math.abs(-ox * fwdZ + oz * fwdX);
            if (a2 > 0 && a2 < 12.0 && s2 < 2.8) { blocked = true; break; }
          }
        }

        var targetSpd = blocked ? 0 : car.baseSpeed;
        car.speed += (targetSpd - car.speed) * Math.min(1, dt * 4.5);

        if (car.axis === 'z') {
          car.position.z += car.dir * car.speed * dt;
          if (car.position.z > 138) car.position.z = -138;
          else if (car.position.z < -138) car.position.z = 138;
        } else {
          car.position.x += car.dir * car.speed * dt;
          if (car.position.x > 138) car.position.x = -138;
          else if (car.position.x < -138) car.position.x = 138;
        }

        car.mesh.position.copy(car.position);
        for (var wh = 0; wh < car.wheels.length; wh++) {
          car.wheels[wh].rotation.x += car.speed * dt * 2.2;
        }

        // Simple push separation with player vehicle
        if (activeVehicle) {
          var cx = activeVehicle.position.x - car.position.x;
          var cz = activeVehicle.position.z - car.position.z;
          var md = activeVehicle.radius + car.radius + 0.1;
          var cdSq = cx * cx + cz * cz;
          if (cdSq > 0.0001 && cdSq < md * md) {
            var cd = Math.sqrt(cdSq);
            activeVehicle.position.x += (cx / cd) * (md - cd);
            activeVehicle.position.z += (cz / cd) * (md - cd);
            activeVehicle.speed *= 0.45;
            car.speed = 0;
          }
        }
      }
    }

    // 3. Police Pursuit & Escape Timer
    if (this.wantedLevel > 0 && !indoor) {
      this.policeSpawnTimer -= dt;
      var desiredOfficers = 1 + this.wantedLevel;
      var desiredCruisers = this.wantedLevel >= 2 ? (this.wantedLevel - 1) : 0;

      var aliveOff = this.officers.filter(function (o) { return o.alive; }).length;
      if (this.policeSpawnTimer <= 0) {
        this.policeSpawnTimer = 4.0;
        if (aliveOff < desiredOfficers) this._spawnOfficerNear(pPos);
        if (this.cruisers.length < desiredCruisers) this._spawnCruiserNear(pPos);
      }

      var closestUnit = Infinity;

      // Officers chase & attack
      for (var oi = 0; oi < this.officers.length; oi++) {
        var o = this.officers[oi];
        if (!o.alive) continue;
        if (o.hitFlash > 0) {
          o.hitFlash = Math.max(0, o.hitFlash - dt);
          o.rig.root.scale.setScalar(1 + o.hitFlash * 0.4);
        } else o.rig.root.scale.setScalar(1);

        var odx = pPos.x - o.position.x, odz = pPos.z - o.position.z;
        var od = Math.hypot(odx, odz);
        if (od < closestUnit) closestUnit = od;

        if (od > 2.2) {
          var ospd = 5.4;
          var or = this.world.resolveCircleCollision(o.position.x + (odx / od) * ospd * dt, o.position.z + (odz / od) * ospd * dt, 0.5);
          o.position.x = or.x; o.position.z = or.z;
          o.yaw = lerpAngle(o.yaw, Math.atan2(odx, odz), dt * 9);
          o.walkPhase += dt * 11;
          var osw = Math.sin(o.walkPhase) * 0.55;
          o.rig.leftLeg.hip.rotation.x = osw; o.rig.rightLeg.hip.rotation.x = -osw;
        }
        o.rig.root.position.copy(o.position);
        o.rig.root.rotation.y = o.yaw;

        o.shootCd -= dt;
        if (od < 26 && o.shootCd <= 0) {
          o.shootCd = 1.45 - this.wantedLevel * 0.16;
          if (callbacks.onPoliceShoot) {
            callbacks.onPoliceShoot(
              o.position.clone().add(new THREE.Vector3(0, 1.4, 0)),
              pPos.clone().add(new THREE.Vector3(0, 1.15, 0)),
              activeVehicle ? 4 : 8
            );
          }
        }
      }

      // Chasing Police Cruisers
      var flash = Math.sin(elapsed * 14) > 0;
      for (var ci = 0; ci < this.cruisers.length; ci++) {
        var cr = this.cruisers[ci];
        if (cr.lightRed && cr.lightBlue) {
          cr.lightRed.color.setHex(flash ? 0xff2a44 : 0x450a0a);
          cr.lightBlue.color.setHex(flash ? 0x0c2e59 : 0x38bdf8);
        }
        var crdx = pPos.x - cr.position.x, crdz = pPos.z - cr.position.z;
        var crd = Math.hypot(crdx, crdz);
        if (crd < closestUnit) closestUnit = crd;

        if (crd > 8.5) {
          var crStep = (11.5 + this.wantedLevel * 2.2) * dt;
          var crr = this.world.resolveCircleCollision(cr.position.x + (crdx / crd) * crStep, cr.position.z + (crdz / crd) * crStep, 1.6);
          cr.position.x = crr.x; cr.position.z = crr.z;
          cr.yaw = lerpAngle(cr.yaw, Math.atan2(crdx, crdz), dt * 6);
        }
        cr.mesh.position.copy(cr.position);
        cr.mesh.rotation.y = cr.yaw;
        for (var cw = 0; cw < cr.wheels.length; cw++) cr.wheels[cw].rotation.x += dt * 12;

        if (cr.ramCd > 0) cr.ramCd = Math.max(0, cr.ramCd - dt);
        if (crd < 3.4 && cr.ramCd <= 0) {
          cr.ramCd = 1.1;
          if (callbacks.onPlayerDamage) callbacks.onPlayerDamage(activeVehicle ? 6 : 12);
        }
      }

      // Escape countdown when far from police
      if (closestUnit > 44) {
        this.escaping = true;
        this.escapeTimer -= dt;
        if (this.escapeTimer <= 0) {
          this.clearWanted();
          if (callbacks.onToast) callbacks.onToast('Wanted level cleared! You escaped the police.', 'success');
        }
      } else {
        this.escaping = false;
        this.escapeTimer = 15;
      }
    }
  };

  CityLifeManager.prototype.getMinimapEntities = function () {
    var out = [];
    for (var i = 0; i < this.officers.length; i++) {
      if (this.officers[i].alive) out.push({ x: this.officers[i].position.x, z: this.officers[i].position.z, color: '#38bdf8', label: '★' });
    }
    for (var j = 0; j < this.cruisers.length; j++) {
      out.push({ x: this.cruisers[j].position.x, z: this.cruisers[j].position.z, color: '#ef4444', label: 'P' });
    }
    return out;
  };

  window.MetroCity.CityLifeManager = CityLifeManager;
})();
