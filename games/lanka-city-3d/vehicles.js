/* Metro City 3D — Smooth Sculpted Vehicles, Headlight Beams & Parking Zones */
(function () {
  window.MetroCity = window.MetroCity || {};

  function createDetailedWheel(radius, width) {
    var group = new THREE.Group();
    var tire = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, width, 20),
      new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.92 })
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    group.add(tire);

    var rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.025, 16),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 })
    );
    rim.rotation.z = Math.PI / 2;
    group.add(rim);

    // Subtle alloy spoke bar for crisp wheel-spin feedback
    var spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.05, radius * 0.95, 0.07),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 })
    );
    group.add(spoke);
    var spoke2 = spoke.clone();
    spoke2.rotation.x = Math.PI / 2;
    group.add(spoke2);

    return group;
  }

  function createHeadlightBeam(width, length) {
    var beam = new THREE.Mesh(
      new THREE.PlaneGeometry(width, length),
      new THREE.MeshBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      })
    );
    beam.rotation.x = -Math.PI / 2;
    return beam;
  }

  function Vehicle(scene, opts) {
    this.scene = scene;
    this.id = opts.id;
    this.type = opts.type; // 'car' | 'tuktuk'
    this.name = opts.name;
    this.position = new THREE.Vector3(opts.x, 0, opts.z);
    this.spawnPos = new THREE.Vector3(opts.x, 0, opts.z);
    this.rotation = opts.rotation || 0;
    this.spawnRotation = opts.rotation || 0;

    this.speed = 0;
    this.steerAngle = 0;
    this.maxSpeed = opts.maxSpeed || 24;
    this.reverseMax = opts.reverseMax || 8.5;
    this.accel = opts.accel || 19;
    this.brakeDecel = opts.brakeDecel || 30;
    this.turnSpeed = opts.turnSpeed || 2.4;
    this.radius = opts.radius || 1.55;
    this.parkedZoneId = null;
    this.isPolice = !!opts.isPolice;

    this.wheels = [];
    this.steerPivots = [];
    this.brakeLights = [];
    this.lightbarRed = null;
    this.lightbarBlue = null;

    this.mesh = new THREE.Group();
    if (this.type === 'tuktuk') {
      this._buildTukTuk(opts.color || 0xdc2626);
    } else {
      this._buildCar(this.isPolice ? 0x111827 : (opts.color || 0x1d4ed8));
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotation;
    this.scene.add(this.mesh);
  }

  Vehicle.prototype._buildCar = function (bodyColor) {
    var bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.26,
      metalness: 0.58
    });
    var trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.25 });
    var glassMat = new THREE.MeshStandardMaterial({
      color: 0x3b6088,
      roughness: 0.14,
      metalness: 0.72,
      transparent: true,
      opacity: 0.78
    });
    var hlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    var tailMatBase = new THREE.MeshBasicMaterial({ color: 0x991b1b });

    // Ground contact shadow
    var shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 5.0),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.4 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    this.mesh.add(shadow);

    // Sculpted beveled side-profile sedan body via ExtrudeGeometry
    var shape = new THREE.Shape();
    shape.moveTo(-2.15, 0.36);
    shape.lineTo(2.15, 0.36);
    shape.lineTo(2.22, 0.62);
    shape.quadraticCurveTo(2.18, 0.92, 1.75, 0.96);
    shape.lineTo(0.95, 1.02);
    shape.lineTo(0.35, 1.48);
    shape.quadraticCurveTo(-0.35, 1.56, -0.95, 1.46);
    shape.lineTo(-1.55, 1.02);
    shape.lineTo(-2.05, 0.96);
    shape.quadraticCurveTo(-2.22, 0.78, -2.15, 0.36);

    var extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.66,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.1,
      bevelSegments: 3
    });
    // Rotate so length aligns along +Z (forward) and width along X
    extrudeGeo.center();
    extrudeGeo.rotateY(Math.PI / 2);
    var body = new THREE.Mesh(extrudeGeo, bodyMat);
    body.position.set(0, 0.96, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    this.mesh.add(body);

    // Sleek glossy glass greenhouse wrap
    var wsFront = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.44, 0.85), glassMat);
    wsFront.position.set(0, 1.32, 0.56);
    wsFront.rotation.x = 0.62;
    this.mesh.add(wsFront);

    var wsRear = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.4, 0.78), glassMat);
    wsRear.position.set(0, 1.32, -1.16);
    wsRear.rotation.x = -0.58;
    this.mesh.add(wsRear);

    var sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.32, 1.35), glassMat);
    sideGlass.position.set(0, 1.3, -0.26);
    this.mesh.add(sideGlass);

    // Lower front grille & rear diffuser
    var grille = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 0.12), trimMat);
    grille.position.set(0, 0.62, 2.27);
    this.mesh.add(grille);

    var diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.2, 0.14), trimMat);
    diffuser.position.set(0, 0.52, -2.26);
    this.mesh.add(diffuser);

    // Headlights + soft dusk road beams
    var hlL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.1), hlMat);
    hlL.position.set(-0.66, 0.82, 2.26);
    var hlR = hlL.clone();
    hlR.position.x = 0.66;
    this.mesh.add(hlL, hlR);

    var beamL = createHeadlightBeam(1.25, 5.2);
    beamL.position.set(-0.66, 0.05, 4.85);
    var beamR = createHeadlightBeam(1.25, 5.2);
    beamR.position.set(0.66, 0.05, 4.85);
    this.mesh.add(beamL, beamR);

    // Taillights
    var tlMatL = tailMatBase.clone();
    var tlMatR = tailMatBase.clone();
    var tlL = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.1), tlMatL);
    tlL.position.set(-0.62, 0.86, -2.26);
    var tlR = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.1), tlMatR);
    tlR.position.set(0.62, 0.86, -2.26);
    this.mesh.add(tlL, tlR);
    this.brakeLights.push(tlMatL, tlMatR);

    // Optional Police Cruiser livery + flashing red/blue roof lightbar
    if (this.isPolice) {
      var whiteBand = new THREE.Mesh(
        new THREE.BoxGeometry(1.98, 0.42, 1.85),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
      );
      whiteBand.position.set(0, 0.9, -0.15);
      this.mesh.add(whiteBand);

      var barBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.28), trimMat);
      barBase.position.set(0, 1.72, -0.2);
      this.mesh.add(barBase);

      this.lightbarRed = new THREE.MeshBasicMaterial({ color: 0xff2a44 });
      this.lightbarBlue = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      var redL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.22), this.lightbarRed);
      redL.position.set(-0.32, 1.76, -0.2);
      var blueR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.22), this.lightbarBlue);
      blueR.position.set(0.32, 1.76, -0.2);
      this.mesh.add(redL, blueR);
    }

    // 4 Detailed wheels (front steerable)
    var wc = [
      [-1.02, 0.37, 1.38, true], [1.02, 0.37, 1.38, true],
      [-1.02, 0.37, -1.35, false], [1.02, 0.37, -1.35, false]
    ];
    for (var i = 0; i < wc.length; i++) {
      var w = createDetailedWheel(0.37, 0.28);
      if (wc[i][3]) {
        var pivot = new THREE.Group();
        pivot.position.set(wc[i][0], wc[i][1], wc[i][2]);
        pivot.add(w);
        this.mesh.add(pivot);
        this.steerPivots.push(pivot);
      } else {
        w.position.set(wc[i][0], wc[i][1], wc[i][2]);
        this.mesh.add(w);
      }
      this.wheels.push(w);
    }
  };

  Vehicle.prototype._buildTukTuk = function (bodyColor) {
    var bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.35 });
    var goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.3 });
    var canopyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    var chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    var glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.6 });
    var tailMatBase = new THREE.MeshBasicMaterial({ color: 0x991b1b });

    var shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 3.2),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.36 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    this.mesh.add(shadow);

    // Rounded rear tub
    var tub = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.78, 1.85, 16), bodyMat);
    tub.rotation.x = Math.PI / 2;
    tub.scale.set(1.02, 1.0, 0.52);
    tub.position.set(0, 0.68, -0.45);
    tub.castShadow = true;
    this.mesh.add(tub);

    var stripe = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.72), goldMat);
    stripe.position.set(0, 0.74, -0.45);
    this.mesh.add(stripe);

    // Sculpted rounded front nose fairing
    var cowl = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), bodyMat);
    cowl.scale.set(0.95, 0.92, 1.15);
    cowl.position.set(0, 0.76, 0.84);
    cowl.castShadow = true;
    this.mesh.add(cowl);

    // Classic round chrome headlight + road beam
    var hl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.12, 14), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.86, 1.48);
    this.mesh.add(hl);
    var beam = createHeadlightBeam(1.35, 4.4);
    beam.position.set(0, 0.05, 3.6);
    this.mesh.add(beam);

    // Curved windshield
    var ws = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.72, 0.65, 14, 1, true, -0.9, 1.8), glassMat);
    ws.position.set(0, 1.45, 0.45);
    this.mesh.add(ws);

    // Bench seat
    var seat = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.24, 0.6), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 }));
    seat.position.set(0, 0.88, -0.78);
    this.mesh.add(seat);

    // Chrome canopy support poles
    var poles = [[-0.64, 1.48, 0.82], [0.64, 1.48, 0.82], [-0.74, 1.44, -1.24], [0.74, 1.44, -1.24]];
    for (var i = 0; i < poles.length; i++) {
      var p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.08, 8), chromeMat);
      p.position.set(poles[i][0], poles[i][1], poles[i][2]);
      this.mesh.add(p);
    }

    // Arched soft-top canvas canopy
    var canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 2.38, 16, 1, false, 0, Math.PI), canopyMat);
    canopy.rotation.z = Math.PI / 2;
    canopy.rotation.y = Math.PI / 2;
    canopy.scale.set(1.0, 0.26, 1.0);
    canopy.position.set(0, 1.92, -0.2);
    canopy.castShadow = true;
    this.mesh.add(canopy);

    // Taillights
    var tlMatL = tailMatBase.clone();
    var tlMatR = tailMatBase.clone();
    var tlL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.08), tlMatL);
    tlL.position.set(-0.56, 0.68, -1.38);
    var tlR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.08), tlMatR);
    tlR.position.set(0.56, 0.68, -1.38);
    this.mesh.add(tlL, tlR);
    this.brakeLights.push(tlMatL, tlMatR);

    // 3 detailed wheels
    var fPivot = new THREE.Group();
    fPivot.position.set(0, 0.29, 1.16);
    var fWheel = createDetailedWheel(0.29, 0.22);
    fPivot.add(fWheel);
    this.mesh.add(fPivot);
    this.steerPivots.push(fPivot);
    this.wheels.push(fWheel);

    var rL = createDetailedWheel(0.3, 0.22);
    rL.position.set(-0.82, 0.3, -0.92);
    var rR = createDetailedWheel(0.3, 0.22);
    rR.position.set(0.82, 0.3, -0.92);
    this.mesh.add(rL, rR);
    this.wheels.push(rL, rR);
  };

  Vehicle.prototype.update = function (dt, isDriven, controls, world) {
    var braking = false;
    if (isDriven && controls) {
      var throttle = Math.max(-1, Math.min(1, controls.throttle || 0));
      var steer = Math.max(-1, Math.min(1, controls.steer || 0));
      var handbrake = !!controls.handbrake;

      if (handbrake) {
        braking = true;
        var hb = this.brakeDecel * 1.45 * dt;
        this.speed = Math.abs(this.speed) <= hb ? 0 : this.speed - Math.sign(this.speed) * hb;
      } else if (throttle > 0.08) {
        if (this.speed < 0) { this.speed += this.brakeDecel * dt; braking = true; }
        else { this.speed = Math.min(this.maxSpeed, this.speed + this.accel * throttle * dt); }
      } else if (throttle < -0.08) {
        if (this.speed > 0.5) { this.speed -= this.brakeDecel * (-throttle) * dt; braking = true; }
        else { this.speed = Math.max(-this.reverseMax, this.speed + this.accel * 0.72 * throttle * dt); braking = true; }
      } else {
        var drag = 7.8 * dt;
        this.speed = Math.abs(this.speed) <= drag ? 0 : this.speed - Math.sign(this.speed) * drag;
      }

      this.steerAngle += (-steer * 0.42 - this.steerAngle) * Math.min(1, dt * 12);
      if (Math.abs(this.speed) > 0.25) {
        var sf = Math.min(1, Math.abs(this.speed) / 5.5);
        var dir = this.speed >= 0 ? 1 : -1;
        this.rotation += -steer * this.turnSpeed * sf * (handbrake ? 1.35 : 1.0) * dir * dt;
      }
    } else {
      var id = 12 * dt;
      this.speed = Math.abs(this.speed) <= id ? 0 : this.speed - Math.sign(this.speed) * id;
      this.steerAngle *= 0.85;
    }

    var nx = this.position.x + Math.sin(this.rotation) * this.speed * dt;
    var nz = this.position.z + Math.cos(this.rotation) * this.speed * dt;
    var resolved = world.resolveCircleCollision(nx, nz, this.radius);
    if (resolved.hit) this.speed *= 0.45;
    this.position.x = resolved.x;
    this.position.z = resolved.z;

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotation;

    for (var i = 0; i < this.wheels.length; i++) {
      this.wheels[i].rotation.x += this.speed * dt * 2.5;
    }
    for (var j = 0; j < this.steerPivots.length; j++) {
      this.steerPivots[j].rotation.y = this.steerAngle;
    }
    var bc = braking ? 0xff2a44 : 0x7f1d1d;
    for (var k = 0; k < this.brakeLights.length; k++) {
      this.brakeLights[k].color.setHex(bc);
    }
    if (this.isPolice && this.lightbarRed && this.lightbarBlue) {
      var flash = Math.sin(Date.now() * 0.012) > 0;
      this.lightbarRed.color.setHex(flash ? 0xff2a44 : 0x450a0a);
      this.lightbarBlue.color.setHex(flash ? 0x0c2e59 : 0x38bdf8);
    }
  };

  Vehicle.prototype.reset = function () {
    this.position.copy(this.spawnPos);
    this.rotation = this.spawnRotation;
    this.speed = 0;
    this.steerAngle = 0;
    this.parkedZoneId = null;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotation;
  };

  function VehicleManager(scene) {
    this.scene = scene;
    this.vehicles = [
      new Vehicle(scene, {
        id: 'sedan_1',
        type: 'car',
        name: 'Metro Sedan',
        x: -39,
        z: 30,
        rotation: Math.PI * 0.5,
        color: 0x1d4ed8,
        maxSpeed: 24,
        accel: 19,
        turnSpeed: 2.35,
        radius: 1.55
      }),
      new Vehicle(scene, {
        id: 'tuktuk_1',
        type: 'tuktuk',
        name: 'Metro Tuk-Tuk',
        x: 45,
        z: 30,
        rotation: -Math.PI * 0.5,
        color: 0xdc2626,
        maxSpeed: 18.5,
        accel: 22,
        turnSpeed: 3.15,
        radius: 1.25
      }),
      new Vehicle(scene, {
        id: 'coupe_1',
        type: 'car',
        name: 'Neon GT Coupe',
        x: 18,
        z: -24,
        rotation: Math.PI,
        color: 0x0d9488,
        maxSpeed: 28,
        accel: 23,
        turnSpeed: 2.55,
        radius: 1.55
      }),
      new Vehicle(scene, {
        id: 'police_1',
        type: 'car',
        name: 'Police Cruiser',
        x: 13,
        z: 40,
        rotation: -Math.PI * 0.5,
        isPolice: true,
        maxSpeed: 27,
        accel: 22,
        turnSpeed: 2.45,
        radius: 1.58
      })
    ];
  }

  VehicleManager.prototype.getNearestVehicle = function (pos, maxDist) {
    maxDist = maxDist || 4.2;
    var best = null;
    var bestSq = maxDist * maxDist;
    for (var i = 0; i < this.vehicles.length; i++) {
      var v = this.vehicles[i];
      var dx = pos.x - v.position.x;
      var dz = pos.z - v.position.z;
      var dSq = dx * dx + dz * dz;
      if (dSq < bestSq) { bestSq = dSq; best = v; }
    }
    return best;
  };

  VehicleManager.prototype.update = function (dt, activeVehicle, controls, world, onParked) {
    for (var i = 0; i < this.vehicles.length; i++) {
      var v = this.vehicles[i];
      v.update(dt, v === activeVehicle, controls, world);

      var inside = null;
      for (var z = 0; z < world.parkingZones.length; z++) {
        var pz = world.parkingZones[z];
        if (v.position.x >= pz.minX && v.position.x <= pz.maxX && v.position.z >= pz.minZ && v.position.z <= pz.maxZ) {
          inside = pz;
          break;
        }
      }
      if (inside) {
        if (Math.abs(v.speed) < 1.3 && v.parkedZoneId !== inside.id) {
          v.parkedZoneId = inside.id;
          if (typeof onParked === 'function') onParked(v, inside);
        }
      } else {
        v.parkedZoneId = null;
      }
    }

    // Simple vehicle-to-vehicle separation so cars bounce/push cleanly instead of clipping
    for (var a = 0; a < this.vehicles.length; a++) {
      for (var b = a + 1; b < this.vehicles.length; b++) {
        var va = this.vehicles[a];
        var vb = this.vehicles[b];
        var dx = vb.position.x - va.position.x;
        var dz = vb.position.z - va.position.z;
        var minDist = va.radius + vb.radius + 0.15;
        var distSq = dx * dx + dz * dz;
        if (distSq > 0.0001 && distSq < minDist * minDist) {
          var dist = Math.sqrt(distSq);
          var nx = dx / dist;
          var nz = dz / dist;
          var push = (minDist - dist) * 0.5;
          var ra = world.resolveCircleCollision(va.position.x - nx * push, va.position.z - nz * push, va.radius);
          var rb = world.resolveCircleCollision(vb.position.x + nx * push, vb.position.z + nz * push, vb.radius);
          va.position.x = ra.x; va.position.z = ra.z;
          vb.position.x = rb.x; vb.position.z = rb.z;
          va.mesh.position.copy(va.position);
          vb.mesh.position.copy(vb.position);
          va.speed *= 0.55;
          vb.speed *= 0.55;
        }
      }
    }
  };

  VehicleManager.prototype.resetAll = function () {
    for (var i = 0; i < this.vehicles.length; i++) this.vehicles[i].reset();
  };

  window.MetroCity.Vehicle = Vehicle;
  window.MetroCity.VehicleManager = VehicleManager;
})();
