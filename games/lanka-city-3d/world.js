/* Metro City 3D — Expanded Dusk-Neon City World, Districts, Textures & Vendor NPC */
(function () {
  window.MetroCity = window.MetroCity || {};

  var WORLD_CONFIG = {
    ROAD_COORDS: [-140, -84, -28, 28, 84, 140],
    ROAD_WIDTH: 12,
    BLOCK_CENTERS: [-112, -56, 0, 56, 112],
    BLOCK_SIZE: 44,
    SIDEWALK_HEIGHT: 0.18,
    WORLD_LIMIT: 156
  };
  window.MetroCity.WORLD_CONFIG = WORLD_CONFIG;

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  /* ---------- Procedural Architectural Textures ---------- */
  function createAsphaltTexture() {
    var c = makeCanvas(256, 256);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#242934';
    ctx.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 3600; i++) {
      var x = Math.random() * 256;
      var y = Math.random() * 256;
      var v = 28 + Math.floor(Math.random() * 26);
      ctx.fillStyle = 'rgb(' + v + ',' + (v + 3) + ',' + (v + 9) + ')';
      ctx.fillRect(x, y, 2, 2);
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 20);
    return tex;
  }

  function createSidewalkTexture() {
    var c = makeCanvas(256, 256);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#5f6775';
    ctx.fillRect(0, 0, 256, 256);
    var tile = 64;
    for (var y = 0; y < 256; y += tile) {
      for (var x = 0; x < 256; x += tile) {
        var shade = 92 + (((x / tile + y / tile) % 2) * 8) + Math.floor(Math.random() * 6);
        ctx.fillStyle = 'rgb(' + shade + ',' + (shade + 3) + ',' + (shade + 8) + ')';
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      }
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    return tex;
  }

  function createGlassFacadeTexture(baseHex, litHex, cols, rows, mullionHex) {
    var c = makeCanvas(256, 512);
    var ctx = c.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0c1322');
    grad.addColorStop(0.55, baseHex);
    grad.addColorStop(1, '#182032');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    var cw = 256 / cols;
    var ch = 512 / rows;
    for (var r = 0; r < rows; r++) {
      for (var col = 0; col < cols; col++) {
        var px = col * cw + 3;
        var py = r * ch + 4;
        var pw = cw - 6;
        var ph = ch - 8;
        var seed = (r * 17 + col * 31) % 11;
        if (seed === 0 || seed === 4 || seed === 8) {
          ctx.fillStyle = seed === 4 ? '#fef08a' : litHex;
          ctx.globalAlpha = 0.72 + (seed % 3) * 0.1;
          ctx.fillRect(px, py, pw, ph);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = 'rgba(148, 197, 255, 0.08)';
          ctx.fillRect(px, py, pw, ph);
        }
        // Subtle specular diagonal sheen
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(px, py, pw * 0.38, ph * 0.45);
      }
      ctx.fillStyle = mullionHex || '#0f172a';
      ctx.fillRect(0, r * ch, 256, 3);
    }
    var tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function createBrickOrConcreteTexture(baseHex, trimHex, winGlowHex, cols, rows, isBrick) {
    var c = makeCanvas(256, 256);
    var ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    if (isBrick) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (var by = 0; by < 256; by += 12) {
        ctx.fillRect(0, by, 256, 1.5);
        var offset = ((by / 12) % 2) * 14;
        for (var bx = offset; bx < 256; bx += 28) {
          ctx.fillRect(bx, by, 1.5, 12);
        }
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (var cy = 0; cy < 256; cy += 32) {
        ctx.fillRect(0, cy, 256, 2);
      }
    }

    // Ground storefront band
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, 212, 256, 44);
    ctx.fillStyle = 'rgba(254, 215, 170, 0.72)';
    ctx.fillRect(14, 222, 92, 28);
    ctx.fillRect(148, 222, 92, 28);

    // Windows
    var padX = 16;
    var padY = 16;
    var gapX = 12;
    var gapY = 14;
    var areaH = 186;
    var wW = (256 - padX * 2 - gapX * (cols - 1)) / cols;
    var wH = (areaH - padY - gapY * (rows - 1)) / rows;

    for (var r = 0; r < rows; r++) {
      for (var col = 0; col < cols; col++) {
        var x = padX + col * (wW + gapX);
        var y = padY + r * (wH + gapY);
        ctx.fillStyle = '#1e2433';
        ctx.fillRect(x - 3, y - 3, wW + 6, wH + 6);
        var lit = (r * 5 + col * 11) % 3 !== 0;
        ctx.fillStyle = lit ? winGlowHex : '#1b263b';
        ctx.fillRect(x, y, wW, wH);
        // Balcony rail line
        ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
        ctx.fillRect(x - 4, y + wH - 6, wW + 8, 4);
      }
    }

    var tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function createNeonSignTexture(text, glowColor, bgColor) {
    var c = makeCanvas(512, 128);
    var ctx = c.getContext('2d');
    ctx.fillStyle = bgColor || '#090d16';
    ctx.fillRect(0, 0, 512, 128);

    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 108);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);
    ctx.shadowBlur = 0;

    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 1.5;
    ctx.strokeText(text, 256, 66);

    return new THREE.CanvasTexture(c);
  }

  function createParkingTexture() {
    var c = makeCanvas(256, 256);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#252c3b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
    ctx.fillRect(14, 14, 228, 228);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 10;
    ctx.setLineDash([28, 16]);
    ctx.strokeRect(18, 18, 220, 220);
    ctx.setLineDash([]);
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(128, 128, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 88px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', 128, 134);
    return new THREE.CanvasTexture(c);
  }

  function createLightPoolTexture() {
    var c = makeCanvas(128, 128);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255, 200, 110, 0.42)');
    g.addColorStop(0.45, 'rgba(251, 146, 60, 0.18)');
    g.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function createAwningTexture(a, b) {
    var c = makeCanvas(256, 64);
    var ctx = c.getContext('2d');
    for (var i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? a : b;
      ctx.fillRect(i * 32, 0, 32, 64);
    }
    return new THREE.CanvasTexture(c);
  }

  function createClockTexture() {
    var c = makeCanvas(128, 128);
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(64, 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(64, 64); ctx.lineTo(95, 74); ctx.stroke();
    return new THREE.CanvasTexture(c);
  }

  function createSkyDomeTexture() {
    var c = makeCanvas(64, 256);
    var ctx = c.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#0f132e');   // deep dusk zenith
    grad.addColorStop(0.32, '#281f4d');  // twilight indigo
    grad.addColorStop(0.49, '#7a3058');  // sunset magenta haze
    grad.addColorStop(0.57, '#e2704a');  // warm golden-hour horizon
    grad.addColorStop(0.68, '#2b243c');  // ground horizon shadow
    grad.addColorStop(1.0, '#121524');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
    return new THREE.CanvasTexture(c);
  }

  function World(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.config = WORLD_CONFIG;
    this.colliders = [];
    this.zones = [];
    this.parkingZones = [];
    this.minimapBuildings = [];
    this.zoneVisuals = [];
    this.missionZoneVisual = null;
    this.vendorRig = null;
    this.lanterns = [];
    this.interiors = {};
    this.currentInterior = null;
    this.clubTiles = [];
    this.clubNPCs = [];
    this.policeBeacon = null;
    this.clubPos = { x: -43, z: -42 };
    this.hospitalRespawn = { x: -56, z: 12.5, yaw: 0 };
    this.policeRespawn = { x: 0, z: 43.5, yaw: Math.PI };

    // Cached architectural materials
    this.texAsphalt = createAsphaltTexture();
    this.texSidewalk = createSidewalkTexture();
    this.texLightPool = createLightPoolTexture();
    this.matGlassCyan = new THREE.MeshStandardMaterial({
      map: createGlassFacadeTexture('#132c45', '#67e8f9', 5, 10, '#0a1220'),
      roughness: 0.25,
      metalness: 0.55
    });
    this.matGlassIndigo = new THREE.MeshStandardMaterial({
      map: createGlassFacadeTexture('#1e2445', '#fda4af', 4, 10, '#0e1122'),
      roughness: 0.28,
      metalness: 0.5
    });
    this.matConcrete = new THREE.MeshStandardMaterial({
      map: createBrickOrConcreteTexture('#58606e', '#2d3340', '#fde68a', 4, 4, false),
      roughness: 0.85,
      metalness: 0.08
    });
    this.matBrickRed = new THREE.MeshStandardMaterial({
      map: createBrickOrConcreteTexture('#7c4338', '#332220', '#fdba74', 3, 3, true),
      roughness: 0.9,
      metalness: 0.05
    });
    this.matBrickOchre = new THREE.MeshStandardMaterial({
      map: createBrickOrConcreteTexture('#8a6b48', '#362c22', '#fef08a', 3, 3, true),
      roughness: 0.88,
      metalness: 0.05
    });
    this.matResidential = new THREE.MeshStandardMaterial({
      map: createBrickOrConcreteTexture('#9e9585', '#47433b', '#fde68a', 3, 2, false),
      roughness: 0.86,
      metalness: 0.04
    });

    this._buildSkyDome();
    this._buildRoadsAndBlocks();
    this._buildPerimeter();
    this._buildDowntownDistrict();
    this._buildNightMarketDistrict();
    this._buildResidentialDistrict();
    this._buildCentralPlazaAndPark();
    this._buildStreetlights();
    this._buildNewLandmarks();
    this._buildInteriors();
    this._buildInteractiveZones();
  }

  World.prototype.getDistrictAt = function (x, z) {
    if (x < 28 && z < -28) return 'DOWNTOWN';
    if (x >= 28 && z >= -28 && z < 84) return 'NIGHT MARKET';
    if (x >= -28 && z < -28) return 'CENTRAL PARK';
    if (x >= -28 && x <= 28 && z >= -28 && z <= 28) return 'CLOCK PLAZA';
    return 'RESIDENTIAL';
  };

  World.prototype.addCollider = function (minX, maxX, minZ, maxZ, height) {
    this.colliders.push({ minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ, height: height || 8 });
  };

  World.prototype.resolveCircleCollision = function (x, z, radius) {
    var hit = false, nx = 0, nz = 0;

    // Strict clamping inside active enterable interior room
    if (this.currentInterior) {
      var ib = this.currentInterior.bounds;
      var minX = ib.minX + radius, maxX = ib.maxX - radius;
      var minZ = ib.minZ + radius, maxZ = ib.maxZ - radius;
      if (x < minX) { x = minX; hit = true; nx = 1; }
      else if (x > maxX) { x = maxX; hit = true; nx = -1; }
      if (z < minZ) { z = minZ; hit = true; nz = 1; }
      else if (z > maxZ) { z = maxZ; hit = true; nz = -1; }

      var ic = this.currentInterior.colliders || [];
      for (var ci = 0; ci < ic.length; ci++) {
        var cb = ic[ci];
        var ccx = Math.max(cb.minX, Math.min(x, cb.maxX));
        var ccz = Math.max(cb.minZ, Math.min(z, cb.maxZ));
        var cdx = x - ccx, cdz = z - ccz;
        var cdSq = cdx * cdx + cdz * cdz;
        if (cdSq < radius * radius) {
          hit = true;
          if (cdSq > 0.00001) {
            var cd = Math.sqrt(cdSq);
            nx = cdx / cd; nz = cdz / cd;
            x += nx * (radius - cd); z += nz * (radius - cd);
          } else {
            z = cb.maxZ + radius; nz = 1;
          }
        }
      }
      return { x: x, z: z, hit: hit, nx: nx, nz: nz };
    }

    var limit = this.config.WORLD_LIMIT - radius;
    if (x < -limit) { x = -limit; hit = true; nx = 1; }
    else if (x > limit) { x = limit; hit = true; nx = -1; }
    if (z < -limit) { z = -limit; hit = true; nz = 1; }
    else if (z > limit) { z = limit; hit = true; nz = -1; }

    for (var i = 0; i < this.colliders.length; i++) {
      var b = this.colliders[i];
      var cx = Math.max(b.minX, Math.min(x, b.maxX));
      var cz = Math.max(b.minZ, Math.min(z, b.maxZ));
      var dx = x - cx;
      var dz = z - cz;
      var distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        if (distSq > 0.00001) {
          var dist = Math.sqrt(distSq);
          var push = radius - dist;
          nx = dx / dist;
          nz = dz / dist;
          x += nx * push;
          z += nz * push;
        } else {
          var l = Math.abs(x - b.minX), r = Math.abs(b.maxX - x);
          var t = Math.abs(z - b.minZ), bt = Math.abs(b.maxZ - z);
          var m = Math.min(l, r, t, bt);
          if (m === l) { x = b.minX - radius; nx = -1; nz = 0; }
          else if (m === r) { x = b.maxX + radius; nx = 1; nz = 0; }
          else if (m === t) { z = b.minZ - radius; nx = 0; nz = -1; }
          else { z = b.maxZ + radius; nx = 0; nz = 1; }
        }
      }
    }
    return { x: x, z: z, hit: hit, nx: nx, nz: nz };
  };

  World.prototype.isPointClear = function (x, z, radius) {
    var limit = this.config.WORLD_LIMIT - radius;
    if (x < -limit || x > limit || z < -limit || z > limit) return false;
    for (var i = 0; i < this.colliders.length; i++) {
      var b = this.colliders[i];
      var cx = Math.max(b.minX, Math.min(x, b.maxX));
      var cz = Math.max(b.minZ, Math.min(z, b.maxZ));
      var dx = x - cx;
      var dz = z - cz;
      if (dx * dx + dz * dz < radius * radius) return false;
    }
    return true;
  };

  World.prototype._buildSkyDome = function () {
    var sky = new THREE.Mesh(
      new THREE.SphereGeometry(360, 24, 16),
      new THREE.MeshBasicMaterial({ map: createSkyDomeTexture(), side: THREE.BackSide, fog: false })
    );
    this.group.add(sky);

    // Low warm golden-hour sun orb on the NW horizon behind Downtown skyscrapers
    var sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(18, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xffc078, fog: false })
    );
    sunOrb.position.set(-190, 42, -230);
    this.group.add(sunOrb);
  };

  World.prototype._buildRoadsAndBlocks = function () {
    var coords = this.config.ROAD_COORDS;
    var rw = this.config.ROAD_WIDTH;
    var totalLen = 312;

    var outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(760, 760),
      new THREE.MeshStandardMaterial({ color: 0x263529, roughness: 0.96 })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.05;
    outerGround.receiveShadow = true;
    this.group.add(outerGround);

    var roadMatNS = new THREE.MeshStandardMaterial({ map: this.texAsphalt, roughness: 0.88, metalness: 0.08 });
    var texEW = this.texAsphalt.clone();
    texEW.needsUpdate = true;
    texEW.rotation = Math.PI / 2;
    texEW.center.set(0.5, 0.5);
    var roadMatEW = new THREE.MeshStandardMaterial({ map: texEW, roughness: 0.88, metalness: 0.08 });

    for (var i = 0; i < coords.length; i++) {
      var rns = new THREE.Mesh(new THREE.PlaneGeometry(rw, totalLen), roadMatNS);
      rns.rotation.x = -Math.PI / 2;
      rns.position.set(coords[i], 0.0, 0);
      rns.receiveShadow = true;
      this.group.add(rns);

      var rew = new THREE.Mesh(new THREE.PlaneGeometry(totalLen, rw), roadMatEW);
      rew.rotation.x = -Math.PI / 2;
      rew.position.set(0, 0.006, coords[i]);
      rew.receiveShadow = true;
      this.group.add(rew);
    }

    // Yellow dashed center lane markings
    var dashMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    var centers = this.config.BLOCK_CENTERS;
    for (var a = 0; a < coords.length; a++) {
      var rc = coords[a];
      for (var b = 0; b < centers.length; b++) {
        var sc = centers[b];
        for (var d = -15; d <= 15; d += 7.5) {
          var dNS = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 3.6), dashMat);
          dNS.rotation.x = -Math.PI / 2;
          dNS.position.set(rc, 0.02, sc + d);
          this.group.add(dNS);

          var dEW = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.28), dashMat);
          dEW.rotation.x = -Math.PI / 2;
          dEW.position.set(sc + d, 0.02, rc);
          this.group.add(dEW);
        }
      }
    }

    // Crosswalks on central intersections
    var stripeMat = new THREE.MeshBasicMaterial({ color: 0xdbe2ea });
    for (var xi = 1; xi < coords.length - 1; xi++) {
      for (var zi = 1; zi < coords.length - 1; zi++) {
        var ix = coords[xi];
        var iz = coords[zi];
        var off = rw * 0.5 + 1.2;
        for (var s = -4.2; s <= 4.2; s += 2.1) {
          var stN = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 2.2), stripeMat);
          stN.rotation.x = -Math.PI / 2;
          stN.position.set(ix + s, 0.022, iz - off);
          this.group.add(stN);
          var stS = stN.clone();
          stS.position.z = iz + off;
          this.group.add(stS);
          var stW = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.7), stripeMat);
          stW.rotation.x = -Math.PI / 2;
          stW.position.set(ix - off, 0.022, iz + s);
          this.group.add(stW);
          var stE = stW.clone();
          stE.position.x = ix + off;
          this.group.add(stE);
        }
      }
    }

    // Raised tiled sidewalks for all 25 city blocks
    var swMat = new THREE.MeshStandardMaterial({ map: this.texSidewalk, roughness: 0.9 });
    var parkMat = new THREE.MeshStandardMaterial({ color: 0x365b3c, roughness: 0.95 });
    var plazaMat = new THREE.MeshStandardMaterial({ color: 0x8e8372, roughness: 0.85 });
    var marketMat = new THREE.MeshStandardMaterial({ color: 0x564c45, roughness: 0.88 });
    var swH = this.config.SIDEWALK_HEIGHT;
    var bs = this.config.BLOCK_SIZE;

    for (var bx = 0; bx < centers.length; bx++) {
      for (var bz = 0; bz < centers.length; bz++) {
        var cx = centers[bx];
        var cz = centers[bz];
        var mat = swMat;
        if (cx === 0 && cz === 0) mat = plazaMat;
        else if (cx >= 56 && cz <= -56) mat = parkMat;
        else if (cx >= 56 && cz >= 0 && cz <= 56) mat = marketMat;

        var blk = new THREE.Mesh(new THREE.BoxGeometry(bs, swH, bs), mat);
        blk.position.set(cx, swH * 0.5 - 0.02, cz);
        blk.receiveShadow = true;
        this.group.add(blk);
      }
    }
  };

  World.prototype._buildPerimeter = function () {
    var lim = this.config.WORLD_LIMIT + 1.5;
    var wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.82 });
    var capMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
    var sides = [
      { x: 0, z: -lim, w: lim * 2 + 2, d: 1.8 },
      { x: 0, z: lim, w: lim * 2 + 2, d: 1.8 },
      { x: -lim, z: 0, w: 1.8, d: lim * 2 + 2 },
      { x: lim, z: 0, w: 1.8, d: lim * 2 + 2 }
    ];
    for (var i = 0; i < sides.length; i++) {
      var s = sides[i];
      var w = new THREE.Mesh(new THREE.BoxGeometry(s.w, 1.5, s.d), wallMat);
      w.position.set(s.x, 0.75, s.z);
      w.receiveShadow = true;
      this.group.add(w);
      var cap = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.22, s.d + 0.1), capMat);
      cap.position.set(s.x, 1.56, s.z);
      this.group.add(cap);
    }
  };

  World.prototype._addBuilding = function (opts) {
    var x = opts.x, z = opts.z, w = opts.w, d = opts.d, h = opts.h;
    var baseY = this.config.SIDEWALK_HEIGHT - 0.02;
    var sideMat = opts.material || this.matConcrete;
    var roofMat = new THREE.MeshStandardMaterial({ color: opts.roofColor || 0x262c38, roughness: 0.9 });

    var body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
      sideMat, sideMat, roofMat, roofMat, sideMat, sideMat
    ]);
    body.position.set(x, baseY + h * 0.5, z);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    // Rooftop parapet trim
    var rim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.45, 0.6, d + 0.45),
      new THREE.MeshStandardMaterial({ color: opts.trimColor || 0x1e2532, roughness: 0.7 })
    );
    rim.position.set(x, baseY + h + 0.26, z);
    this.group.add(rim);

    // Rooftop AC units / penthouse detail for realistic skyline
    if (opts.rooftopDetail !== false && h >= 10) {
      var ac = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(4.2, w * 0.3), 1.6, Math.min(3.5, d * 0.28)),
        new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.75 })
      );
      ac.position.set(x + w * 0.15, baseY + h + 1.1, z - d * 0.12);
      this.group.add(ac);
    }

    if (opts.spire) {
      var mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.3, 9, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
      );
      mast.position.set(x, baseY + h + 4.8, z);
      this.group.add(mast);
      var beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff2a44 })
      );
      beacon.position.set(x, baseY + h + 9.4, z);
      this.group.add(beacon);
    }

    this.addCollider(x - w * 0.5, x + w * 0.5, z - d * 0.5, z + d * 0.5, h);
    this.minimapBuildings.push({
      x: x, z: z, w: w, d: d,
      color: opts.mapColor || '#3b4860'
    });
  };

  World.prototype._addNeonSign = function (text, x, y, z, rotY, w, h, glowColor, bgColor) {
    var mat = new THREE.MeshBasicMaterial({ map: createNeonSignTexture(text, glowColor, bgColor) });
    var sideMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
    var board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.35), [
      sideMat, sideMat, sideMat, sideMat, mat, mat
    ]);
    board.position.set(x, y, z);
    board.rotation.y = rotY || 0;
    this.group.add(board);
    return board;
  };

  World.prototype._createPalmTree = function (x, z, scale, withCollider) {
    scale = scale || 1;
    var g = new THREE.Group();
    g.position.set(x, this.config.SIDEWALK_HEIGHT - 0.02, z);

    var trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4728, roughness: 0.92 });
    var h = 0;
    var curveX = 0;
    for (var i = 0; i < 6; i++) {
      var seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24 - i * 0.025, 0.3 - i * 0.025, 1.15, 8),
        trunkMat
      );
      curveX = Math.sin(i * 0.34) * 0.75;
      seg.position.set(curveX, h + 0.55, 0);
      seg.rotation.z = -0.11 * i;
      seg.castShadow = true;
      g.add(seg);
      h += 1.02;
    }

    var frondMat = new THREE.MeshStandardMaterial({ color: 0x22663a, roughness: 0.78, side: THREE.DoubleSide });
    for (var f = 0; f < 7; f++) {
      var ang = (f / 7) * Math.PI * 2;
      var frondPivot = new THREE.Group();
      frondPivot.position.set(curveX, h + 0.15, 0);
      frondPivot.rotation.y = ang;
      var seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 1.9), frondMat);
      seg1.position.set(0, 0.25, 0.95);
      seg1.rotation.x = -0.22;
      var seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 1.85), frondMat);
      seg2.position.set(0, 0.02, 2.65);
      seg2.rotation.x = 0.42;
      frondPivot.add(seg1, seg2);
      g.add(frondPivot);
    }

    g.scale.setScalar(scale);
    this.group.add(g);
    if (withCollider) {
      this.addCollider(x - 0.45 * scale, x + 0.45 * scale, z - 0.45 * scale, z + 0.45 * scale, 5 * scale);
    }
  };

  World.prototype._addParkingBay = function (id, label, minX, maxX, minZ, maxZ) {
    var w = maxX - minX, d = maxZ - minZ;
    var cx = (minX + maxX) * 0.5, cz = (minZ + maxZ) * 0.5;
    var y = this.config.SIDEWALK_HEIGHT + 0.02;

    var decal = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map: createParkingTexture(), roughness: 0.85 })
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(cx, y, cz);
    decal.receiveShadow = true;
    this.group.add(decal);

    var bGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.95, 10);
    var bMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 });
    var gMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    var pts = [[minX + 0.25, maxZ - 0.25], [maxX - 0.25, maxZ - 0.25]];
    for (var i = 0; i < pts.length; i++) {
      var b = new THREE.Mesh(bGeo, bMat);
      b.position.set(pts[i][0], y + 0.48, pts[i][1]);
      this.group.add(b);
      var gl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), gMat);
      gl.position.set(pts[i][0], y + 1.0, pts[i][1]);
      this.group.add(gl);
    }
    this._addNeonSign('PARKING', cx, 2.5, maxZ + 0.35, 0, 4.0, 1.0, '#22d3ee', '#0a1628');
    this.parkingZones.push({ id: id, label: label, minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ });
  };

  World.prototype._buildDowntownDistrict = function () {
    // Tall dark reflective glass skyscrapers with neon signs (NW district)
    this._addBuilding({ x: -118, z: -118, w: 18, d: 18, h: 42, material: this.matGlassCyan, spire: true, mapColor: '#1e3a5f' });
    this._addBuilding({ x: -102, z: -102, w: 14, d: 14, h: 28, material: this.matGlassIndigo, mapColor: '#312e81' });

    this._addBuilding({ x: -64, z: -118, w: 16, d: 16, h: 36, material: this.matGlassIndigo, spire: true, mapColor: '#312e81' });
    this._addBuilding({ x: -46, z: -106, w: 15, d: 18, h: 24, material: this.matConcrete, mapColor: '#334155' });
    this._addNeonSign('NEO HOTEL', -46, 13, -96.8, 0, 11, 2.4, '#f43f5e', '#1a0914');

    this._addBuilding({ x: 0, z: -114, w: 24, d: 16, h: 38, material: this.matGlassCyan, spire: true, mapColor: '#0c4a6e' });
    this._addNeonSign('METRO PLAZA', 0, 11, -105.8, 0, 14, 2.8, '#22d3ee', '#081826');

    this._addBuilding({ x: -114, z: -58, w: 18, d: 18, h: 30, material: this.matGlassCyan, mapColor: '#1e3a5f' });
    this._addBuilding({ x: -114, z: -40, w: 14, d: 10, h: 14, material: this.matBrickRed, mapColor: '#5c2c24' });
    this._addNeonSign('NIGHT BAR', -106.8, 8, -40, Math.PI * 0.5, 8.5, 2.0, '#ec4899', '#1a0a16');

    this._addBuilding({ x: -62, z: -58, w: 16, d: 22, h: 34, material: this.matGlassIndigo, spire: true, mapColor: '#312e81' });
    this._addBuilding({ x: -43, z: -50, w: 14, d: 16, h: 18, material: this.matConcrete, mapColor: '#7e22ce' });
    this._addNeonSign('DRAGON CLUB', -43, 9.5, -41.8, 0, 10.5, 2.3, '#ec4899', '#1a061c');

    this._addBuilding({ x: 0, z: -58, w: 22, d: 16, h: 26, material: this.matGlassCyan, mapColor: '#0e7490' });
    this._addNeonSign('MINI-MART & STYLE', 0, 7.2, -49.8, 0, 12.2, 2.2, '#22d3ee', '#081826');
  };

  World.prototype._buildNightMarketDistrict = function () {
    var baseY = this.config.SIDEWALK_HEIGHT - 0.02;

    // Shophouses framing Night Market Alley (56, 0) — open courtyard in the center for Mission 1!
    this._addBuilding({ x: 56, z: -14, w: 26, d: 10, h: 10.5, material: this.matBrickRed, mapColor: '#7c3f34' });
    this._addNeonSign('KOWLOON ALLEY', 56, 6.8, -8.8, 0, 11.5, 2.1, '#f43f5e', '#1a070e');
    this._addBuilding({ x: 42, z: 14, w: 12, d: 10, h: 9.5, material: this.matBrickOchre, mapColor: '#8a6b48' });
    this._addBuilding({ x: 70, z: 14, w: 12, d: 10, h: 11.0, material: this.matBrickRed, mapColor: '#7c3f34' });

    // Overhead glowing red & amber lantern strings across the Night Market courtyard
    var lColors = [0xff3b3b, 0xf59e0b, 0xfef08a];
    var zRows = [-5.5, 0, 5.5];
    for (var r = 0; r < zRows.length; r++) {
      var wire = new THREE.Mesh(
        new THREE.BoxGeometry(28, 0.06, 0.06),
        new THREE.MeshBasicMaterial({ color: 0x111827 })
      );
      wire.position.set(56, 5.6, zRows[r]);
      this.group.add(wire);
      for (var lx = 44; lx <= 68; lx += 4) {
        var lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.38, 10, 8),
          new THREE.MeshBasicMaterial({ color: lColors[(lx + r) % lColors.length] })
        );
        lantern.scale.set(1, 1.25, 1);
        lantern.position.set(lx, 5.15, zRows[r]);
        this.group.add(lantern);
        this.lanterns.push(lantern);
      }
    }

    // Outer Market district blocks
    this._addBuilding({ x: 112, z: 0, w: 22, d: 22, h: 13.5, material: this.matBrickOchre, mapColor: '#8a6b48' });
    this._addNeonSign('SPICE BAZAAR', 100.8, 7.2, 0, -Math.PI * 0.5, 11, 2.2, '#f59e0b', '#1c1206');
    this._addBuilding({ x: 112, z: 56, w: 24, d: 20, h: 15, material: this.matBrickRed, mapColor: '#7c3f34' });

    // Hero Landmark: COLOMBO STREET KITCHEN (at 56, 46 facing North toward Z = 28)
    this._addBuilding({
      x: 56, z: 56, w: 22, d: 12, h: 8.2,
      material: this.matBrickRed,
      mapColor: '#f59e0b',
      rooftopDetail: false
    });

    // Striped canopy awning
    var awning = new THREE.Mesh(
      new THREE.BoxGeometry(14.5, 0.28, 4.2),
      new THREE.MeshStandardMaterial({ map: createAwningTexture('#b91c1c', '#fef3c7'), roughness: 0.8 })
    );
    awning.position.set(56, baseY + 3.45, 48.2);
    awning.rotation.x = 0.24;
    awning.castShadow = true;
    this.group.add(awning);

    // Warm food stall counter + steaming wok
    var counter = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 1.12, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.78 })
    );
    counter.position.set(56, baseY + 0.56, 48.8);
    counter.castShadow = true;
    this.group.add(counter);

    var topCounter = new THREE.Mesh(
      new THREE.BoxGeometry(9.8, 0.12, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35 })
    );
    topCounter.position.set(56, baseY + 1.16, 48.8);
    this.group.add(topCounter);

    var wok = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.26, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 })
    );
    wok.position.set(54.2, baseY + 1.32, 48.8);
    this.group.add(wok);

    // Hanging lanterns in front of Colombo Street Kitchen
    for (var kl = 51.5; kl <= 60.5; kl += 2.25) {
      var lnt = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 10, 8),
        new THREE.MeshBasicMaterial({ color: (Math.round(kl) % 2 === 0) ? 0xff453a : 0xfbbf24 })
      );
      lnt.scale.set(1, 1.25, 1);
      lnt.position.set(kl, baseY + 2.95, 46.6);
      this.group.add(lnt);
      this.lanterns.push(lnt);
    }

    // Glowing stall interior glow + neon sign
    var stallGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 2.5),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.35 })
    );
    stallGlow.rotation.y = Math.PI;
    stallGlow.position.set(56, baseY + 2.25, 49.9);
    this.group.add(stallGlow);

    this._addNeonSign('COLOMBO STREET KITCHEN', 56, baseY + 5.1, 49.7, 0, 12.2, 2.1, '#f59e0b', '#1c0a0a');

    // Visible smooth 3D Vendor NPC standing behind the counter
    if (typeof window.MetroCity.buildHumanoidRig === 'function') {
      this.vendorRig = window.MetroCity.buildHumanoidRig({
        skinColor: 0xc68652,
        jacketColor: 0x7c2d12,
        innerColor: 0xf8fafc,
        pantsColor: 0x1e293b,
        shoeColor: 0x451a03,
        hairColor: 0x171412,
        accentColor: 0xfbbf24,
        shortSleeves: true,
        apron: true,
        bandana: true
      });
      this.vendorRig.root.position.set(56, baseY, 49.8);
      this.vendorRig.root.rotation.y = Math.PI; // Facing customers toward -Z road
      this.group.add(this.vendorRig.root);
    }

    // Warm light pool decal in front of the food stall
    var pool = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 12),
      new THREE.MeshBasicMaterial({ map: this.texLightPool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(56, baseY + 0.03, 44.5);
    this.group.add(pool);

    // Market Parking Zone next to Colombo Street Kitchen
    this._addParkingBay('parking_market', 'Market Parking Zone', 65, 76, 36, 45);
  };

  World.prototype._buildResidentialDistrict = function () {
    var baseY = this.config.SIDEWALK_HEIGHT - 0.02;

    // HERO: HOME Safe House on Residential block (-56, 56)
    this._addBuilding({
      x: -50, z: 58, w: 18, d: 12, h: 9.2,
      material: this.matResidential,
      mapColor: '#10b981',
      rooftopDetail: false
    });
    var roof = new THREE.Mesh(
      new THREE.ConeGeometry(13.2, 4.0, 4),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 })
    );
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.06, 1, 0.72);
    roof.position.set(-50, baseY + 11.4, 58);
    roof.castShadow = true;
    this.group.add(roof);

    var porch = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 0.35, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.65 })
    );
    porch.position.set(-50, baseY + 3.4, 50.8);
    this.group.add(porch);

    this._addNeonSign('HOME SAFE HOUSE', -50, baseY + 4.85, 51.8, 0, 8.8, 1.85, '#10b981', '#051f16');

    this._addParkingBay('parking_home', 'Home Parking Zone', -72, -61, 36, 45);
    this._createPalmTree(-68, 60, 1.0, true);
    this._createPalmTree(-38, 62, 0.92, true);

    // Surrounding Residential neighborhood homes & apartments
    this._addBuilding({ x: -112, z: 56, w: 20, d: 18, h: 12, material: this.matResidential, mapColor: '#5c5850' });
    this._addBuilding({ x: -112, z: 112, w: 22, d: 18, h: 10, material: this.matResidential, mapColor: '#5c5850' });
    this._addBuilding({ x: -56, z: 112, w: 20, d: 16, h: 11, material: this.matConcrete, mapColor: '#475569' });
    // Metro Police Station sits on (0, 60) — added in _buildNewLandmarks()
    this._addBuilding({ x: 0, z: 112, w: 20, d: 18, h: 12, material: this.matBrickOchre, mapColor: '#6d573e' });
    // Ironclad Armory sits on (-112, 0) — added in _buildNewLandmarks()
    this._addBuilding({ x: 56, z: 112, w: 20, d: 16, h: 10.5, material: this.matResidential, mapColor: '#5c5850' });
    this._addBuilding({ x: 112, z: 112, w: 18, d: 18, h: 12, material: this.matBrickRed, mapColor: '#6b382f' });
  };

  World.prototype._buildCentralPlazaAndPark = function () {
    var baseY = this.config.SIDEWALK_HEIGHT - 0.02;

    // Central Clock-Tower Plaza (0, 0)
    var plazaRing = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 12.0, 0.1, 32),
      new THREE.MeshStandardMaterial({ color: 0x6f685f, roughness: 0.85 })
    );
    plazaRing.position.set(0, baseY + 0.05, 0);
    plazaRing.receiveShadow = true;
    this.group.add(plazaRing);

    var towerBase = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 3.2, 5.6),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 })
    );
    towerBase.position.set(0, baseY + 1.6, 0);
    towerBase.castShadow = true;
    this.group.add(towerBase);

    var towerShaft = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 15.0, 3.8),
      new THREE.MeshStandardMaterial({ color: 0xa69c8b, roughness: 0.72 })
    );
    towerShaft.position.set(0, baseY + 10.6, 0);
    towerShaft.castShadow = true;
    this.group.add(towerShaft);

    var clockMat = new THREE.MeshBasicMaterial({ map: createClockTexture() });
    var faces = [
      [0, 14.8, 1.94, 0], [0, 14.8, -1.94, Math.PI],
      [1.94, 14.8, 0, Math.PI * 0.5], [-1.94, 14.8, 0, -Math.PI * 0.5]
    ];
    for (var i = 0; i < faces.length; i++) {
      var f = new THREE.Mesh(new THREE.CircleGeometry(1.25, 20), clockMat);
      f.position.set(faces[i][0], baseY + faces[i][1], faces[i][2]);
      f.rotation.y = faces[i][3];
      this.group.add(f);
    }

    var spire = new THREE.Mesh(
      new THREE.ConeGeometry(2.9, 5.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x0e7490, metalness: 0.45, roughness: 0.35 })
    );
    spire.position.set(0, baseY + 20.6, 0);
    this.group.add(spire);
    this.addCollider(-3.0, 3.0, -3.0, 3.0, 22);
    this.minimapBuildings.push({ x: 0, z: 0, w: 6, d: 6, color: '#94a3b8' });

    // Plaza corner palms
    this._createPalmTree(-15, -15, 1.05, true);
    this._createPalmTree(15, -15, 1.05, true);
    this._createPalmTree(-15, 15, 1.0, true);
    this._createPalmTree(15, 15, 1.0, true);

    // Waterfront Dusk Park (NE blocks: 56,-56 | 112,-56 | 56,-112 | 112,-112)
    var pond = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 11.5, 0.1, 28),
      new THREE.MeshStandardMaterial({ color: 0x0e4f6e, roughness: 0.15, metalness: 0.65 })
    );
    pond.position.set(56, baseY + 0.04, -56);
    this.group.add(pond);
    this.addCollider(47, 65, -65, -47, 1);

    var palmCoords = [
      [42, -70], [70, -70], [42, -42], [70, -42],
      [98, -70], [126, -70], [98, -42], [126, -42],
      [46, -112], [68, -112], [104, -108], [120, -120]
    ];
    for (var p = 0; p < palmCoords.length; p++) {
      this._createPalmTree(palmCoords[p][0], palmCoords[p][1], 0.95 + (p % 3) * 0.15, true);
    }
  };

  World.prototype._buildStreetlights = function () {
    var poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.4 });
    var bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    var poolMat = new THREE.MeshBasicMaterial({
      map: this.texLightPool,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    var coords = [-84, -28, 28, 84];
    for (var i = 0; i < coords.length; i++) {
      for (var j = 0; j < coords.length; j++) {
        var lx = coords[i] + 7.2;
        var lz = coords[j] + 7.2;
        var g = new THREE.Group();
        g.position.set(lx, this.config.SIDEWALK_HEIGHT - 0.02, lz);

        var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 6.2, 8), poleMat);
        pole.position.y = 3.1;
        g.add(pole);

        var arm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.14), poleMat);
        arm.position.set(-0.9, 6.1, 0);
        g.add(arm);

        var bulb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.34), bulbMat);
        bulb.position.set(-1.65, 5.95, 0);
        g.add(bulb);
        this.group.add(g);

        // Warm dusk light pool on road asphalt (zero dynamic light cost!)
        var pool = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), poolMat);
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(lx - 1.65, 0.035, lz);
        this.group.add(pool);
      }
    }
  };

  World.prototype._createZoneMarker = function (x, z, radius, colorHex, iconType) {
    var g = new THREE.Group();
    g.position.set(x, this.config.SIDEWALK_HEIGHT + 0.05, z);

    var ring = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.38, radius, 36),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    g.add(ring);

    var disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius - 0.38, 36),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.22 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.025;
    g.add(disc);

    var beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.48, radius * 0.85, 5.2, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.09, depthWrite: false })
    );
    beacon.position.y = 2.6;
    g.add(beacon);

    var icon;
    if (iconType === 'mission') {
      icon = new THREE.Group();
      var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 1.2, 10), new THREE.MeshBasicMaterial({ color: colorHex }));
      bar.position.y = 0.55;
      var dot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      dot.position.y = -0.4;
      icon.add(bar, dot);
    } else {
      icon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
    }
    icon.position.y = 4.6;
    g.add(icon);

    this.group.add(g);
    var visual = { group: g, ring: ring, icon: icon, beacon: beacon };
    this.zoneVisuals.push(visual);
    return visual;
  };

  World.prototype._buildNewLandmarks = function () {
    var baseY = this.config.SIDEWALK_HEIGHT - 0.02;

    // 1. METRO GENERAL HOSPITAL on block (-56, 0) — right north of Home!
    this._addBuilding({
      x: -56, z: -4, w: 22, d: 16, h: 14.5,
      material: new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.55 }),
      roofColor: 0x94a3b8,
      mapColor: '#f43f5e'
    });
    // Glowing 3D Red Cross emblem on South face
    var crossMat = new THREE.MeshBasicMaterial({ color: 0xff2a44 });
    var crossV = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 0.35), crossMat);
    crossV.position.set(-56, baseY + 9.2, 4.18);
    var crossH = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 0.35), crossMat);
    crossH.position.set(-56, baseY + 9.2, 4.18);
    this.group.add(crossV, crossH);
    this._addNeonSign('METRO HOSPITAL', -56, baseY + 4.8, 4.2, 0, 10.6, 1.9, '#f43f5e', '#1e0a10');

    // 2. DRAGON NIGHT CLUB doorway velvet awning detail (Downtown)
    var clubArch = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.4, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.5 })
    );
    clubArch.position.set(-43, baseY + 3.4, -40.8);
    this.group.add(clubArch);

    // 3. METRO POLICE STATION on block (0, 60) facing North toward Z = 28
    this._addBuilding({
      x: 0, z: 60, w: 24, d: 16, h: 13.5,
      material: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68 }),
      roofColor: 0x1e293b,
      mapColor: '#38bdf8'
    });
    this._addNeonSign('METRO PD', 0, baseY + 5.2, 51.8, 0, 9.6, 2.1, '#38bdf8', '#08182e');
    this.policeBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    this.policeBeacon.position.set(0, baseY + 15.2, 56);
    this.group.add(this.policeBeacon);

    // 4. IRONCLAD GUN SHOP / ARMORY on block (-112, 0) facing East toward X = -84
    this._addBuilding({
      x: -112, z: 0, w: 18, d: 22, h: 11.5,
      material: new THREE.MeshStandardMaterial({ color: 0x2f3136, roughness: 0.78 }),
      roofColor: 0x18181b,
      mapColor: '#fb923c'
    });
    this._addNeonSign('ARMORY • GUNS', -102.8, baseY + 4.8, 0, Math.PI * 0.5, 11.2, 2.1, '#fb923c', '#1a1106');

    // 5. STYLE & GO MINI-MART awning detail on (0, -58)
    var martAwning = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.3, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.55 })
    );
    martAwning.position.set(0, baseY + 3.2, -48.6);
    this.group.add(martAwning);
  };

  World.prototype._buildRoomShell = function (ox, oz, w, d, h, floorMat, wallMat, ceilingColor) {
    var g = new THREE.Group();
    g.position.set(ox, 0, oz);

    var floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.02;
    floor.receiveShadow = true;
    g.add(floor);

    var backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), wallMat);
    backWall.position.set(0, h * 0.5, -d * 0.5);
    g.add(backWall);

    var frontWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), wallMat);
    frontWall.position.set(0, h * 0.5, d * 0.5);
    g.add(frontWall);

    var leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, d), wallMat);
    leftWall.position.set(-w * 0.5, h * 0.5, 0);
    g.add(leftWall);

    var rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, d), wallMat);
    rightWall.position.set(w * 0.5, h * 0.5, 0);
    g.add(rightWall);

    var ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ color: ceilingColor || 0x1e293b, side: THREE.DoubleSide })
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = h;
    g.add(ceil);

    // Exit door on front wall (+Z)
    var door = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 3.2, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
    );
    door.position.set(0, 1.6, d * 0.5 - 0.2);
    g.add(door);

    var exitSign = this._addNeonSign('EXIT', ox, 3.8, oz + d * 0.5 - 0.42, Math.PI, 2.8, 0.85, '#4ade80', '#062010');
    exitSign.visible = true;

    this.group.add(g);
    return g;
  };

  World.prototype._addInteriorRing = function (x, z, radius, colorHex) {
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.24, radius, 28),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.06, z);
    this.group.add(ring);
  };

  World.prototype._buildInteriors = function () {
    var makeRig = window.MetroCity.buildHumanoidRig;

    // 1. HOSPITAL INTERIOR (X=420)
    var hx = 420, hz = 0;
    var hg = this._buildRoomShell(
      hx, hz, 20, 18, 6.2,
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 }),
      0xf1f5f9
    );
    var hDesk = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.1, 1.6), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 }));
    hDesk.position.set(0, 0.55, -3.5);
    hg.add(hDesk);
    this._addNeonSign('METRO HOSPITAL', hx, 4.1, hz - 8.6, 0, 8.2, 1.35, '#f43f5e', '#ffffff');
    // Glowing 3D Red Cross emblem inside Hospital back wall
    var icMat = new THREE.MeshBasicMaterial({ color: 0xff2a44 });
    var icV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.45, 0.2), icMat);
    icV.position.set(0, 5.25, -8.55);
    var icH = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.45, 0.2), icMat);
    icH.position.set(0, 5.25, -8.55);
    hg.add(icV, icH);
    // Beds
    for (var b = -1; b <= 1; b += 2) {
      var bed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.75, 4.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
      bed.position.set(b * 6.8, 0.4, -3.5);
      hg.add(bed);
    }
    if (makeRig) {
      var nurse = makeRig({ skinColor: 0xd49a6a, jacketColor: 0xf8fafc, innerColor: 0x38bdf8, pantsColor: 0xe2e8f0, shoeColor: 0xffffff, accentColor: 0xf43f5e });
      nurse.root.position.set(0, 0, -5.2);
      hg.add(nurse.root);
    }
    this._addInteriorRing(hx, hz + 6.4, 1.7, 0x4ade80);
    this._addInteriorRing(hx, hz - 1.5, 1.9, 0xf43f5e);
    this.interiors.hospital = {
      id: 'hospital', name: 'METRO HOSPITAL',
      bounds: { minX: hx - 9.2, maxX: hx + 9.2, minZ: hz - 8.2, maxZ: hz + 8.2 },
      colliders: [{ minX: hx - 3.6, maxX: hx + 3.6, minZ: hz - 4.4, maxZ: hz - 2.6 }],
      spawnPos: new THREE.Vector3(hx, 0, hz + 3.2),
      exitPos: { x: hx, z: hz + 6.4, radius: 2.0 },
      servicePos: { x: hx, z: hz - 1.5, radius: 2.3, id: 'hospital_heal', label: 'Hospital Treatment ($15 / Free)' },
      returnPos: new THREE.Vector3(-56, 0, 12.2), returnYaw: 0
    };

    // 2. DRAGON NIGHT CLUB INTERIOR (X=480)
    var cx = 480, cz = 0;
    var cg = this._buildRoomShell(
      cx, cz, 24, 22, 7.0,
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 }),
      new THREE.MeshStandardMaterial({ color: 0x1f1433, roughness: 0.7 }),
      0x090612
    );
    // Animated checkered LED dance floor
    var tColors = [0xec4899, 0x22d3ee, 0xf59e0b, 0xa855f7];
    for (var dx = -2; dx <= 2; dx++) {
      for (var dz = -1; dz <= 2; dz++) {
        var mat = new THREE.MeshBasicMaterial({ color: tColors[(Math.abs(dx) + Math.abs(dz)) % tColors.length] });
        var tile = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), mat);
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(dx * 2.25, 0.05, dz * 2.25);
        cg.add(tile);
        this.clubTiles.push({ mat: mat, phase: dx * 0.7 + dz * 1.1 });
      }
    }
    // DJ booth + neon sign + speakers
    var djBooth = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.3, 1.8), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 }));
    djBooth.position.set(0, 0.65, -7.8);
    cg.add(djBooth);
    this._addNeonSign('DRAGON CLUB', cx, 4.9, cz - 10.6, 0, 10.2, 1.6, '#ec4899', '#120418');
    // Bar counter (right side)
    var barCounter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 7.8), new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.4 }));
    barCounter.position.set(8.2, 0.58, 0.2);
    cg.add(barCounter);
    if (makeRig) {
      var dj = makeRig({ skinColor: 0xc68652, jacketColor: 0xec4899, innerColor: 0x0f172a, accentColor: 0x22d3ee, sunglasses: true });
      dj.root.position.set(0, 0, -9.2);
      cg.add(dj.root);
      this.clubNPCs.push({ rig: dj, phase: 0 });

      var dPos = [[-3, 0], [3, -1], [-1.8, 3.2], [2.4, 2.6]];
      for (var di = 0; di < dPos.length; di++) {
        var dn = makeRig({
          skinColor: di % 2 === 0 ? 0xd49a6a : 0x9f6b47,
          jacketColor: [0x22d3ee, 0xf59e0b, 0xa855f7, 0xf43f5e][di],
          accentColor: 0xffffff
        });
        dn.root.position.set(dPos[di][0], 0, dPos[di][1]);
        cg.add(dn.root);
        this.clubNPCs.push({ rig: dn, phase: di * 1.4 });
      }
      var barman = makeRig({ skinColor: 0xc68652, jacketColor: 0x0f172a, innerColor: 0xf8fafc, apron: true, accentColor: 0xec4899 });
      barman.root.position.set(9.8, 0, 0.2);
      barman.root.rotation.y = -Math.PI * 0.5;
      cg.add(barman.root);
    }
    this._addInteriorRing(cx, cz + 8.4, 1.8, 0x4ade80);
    this._addInteriorRing(cx + 6.0, cz + 0.2, 2.0, 0xc084fc);
    this.interiors.club = {
      id: 'club', name: 'DRAGON CLUB',
      bounds: { minX: cx - 11.2, maxX: cx + 11.2, minZ: cz - 10.2, maxZ: cz + 10.2 },
      colliders: [
        { minX: cx - 3.3, maxX: cx + 3.3, minZ: cz - 8.8, maxZ: cz - 6.8 },
        { minX: cx + 7.1, maxX: cx + 9.3, minZ: cz - 3.8, maxZ: cz + 4.2 }
      ],
      spawnPos: new THREE.Vector3(cx, 0, cz + 6.8),
      exitPos: { x: cx, z: cz + 8.4, radius: 2.1 },
      servicePos: { x: cx + 6.0, z: cz + 0.2, radius: 2.4, id: 'club_bar', label: 'Buy Energy Drink ($15)' },
      returnPos: new THREE.Vector3(-43, 0, -34.5), returnYaw: 0
    };

    // 3. POLICE STATION INTERIOR (X=540)
    var px = 540, pz = 0;
    var pg = this._buildRoomShell(
      px, pz, 20, 18, 6.2,
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 }),
      0x1e293b
    );
    var pDesk = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.15, 1.6), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 }));
    pDesk.position.set(0, 0.58, -3.6);
    pg.add(pDesk);
    this._addNeonSign('METRO PD', px, 4.3, pz - 8.6, 0, 7.6, 1.4, '#38bdf8', '#08182e');
    // Jail cell bars along right wall
    for (var jb = -6; jb <= 2; jb += 1.0) {
      var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 6), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 }));
      bar.position.set(6.5, 2.1, jb);
      pg.add(bar);
    }
    if (makeRig) {
      var sgt = makeRig({ skinColor: 0xc99368, jacketColor: 0x1e3a8a, innerColor: 0x93c5fd, pantsColor: 0x0f172a, accentColor: 0xfacc15, bandana: true });
      sgt.root.position.set(0, 0, -5.2);
      pg.add(sgt.root);
    }
    this._addInteriorRing(px, pz + 6.4, 1.7, 0x4ade80);
    this._addInteriorRing(px, pz - 1.5, 1.9, 0x38bdf8);
    this.interiors.police = {
      id: 'police', name: 'METRO PD',
      bounds: { minX: px - 9.2, maxX: px + 9.2, minZ: pz - 8.2, maxZ: pz + 8.2 },
      colliders: [{ minX: px - 3.6, maxX: px + 3.6, minZ: pz - 4.5, maxZ: pz - 2.7 }],
      spawnPos: new THREE.Vector3(px, 0, pz + 5.0),
      exitPos: { x: px, z: pz + 6.4, radius: 2.0 },
      servicePos: { x: px, z: pz - 1.5, radius: 2.3, id: 'police_desk', label: 'Pay Bail / Clear 1 Star ($50)' },
      returnPos: new THREE.Vector3(0, 0, 43.5), returnYaw: Math.PI
    };

    // 4. GUN SHOP / ARMORY INTERIOR (X=600)
    var gx = 600, gz = 0;
    var gg = this._buildRoomShell(
      gx, gz, 18, 16, 6.0,
      new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.75 }),
      new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.8 }),
      0x18181b
    );
    var gCounter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.15, 1.6), new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.7 }));
    gCounter.position.set(0, 0.58, -3.2);
    gg.add(gCounter);
    this._addNeonSign('IRONCLAD ARMORY', gx, 4.2, gz - 7.6, 0, 8.6, 1.4, '#fb923c', '#1a0f04');
    // Wall display silhouettes
    for (var wi = -1; wi <= 1; wi++) {
      var prop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.16), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 }));
      prop.position.set(wi * 2.4, 2.7, -7.4);
      gg.add(prop);
    }
    if (makeRig) {
      var smith = makeRig({ skinColor: 0xb9855e, jacketColor: 0x451a03, innerColor: 0x1e293b, accentColor: 0xfb923c, sunglasses: true });
      smith.root.position.set(0, 0, -4.8);
      gg.add(smith.root);
    }
    this._addInteriorRing(gx, gz + 5.6, 1.7, 0x4ade80);
    this._addInteriorRing(gx, gz - 1.2, 1.9, 0xfb923c);
    this.interiors.gunshop = {
      id: 'gunshop', name: 'IRONCLAD ARMORY',
      bounds: { minX: gx - 8.2, maxX: gx + 8.2, minZ: gz - 7.2, maxZ: gz + 7.2 },
      colliders: [{ minX: gx - 3.6, maxX: gx + 3.6, minZ: gz - 4.1, maxZ: gz - 2.3 }],
      spawnPos: new THREE.Vector3(gx, 0, gz + 4.3),
      exitPos: { x: gx, z: gz + 5.6, radius: 2.0 },
      servicePos: { x: gx, z: gz - 1.2, radius: 2.3, id: 'gun_counter', label: 'Browse Weapons & Ammo' },
      returnPos: new THREE.Vector3(-94.5, 0, 0), returnYaw: Math.PI * 0.5
    };

    // 5. MINI-MART & CLOTHING SHOP INTERIOR (X=660)
    var mx = 660, mz = 0;
    var mg = this._buildRoomShell(
      mx, mz, 20, 16, 6.0,
      new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.55 }),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 }),
      0xf8fafc
    );
    var mCounter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.1, 1.5), new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.5 }));
    mCounter.position.set(0, 0.55, -3.2);
    mg.add(mCounter);
    this._addNeonSign('STYLE & GO', mx, 4.2, mz - 7.6, 0, 8.0, 1.4, '#22d3ee', '#071b24');
    // Colorful jacket display rack on left
    var jColors = [0x0f172a, 0x991b1b, 0x0e7490, 0x065f46, 0xb45309];
    for (var ji = 0; ji < jColors.length; ji++) {
      var jk = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.3, 0.35), new THREE.MeshStandardMaterial({ color: jColors[ji], roughness: 0.55 }));
      jk.position.set(-7.6, 1.8, -4.0 + ji * 1.45);
      mg.add(jk);
    }
    if (makeRig) {
      var cashier = makeRig({ skinColor: 0xd49a6a, jacketColor: 0x0e7490, innerColor: 0xf8fafc, accentColor: 0xfacc15 });
      cashier.root.position.set(0, 0, -4.8);
      mg.add(cashier.root);
    }
    this._addInteriorRing(mx, mz + 5.6, 1.7, 0x4ade80);
    this._addInteriorRing(mx, mz - 1.2, 1.9, 0x22d3ee);
    this.interiors.minimart = {
      id: 'minimart', name: 'STYLE & GO',
      bounds: { minX: mx - 9.2, maxX: mx + 9.2, minZ: mz - 7.2, maxZ: mz + 7.2 },
      colliders: [{ minX: mx - 3.5, maxX: mx + 3.5, minZ: mz - 4.0, maxZ: mz - 2.4 }],
      spawnPos: new THREE.Vector3(mx, 0, mz + 4.3),
      exitPos: { x: mx, z: mz + 5.6, radius: 2.0 },
      servicePos: { x: mx, z: mz - 1.2, radius: 2.3, id: 'mart_counter', label: 'Buy Snacks / Change Jacket' },
      returnPos: new THREE.Vector3(0, 0, -41.5), returnYaw: 0
    };
  };

  World.prototype.enterInterior = function (id) {
    var intr = this.interiors[id];
    if (!intr) return null;
    this.currentInterior = intr;
    return { spawnPos: intr.spawnPos.clone(), yaw: Math.PI };
  };

  World.prototype.exitInterior = function () {
    if (!this.currentInterior) return null;
    var ret = { returnPos: this.currentInterior.returnPos.clone(), yaw: this.currentInterior.returnYaw || 0 };
    this.currentInterior = null;
    return ret;
  };

  World.prototype._buildInteractiveZones = function () {
    var homeZone = { id: 'home', type: 'home', label: 'Home Safe House', x: -50, z: 42, radius: 3.9 };
    this.zones.push(homeZone);
    this._createZoneMarker(homeZone.x, homeZone.z, homeZone.radius, 0x10b981, 'diamond');

    var foodZone = { id: 'food_shop', type: 'food', label: 'Colombo Street Kitchen', x: 56, z: 43.2, radius: 4.0 };
    this.zones.push(foodZone);
    this._createZoneMarker(foodZone.x, foodZone.z, foodZone.radius, 0xf59e0b, 'diamond');

    var missionZone = { id: 'mission_hub', type: 'mission', label: 'Mission Hub', x: 0, z: 16.5, radius: 4.1 };
    this.zones.push(missionZone);
    this.missionZoneVisual = this._createZoneMarker(missionZone.x, missionZone.z, missionZone.radius, 0xec4899, 'mission');

    // 5 Enterable Exterior Entry Doors
    var entries = [
      { id: 'enter_hospital', type: 'interior_enter', interiorId: 'hospital', icon: 'hospital', label: 'Enter Metro Hospital', x: -56, z: 8.5, radius: 2.8, color: 0xf43f5e },
      { id: 'enter_club', type: 'interior_enter', interiorId: 'club', icon: 'club', label: 'Enter Dragon Night Club', x: -43, z: -38.5, radius: 2.8, color: 0xc084fc },
      { id: 'enter_police', type: 'interior_enter', interiorId: 'police', icon: 'police', label: 'Enter Metro Police Station', x: 0, z: 48.0, radius: 2.8, color: 0x38bdf8 },
      { id: 'enter_gunshop', type: 'interior_enter', interiorId: 'gunshop', icon: 'gunshop', label: 'Enter Ironclad Armory', x: -98.5, z: 0, radius: 2.8, color: 0xfb923c },
      { id: 'enter_minimart', type: 'interior_enter', interiorId: 'minimart', icon: 'minimart', label: 'Enter Style & Go Mini-Mart', x: 0, z: -45.5, radius: 2.8, color: 0x2dd4bf }
    ];
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      this.zones.push(e);
      this._createZoneMarker(e.x, e.z, e.radius, e.color, 'diamond');
    }
  };

  World.prototype.setMissionMarkerVisible = function (visible) {
    if (this.missionZoneVisual) this.missionZoneVisual.group.visible = !!visible;
  };

  World.prototype.getZoneAt = function (x, z) {
    if (this.currentInterior) {
      var ex = this.currentInterior.exitPos;
      if (Math.hypot(x - ex.x, z - ex.z) <= ex.radius) {
        return { id: 'exit_' + this.currentInterior.id, type: 'interior_exit', label: 'Exit ' + this.currentInterior.name };
      }
      var sv = this.currentInterior.servicePos;
      if (sv && Math.hypot(x - sv.x, z - sv.z) <= sv.radius) {
        return { id: sv.id, type: 'interior_service', label: sv.label };
      }
      return null;
    }

    for (var i = 0; i < this.zones.length; i++) {
      var zn = this.zones[i];
      var dx = x - zn.x, dz = z - zn.z;
      if (dx * dx + dz * dz <= zn.radius * zn.radius) return zn;
    }
    return null;
  };

  World.prototype.update = function (dt, elapsed) {
    for (var i = 0; i < this.zoneVisuals.length; i++) {
      var v = this.zoneVisuals[i];
      if (!v.group.visible) continue;
      v.icon.rotation.y += dt * 1.9;
      v.icon.position.y = 4.6 + Math.sin(elapsed * 2.8 + i) * 0.25;
      var p = 1 + Math.sin(elapsed * 3.4 + i) * 0.06;
      v.ring.scale.set(p, p, 1);
    }

    // Subtle idle life on Colombo Street Kitchen Vendor NPC
    if (this.vendorRig) {
      this.vendorRig.bodyGroup.position.y = Math.sin(elapsed * 2.6) * 0.025;
      this.vendorRig.rightArm.shoulder.rotation.x = -0.5 + Math.sin(elapsed * 4.5) * 0.16;
      this.vendorRig.rightArm.elbow.rotation.x = -0.6;
      this.vendorRig.leftArm.shoulder.rotation.x = -0.35;
      this.vendorRig.headGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.22;
    }

    // Animated Night Club LED dance floor & bobbing DJ/dancers
    if (this.clubTiles.length > 0 && this.currentInterior && this.currentInterior.id === 'club') {
      var pal = [0xec4899, 0x22d3ee, 0xf59e0b, 0xa855f7, 0x4ade80];
      for (var t = 0; t < this.clubTiles.length; t++) {
        var idx = Math.floor(elapsed * 3.6 + this.clubTiles[t].phase) % pal.length;
        this.clubTiles[t].mat.color.setHex(pal[Math.abs(idx)]);
      }
      for (var d = 0; d < this.clubNPCs.length; d++) {
        var cn = this.clubNPCs[d];
        cn.rig.bodyGroup.position.y = Math.abs(Math.sin(elapsed * 6.5 + cn.phase)) * 0.14;
        cn.rig.leftArm.shoulder.rotation.x = -1.2 + Math.sin(elapsed * 5 + cn.phase) * 0.45;
        cn.rig.rightArm.shoulder.rotation.x = -1.2 - Math.sin(elapsed * 5 + cn.phase) * 0.45;
      }
    }

    if (this.policeBeacon) {
      this.policeBeacon.material.color.setHex(Math.sin(elapsed * 8) > 0 ? 0x38bdf8 : 0xff2a44);
    }

    // Gentle sway on market lanterns
    for (var l = 0; l < this.lanterns.length; l++) {
      this.lanterns[l].position.x += Math.sin(elapsed * 2.0 + l) * 0.0008;
    }
  };

  window.MetroCity.World = World;
})();
