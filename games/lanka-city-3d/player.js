/* Metro City 3D — Smooth Articulated Character Rig & Player Controller */
(function () {
  window.MetroCity = window.MetroCity || {};

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function lerpAngle(current, target, t) {
    return current + normalizeAngle(target - current) * Math.min(1, t);
  }

  // Safe capsule helper (uses native THREE.CapsuleGeometry in r147+, falls back cleanly)
  function createCapsuleGeo(radius, length, capSegs, radSegs) {
    if (typeof THREE.CapsuleGeometry === 'function') {
      return new THREE.CapsuleGeometry(radius, length, capSegs || 6, radSegs || 12);
    }
    return new THREE.CylinderGeometry(radius, radius * 0.92, length + radius * 1.4, radSegs || 12);
  }
  window.MetroCity.createCapsuleGeo = createCapsuleGeo;

  /* Shared smooth stylized humanoid builder for Player, Food Vendor NPC & Gang Thugs */
  function buildHumanoidRig(opts) {
    opts = opts || {};
    var skinMat = new THREE.MeshStandardMaterial({
      color: opts.skinColor || 0xd49a6a,
      roughness: 0.65,
      metalness: 0.05
    });
    var jacketMat = new THREE.MeshStandardMaterial({
      color: opts.jacketColor || 0x1e293b,
      roughness: 0.55,
      metalness: 0.15
    });
    var innerMat = new THREE.MeshStandardMaterial({
      color: opts.innerColor || 0xe2e8f0,
      roughness: 0.7
    });
    var pantsMat = new THREE.MeshStandardMaterial({
      color: opts.pantsColor || 0x111827,
      roughness: 0.78
    });
    var shoeMat = new THREE.MeshStandardMaterial({
      color: opts.shoeColor || 0x0ea5e9,
      roughness: 0.45,
      metalness: 0.15
    });
    var hairMat = new THREE.MeshStandardMaterial({
      color: opts.hairColor || 0x171412,
      roughness: 0.85
    });
    var accentMat = new THREE.MeshStandardMaterial({
      color: opts.accentColor || 0xf43f5e,
      roughness: 0.4,
      metalness: 0.2
    });

    var root = new THREE.Group();
    var bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Soft contact shadow disc
    var shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.56, 20),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.34 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    root.add(shadow);

    // Legs (articulated hip -> thigh -> knee -> calf -> rounded sneaker)
    function buildLeg(sideX) {
      var hipPivot = new THREE.Group();
      hipPivot.position.set(sideX, 0.9, 0);

      var thigh = new THREE.Mesh(createCapsuleGeo(0.115, 0.28, 5, 10), pantsMat);
      thigh.position.y = -0.22;
      thigh.castShadow = true;
      hipPivot.add(thigh);

      var kneePivot = new THREE.Group();
      kneePivot.position.set(0, -0.44, 0);
      hipPivot.add(kneePivot);

      var calf = new THREE.Mesh(createCapsuleGeo(0.095, 0.26, 5, 10), pantsMat);
      calf.position.y = -0.2;
      calf.castShadow = true;
      kneePivot.add(calf);

      var shoe = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), shoeMat);
      shoe.scale.set(0.92, 0.62, 1.55);
      shoe.position.set(0, -0.41, 0.06);
      shoe.castShadow = true;
      kneePivot.add(shoe);

      return { hip: hipPivot, knee: kneePivot };
    }

    var leftLeg = buildLeg(-0.145);
    var rightLeg = buildLeg(0.145);
    bodyGroup.add(leftLeg.hip, rightLeg.hip);

    // Pelvis & belt
    var pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.19, 14), pantsMat);
    pelvis.position.y = 0.93;
    pelvis.scale.set(1.08, 1, 0.78);
    pelvis.castShadow = true;
    bodyGroup.add(pelvis);

    var belt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.05, 14), accentMat);
    belt.position.y = 1.0;
    belt.scale.set(1.08, 1, 0.79);
    bodyGroup.add(belt);

    // Tapered athletic torso / jacket
    var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.225, 0.56, 16), jacketMat);
    torso.position.y = 1.29;
    torso.scale.set(1.08, 1, 0.76);
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Shoulders rounding
    var chest = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), jacketMat);
    chest.position.set(0, 1.48, 0);
    chest.scale.set(1.16, 0.56, 0.78);
    chest.castShadow = true;
    bodyGroup.add(chest);

    // Front open-jacket tee & collar trim
    var tee = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.5, 10), innerMat);
    tee.position.set(0, 1.29, 0.145);
    tee.scale.set(1.2, 1, 0.52);
    bodyGroup.add(tee);

    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 8, 14), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.565, 0);
    bodyGroup.add(collar);

    // Optional chef apron for Colombo Street Kitchen Vendor
    if (opts.apron) {
      var apron = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.62, 0.05), innerMat);
      apron.position.set(0, 1.04, 0.21);
      bodyGroup.add(apron);
    }

    // Neck
    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.098, 0.16, 10), skinMat);
    neck.position.y = 1.63;
    bodyGroup.add(neck);

    // Articulated arms (shoulder -> upper arm -> elbow -> forearm -> hand)
    function buildArm(sideX) {
      var shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(sideX, 1.5, 0);

      var shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), jacketMat);
      shoulderBall.castShadow = true;
      shoulderPivot.add(shoulderBall);

      var upperArm = new THREE.Mesh(createCapsuleGeo(0.082, 0.22, 5, 10), jacketMat);
      upperArm.position.y = -0.18;
      upperArm.castShadow = true;
      shoulderPivot.add(upperArm);

      var elbowPivot = new THREE.Group();
      elbowPivot.position.set(0, -0.35, 0);
      shoulderPivot.add(elbowPivot);

      var forearm = new THREE.Mesh(
        createCapsuleGeo(0.072, 0.2, 5, 10),
        opts.shortSleeves ? skinMat : jacketMat
      );
      forearm.position.y = -0.15;
      forearm.castShadow = true;
      elbowPivot.add(forearm);

      var hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
      hand.position.y = -0.31;
      hand.castShadow = true;
      elbowPivot.add(hand);

      return { shoulder: shoulderPivot, elbow: elbowPivot };
    }

    var leftArm = buildArm(-0.34);
    var rightArm = buildArm(0.34);
    bodyGroup.add(leftArm.shoulder, rightArm.shoulder);

    // Sculpted head with hair, eyes & optional sunglasses / bandana
    var headGroup = new THREE.Group();
    headGroup.position.set(0, 1.84, 0.01);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 14), skinMat);
    head.scale.set(0.92, 1.04, 0.96);
    head.castShadow = true;
    headGroup.add(head);

    var hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.212, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    hairCap.scale.set(0.95, 1.02, 1.0);
    hairCap.position.y = 0.02;
    hairCap.rotation.x = -0.16;
    hairCap.castShadow = true;
    headGroup.add(hairCap);

    // Eyes
    var eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    var eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), eyeMat);
    eyeL.position.set(-0.068, 0.01, 0.185);
    var eyeR = eyeL.clone();
    eyeR.position.x = 0.068;
    headGroup.add(eyeL, eyeR);

    if (opts.sunglasses) {
      var shades = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.065, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.15, metalness: 0.85 })
      );
      shades.position.set(0, 0.02, 0.185);
      headGroup.add(shades);
    }

    if (opts.bandana) {
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.032, 8, 16), accentMat);
      band.rotation.x = Math.PI / 2 - 0.15;
      band.position.set(0, 0.09, 0.0);
      headGroup.add(band);
    }

    bodyGroup.add(headGroup);

    return {
      root: root,
      bodyGroup: bodyGroup,
      headGroup: headGroup,
      leftArm: leftArm,
      rightArm: rightArm,
      leftLeg: leftLeg,
      rightLeg: rightLeg,
      jacketMat: jacketMat
    };
  }
  window.MetroCity.buildHumanoidRig = buildHumanoidRig;

  function Player(scene) {
    this.scene = scene;
    this.spawnPos = new THREE.Vector3(-50, 0, 32.0);
    this.position = this.spawnPos.clone();
    this.yaw = Math.PI; // Facing North toward the avenue & Downtown skyline
    this.velocityY = 0;
    this.onGround = true;
    this.radius = 0.52;
    this.inVehicle = null;

    // Player stats
    this.health = 100;
    this.maxHealth = 100;
    this.stamina = 100;
    this.maxStamina = 100;
    this.money = 100;
    this.sprintBoostTimer = 0;

    // Movement & animation
    this.walkSpeed = 6.6;
    this.runSpeed = 11.4;
    this.boostRunSpeed = 15.2;
    this.jumpVelocity = 9.0;
    this.gravity = 24;
    this.moveSpeed = 0;
    this.walkPhase = 0;

    // 3-Hit Sleeping Dogs Melee Combo (Jab -> Cross -> Spinning Roundhouse Kick)
    this.attackTimer = 0;
    this.attackDuration = 0.34;
    this.attackCooldown = 0;
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.attackHitPending = false;
    this.damageFlash = 0;

    // Outfit color & Weapon system (Fists / Pistol / SMG)
    this.jacketColor = 0x0f172a;
    this.currentWeapon = 'fists';
    this.fireCooldown = 0;
    this.reloadTimer = 0;
    this.weapons = {
      fists: { id: 'fists', name: 'Fists', owned: true },
      pistol: { id: 'pistol', name: 'Pistol', owned: false, mag: 12, magSize: 12, reserve: 24, fireRate: 0.26, reloadTime: 1.0, damage: 38, range: 68, auto: false },
      smg: { id: 'smg', name: 'SMG', owned: false, mag: 30, magSize: 30, reserve: 60, fireRate: 0.095, reloadTime: 1.35, damage: 22, range: 56, auto: true }
    };

    this.rig = buildHumanoidRig({
      skinColor: 0xd49a6a,
      jacketColor: this.jacketColor,
      innerColor: 0xf8fafc,
      pantsColor: 0x1e293b,
      shoeColor: 0x22d3ee,
      hairColor: 0x111111,
      accentColor: 0xf43f5e,
      sunglasses: true
    });
    this._buildWeaponMeshes();
    this.mesh = this.rig.root;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
    this.scene.add(this.mesh);
  }

  Player.prototype._buildWeaponMeshes = function () {
    var metalMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.3 });
    var accentMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 });

    // Pistol attached to right hand
    this.pistolMesh = new THREE.Group();
    var pSlide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.32), metalMat);
    pSlide.position.set(0, -0.02, 0.14);
    var pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.09), accentMat);
    pGrip.position.set(0, -0.11, 0.03);
    pGrip.rotation.x = 0.22;
    this.pistolMesh.add(pSlide, pGrip);
    this.pistolMesh.position.set(0, -0.32, 0.05);
    this.pistolMesh.rotation.x = Math.PI * 0.5;
    this.pistolMesh.visible = false;
    this.rig.rightArm.elbow.add(this.pistolMesh);

    // Compact SMG attached to right hand
    this.smgMesh = new THREE.Group();
    var sBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.48), metalMat);
    sBody.position.set(0, -0.02, 0.18);
    var sMag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.08), accentMat);
    sMag.position.set(0, -0.16, 0.22);
    var sBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 8), accentMat);
    sBarrel.rotation.x = Math.PI * 0.5;
    sBarrel.position.set(0, 0.0, 0.48);
    this.smgMesh.add(sBody, sMag, sBarrel);
    this.smgMesh.position.set(0, -0.32, 0.05);
    this.smgMesh.rotation.x = Math.PI * 0.5;
    this.smgMesh.visible = false;
    this.rig.rightArm.elbow.add(this.smgMesh);
  };

  Player.prototype.setJacketColor = function (hex) {
    this.jacketColor = hex;
    if (this.rig && this.rig.jacketMat) {
      this.rig.jacketMat.color.setHex(hex);
    }
  };

  Player.prototype.equipWeapon = function (id) {
    var w = this.weapons[id];
    if (!w || !w.owned) return false;
    if (this.currentWeapon !== id) {
      this.currentWeapon = id;
      this.reloadTimer = 0;
    }
    this.pistolMesh.visible = (id === 'pistol');
    this.smgMesh.visible = (id === 'smg');
    return true;
  };

  Player.prototype.cycleWeapon = function () {
    var order = ['fists', 'pistol', 'smg'];
    var idx = order.indexOf(this.currentWeapon);
    for (var i = 1; i <= order.length; i++) {
      var cand = order[(idx + i) % order.length];
      if (this.weapons[cand].owned) {
        this.equipWeapon(cand);
        return cand;
      }
    }
    return 'fists';
  };

  Player.prototype.addWeaponOrAmmo = function (id) {
    var w = this.weapons[id];
    if (!w || id === 'fists') return;
    if (!w.owned) {
      w.owned = true;
      w.mag = w.magSize;
      w.reserve = w.magSize * 2;
      this.equipWeapon(id);
    } else {
      w.reserve += w.magSize * 2;
    }
  };

  Player.prototype.startReload = function () {
    var w = this.weapons[this.currentWeapon];
    if (!w || w.id === 'fists' || this.reloadTimer > 0) return false;
    if (w.mag >= w.magSize || w.reserve <= 0) return false;
    this.reloadTimer = w.reloadTime;
    return true;
  };

  Player.prototype.consumeShot = function (cameraYaw) {
    var w = this.weapons[this.currentWeapon];
    if (!w || w.id === 'fists' || this.inVehicle) return { fired: false };
    if (this.reloadTimer > 0 || this.fireCooldown > 0) return { fired: false };
    if (w.mag <= 0) {
      if (w.reserve > 0) this.startReload();
      return { fired: false, empty: true };
    }
    w.mag -= 1;
    this.fireCooldown = w.fireRate;
    if (typeof cameraYaw === 'number') {
      this.yaw = cameraYaw + Math.PI;
    }
    var muzzle = new THREE.Vector3(
      this.position.x + Math.sin(this.yaw) * 0.72,
      this.position.y + 1.46,
      this.position.z + Math.cos(this.yaw) * 0.72
    );
    if (w.mag === 0 && w.reserve > 0) {
      this.startReload();
    }
    return { fired: true, weapon: w, muzzle: muzzle };
  };

  Player.prototype.applySprintBoost = function (seconds) {
    this.sprintBoostTimer = Math.max(this.sprintBoostTimer, seconds || 20);
  };

  Player.prototype.takeDamage = function (amount) {
    if (this.inVehicle) return false;
    this.health = Math.max(0, this.health - amount);
    this.damageFlash = 0.25;
    return this.health <= 0;
  };

  Player.prototype.startPunch = function () {
    if (this.inVehicle || this.attackCooldown > 0) return false;
    if (this.comboResetTimer > 0) {
      this.comboStep = (this.comboStep % 3) + 1;
    } else {
      this.comboStep = 1;
    }
    this.attackDuration = this.comboStep === 3 ? 0.44 : 0.3;
    this.attackTimer = this.attackDuration;
    this.attackCooldown = this.comboStep === 3 ? 0.48 : 0.28;
    this.comboResetTimer = 0.9;
    this.attackHitPending = true;
    return true;
  };

  Player.prototype.consumeAttackHit = function () {
    if (!this.attackHitPending || this.attackTimer <= 0) return null;
    var progress = 1 - this.attackTimer / this.attackDuration;
    if (progress >= 0.24 && progress <= 0.72) {
      this.attackHitPending = false;
      var forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      var origin = this.position.clone().add(new THREE.Vector3(0, 1.2, 0));
      var isKick = this.comboStep === 3;
      return {
        origin: origin,
        forward: forward,
        range: isKick ? 3.45 : (this.comboStep === 2 ? 3.05 : 2.9),
        damage: isKick ? 52 : (this.comboStep === 2 ? 34 : 28),
        comboStep: this.comboStep,
        isKick: isKick
      };
    }
    return null;
  };

  Player.prototype.enterVehicle = function (vehicle) {
    this.inVehicle = vehicle;
    this.mesh.visible = false;
    this.velocityY = 0;
    this.moveSpeed = 0;
    this.attackTimer = 0;
    this.attackHitPending = false;
  };

  Player.prototype.exitVehicle = function (vehicle, world) {
    this.inVehicle = null;
    var sin = Math.sin(vehicle.rotation);
    var cos = Math.cos(vehicle.rotation);
    var candidates = [
      { x: vehicle.position.x - cos * 2.25, z: vehicle.position.z + sin * 2.25 },
      { x: vehicle.position.x + cos * 2.25, z: vehicle.position.z - sin * 2.25 },
      { x: vehicle.position.x - sin * 3.0, z: vehicle.position.z - cos * 3.0 },
      { x: vehicle.position.x + sin * 3.0, z: vehicle.position.z + cos * 3.0 }
    ];

    var chosen = { x: vehicle.position.x, z: vehicle.position.z };
    for (var i = 0; i < candidates.length; i++) {
      if (world.isPointClear(candidates[i].x, candidates[i].z, this.radius + 0.12)) {
        chosen = candidates[i];
        break;
      }
    }

    var resolved = world.resolveCircleCollision(chosen.x, chosen.z, this.radius);
    this.position.set(resolved.x, 0, resolved.z);
    this.yaw = vehicle.rotation;
    this.velocityY = 0;
    this.onGround = true;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
    this.mesh.visible = true;
  };

  Player.prototype.getActivePosition = function () {
    return this.inVehicle ? this.inVehicle.position : this.position;
  };

  Player.prototype.update = function (dt, input, cameraYaw, world) {
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);
    if (this.comboResetTimer > 0) this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt);
    if (this.sprintBoostTimer > 0) this.sprintBoostTimer = Math.max(0, this.sprintBoostTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.reloadTimer > 0) {
      this.reloadTimer = Math.max(0, this.reloadTimer - dt);
      if (this.reloadTimer === 0) {
        var rw = this.weapons[this.currentWeapon];
        if (rw && rw.id !== 'fists') {
          var take = Math.min(rw.magSize - rw.mag, rw.reserve);
          rw.mag += take;
          rw.reserve -= take;
        }
      }
    }

    if (this.inVehicle) {
      this.position.copy(this.inVehicle.position);
      this.yaw = this.inVehicle.rotation;
      this.stamina = Math.max(12, this.stamina - 0.12 * dt);
      return;
    }

    // Combined keyboard + analog joystick movement axes (-1..1)
    var strafe = (input.right ? 1 : 0) - (input.left ? 1 : 0) + (input.moveX || 0);
    var drive = (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + (input.moveY || 0);

    var inputMag = Math.min(1, Math.hypot(strafe, drive));
    var moving = inputMag > 0.08;

    // Camera-relative world direction
    var fwdX = -Math.sin(cameraYaw);
    var fwdZ = -Math.cos(cameraYaw);
    var rightX = Math.cos(cameraYaw);
    var rightZ = -Math.sin(cameraYaw);

    var moveX = fwdX * drive + rightX * strafe;
    var moveZ = fwdZ * drive + rightZ * strafe;

    var boosted = this.sprintBoostTimer > 0;
    var sprinting = moving && (input.sprint || boosted) && (this.stamina > 3 || boosted);

    if (sprinting && !boosted) {
      this.stamina = Math.max(0, this.stamina - 15 * dt);
    } else if (boosted) {
      this.stamina = Math.min(this.maxStamina, this.stamina + 12 * dt);
    } else {
      if (this.stamina < 85) {
        this.stamina = Math.min(85, this.stamina + (moving ? 5.5 : 9.0) * dt);
      } else {
        this.stamina = Math.max(15, this.stamina - (moving ? 0.35 : 0.08) * dt);
      }
    }

    var targetSpeed = 0;
    if (moving) {
      var len = Math.hypot(moveX, moveZ) || 1;
      moveX /= len;
      moveZ /= len;
      var maxSpd = sprinting ? (boosted ? this.boostRunSpeed : this.runSpeed) : this.walkSpeed;
      targetSpeed = maxSpd * inputMag;
      this.yaw = lerpAngle(this.yaw, Math.atan2(moveX, moveZ), dt * 13);
    }

    this.moveSpeed += (targetSpeed - this.moveSpeed) * Math.min(1, dt * 14);
    var stepX = moveX * targetSpeed * dt;
    var stepZ = moveZ * targetSpeed * dt;

    // Forward martial-arts lunge during attacks
    if (this.attackTimer > 0.14) {
      var lunge = this.comboStep === 3 ? 3.8 : 2.3;
      stepX += Math.sin(this.yaw) * lunge * dt;
      stepZ += Math.cos(this.yaw) * lunge * dt;
    }

    var resolved = world.resolveCircleCollision(
      this.position.x + stepX,
      this.position.z + stepZ,
      this.radius
    );
    this.position.x = resolved.x;
    this.position.z = resolved.z;

    // Jump & gravity
    if (input.jump && this.onGround) {
      this.velocityY = this.jumpVelocity;
      this.onGround = false;
    }
    this.velocityY -= this.gravity * dt;
    this.position.y += this.velocityY * dt;
    if (this.position.y <= 0) {
      this.position.y = 0;
      this.velocityY = 0;
      this.onGround = true;
    }

    // Smooth articulated limb animation
    var rig = this.rig;
    if (moving && this.onGround) {
      this.walkPhase += dt * (sprinting ? (boosted ? 16 : 13.5) : 9.2);
      var sw = Math.sin(this.walkPhase) * (sprinting ? 0.72 : 0.48) * inputMag;
      rig.leftLeg.hip.rotation.x = sw;
      rig.rightLeg.hip.rotation.x = -sw;
      rig.leftLeg.knee.rotation.x = Math.max(0, -sw * 0.9);
      rig.rightLeg.knee.rotation.x = Math.max(0, sw * 0.9);
      rig.leftArm.shoulder.rotation.x = -sw * 0.78;
      rig.rightArm.shoulder.rotation.x = sw * 0.78;
      rig.leftArm.elbow.rotation.x = -0.35 - Math.max(0, -sw * 0.4);
      rig.rightArm.elbow.rotation.x = -0.35 - Math.max(0, sw * 0.4);
      rig.bodyGroup.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.065;
      rig.bodyGroup.rotation.x = sprinting ? 0.14 : 0.05;
    } else if (!this.onGround) {
      rig.leftLeg.hip.rotation.x = -0.35;
      rig.rightLeg.hip.rotation.x = 0.25;
      rig.leftLeg.knee.rotation.x = 0.5;
      rig.rightLeg.knee.rotation.x = 0.2;
      rig.leftArm.shoulder.rotation.x = -0.6;
      rig.rightArm.shoulder.rotation.x = -0.6;
      rig.bodyGroup.position.y = 0;
      rig.bodyGroup.rotation.x = 0.06;
    } else {
      rig.leftLeg.hip.rotation.x *= 0.8;
      rig.rightLeg.hip.rotation.x *= 0.8;
      rig.leftLeg.knee.rotation.x *= 0.8;
      rig.rightLeg.knee.rotation.x *= 0.8;
      rig.leftArm.shoulder.rotation.x *= 0.8;
      rig.rightArm.shoulder.rotation.x *= 0.8;
      rig.leftArm.elbow.rotation.x = -0.18;
      rig.rightArm.elbow.rotation.x = -0.18;
      rig.bodyGroup.position.y = Math.sin(Date.now() * 0.0032) * 0.018;
      rig.bodyGroup.rotation.x *= 0.8;
    }

    // Firearm aim pose overrides right arm cleanly when Pistol / SMG equipped
    if (this.currentWeapon !== 'fists') {
      var recoil = this.fireCooldown > 0 ? Math.min(0.28, this.fireCooldown * 2.2) : 0;
      rig.rightArm.shoulder.rotation.x = -1.52 - recoil;
      rig.rightArm.elbow.rotation.x = -0.08;
      rig.bodyGroup.rotation.y *= 0.8;
    } else if (this.attackTimer > 0) {
      var p = 1 - this.attackTimer / this.attackDuration;
      var thrust = Math.sin(p * Math.PI);
      if (this.comboStep === 1) {
        // Fast Left Jab
        rig.leftArm.shoulder.rotation.x = -1.65 * thrust;
        rig.leftArm.elbow.rotation.x = -0.1;
        rig.rightArm.shoulder.rotation.x = -0.9;
        rig.rightArm.elbow.rotation.x = -1.1;
        rig.bodyGroup.rotation.y = 0.4 * thrust;
      } else if (this.comboStep === 2) {
        // Heavy Right Cross
        rig.rightArm.shoulder.rotation.x = -1.78 * thrust;
        rig.rightArm.elbow.rotation.x = -0.05;
        rig.leftArm.shoulder.rotation.x = -0.8;
        rig.leftArm.elbow.rotation.x = -1.2;
        rig.bodyGroup.rotation.y = -0.58 * thrust;
      } else {
        // Spinning Roundhouse Kick
        rig.bodyGroup.rotation.y = p * Math.PI * 2;
        rig.rightLeg.hip.rotation.x = -1.48 * thrust;
        rig.rightLeg.knee.rotation.x = 0.15 * thrust;
        rig.leftArm.shoulder.rotation.x = -0.7 * thrust;
        rig.rightArm.shoulder.rotation.x = 0.6 * thrust;
      }
    } else {
      rig.bodyGroup.rotation.y *= 0.78;
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
  };

  Player.prototype.respawnAtHome = function () {
    this.inVehicle = null;
    this.position.copy(this.spawnPos);
    this.yaw = Math.PI;
    this.velocityY = 0;
    this.onGround = true;
    this.health = this.maxHealth;
    this.stamina = this.maxStamina;
    this.mesh.visible = true;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
  };

  Player.prototype.reset = function () {
    this.respawnAtHome();
    this.money = 100;
    this.sprintBoostTimer = 0;
    this.setJacketColor(0x0f172a);
    this.weapons.pistol.owned = false; this.weapons.pistol.mag = 12; this.weapons.pistol.reserve = 24;
    this.weapons.smg.owned = false; this.weapons.smg.mag = 30; this.weapons.smg.reserve = 60;
    this.equipWeapon('fists');
  };

  window.MetroCity.Player = Player;
})();
