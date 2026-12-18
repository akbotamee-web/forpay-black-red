import * as THREE from './three.module.min.js';

/* ForPay — five independent 3D scenes in the luxury red and white look.
   payments : luminous 3D QR relief + additive scan glow + pulse rings
   devices  : phone / POS terminal / kiosk rotating on different axes and speeds
   how      : premium payment console — POS terminal + QR phone on a glass plinth,
              glowing step path with three interactive nodes and a liquid-morph token
   cta      : paper plane looping around the panel + glowing trail + message bubbles
   footer   : payment-network constellation with travelling glow pulses
   The hero scene is not touched. Renders only while a section is on screen. */
(function () {
  'use strict';

  var nodes = Array.prototype.slice.call(document.querySelectorAll('canvas.bg3d[data-bg3d]'));
  if (!nodes.length) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var compact = window.matchMedia
    ? window.matchMedia('(max-width: 900px), (hover: none)').matches
    : window.innerWidth < 900;

  var FOV = 34, CAM_Z = 10;
  var HALF_H = Math.tan((FOV * 0.5) * Math.PI / 180) * CAM_Z;

  /* ---------------- utils ---------------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }
  function ctex(c, aniso) {
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    if (aniso) t.anisotropy = aniso;
    return t;
  }

  /* ---------------- shared textures ---------------- */
  var GLOW, ENV, SCAN_TEX, PHONE_TEX, TERM_TEX, KIOSK_TEX, HOW_PHONE_TEX, SHADOW;

  function makeGlow() {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    var rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,255,255,0.98)');
    rg.addColorStop(0.3, 'rgba(229,105,124,0.48)');
    rg.addColorStop(0.68, 'rgba(181,18,43,0.14)');
    rg.addColorStop(1, 'rgba(181,18,43,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    return ctex(c);
  }

  function makeEnv() {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256;
    var g = c.getContext('2d');
    var lg = g.createLinearGradient(0, 0, 0, 256);
    lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.42, '#e2e1e3');
    lg.addColorStop(0.66, '#70404a'); lg.addColorStop(0.86, '#351921'); lg.addColorStop(1, '#101012');
    g.fillStyle = lg; g.fillRect(0, 0, 512, 256);
    function glow(x, y, rx, ry, rgb, a) {
      var rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      rg.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
      rg.addColorStop(0.55, 'rgba(' + rgb + ',' + (a * 0.35) + ')');
      rg.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.save(); g.translate(x, y); g.scale(1, ry / rx);
      g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill(); g.restore();
    }
    glow(120, 54, 150, 62, '255,255,255', 1);
    glow(390, 66, 170, 64, '213,59,82', 0.82);
    glow(260, 220, 280, 82, '255,255,255', 0.58);
    glow(480, 150, 100, 70, '181,18,43', 0.62);
    glow(16, 160, 90, 72, '50,29,33', 0.54);
    return c;
  }

  function makeScanTex() {
    var c = document.createElement('canvas'); c.width = 32; c.height = 256;
    var g = c.getContext('2d');
    var lg = g.createLinearGradient(0, 0, 0, 256);
    lg.addColorStop(0, 'rgba(181,18,43,0)');
    lg.addColorStop(0.34, 'rgba(181,18,43,0.16)');
    lg.addColorStop(0.5, 'rgba(255,255,255,0.92)');
    lg.addColorStop(0.66, 'rgba(232,117,134,0.2)');
    lg.addColorStop(1, 'rgba(181,18,43,0)');
    g.fillStyle = lg; g.fillRect(0, 0, 32, 256);
    return ctex(c);
  }

  function makePhoneTex() {
    var c = document.createElement('canvas'); c.width = 288; c.height = 576;
    var g = c.getContext('2d');
    var lg = g.createLinearGradient(0, 0, 0, 576);
    lg.addColorStop(0, '#2b2932'); lg.addColorStop(0.55, '#1a181f'); lg.addColorStop(1, '#121116');
    g.fillStyle = lg; g.fillRect(0, 0, 288, 576);
    g.fillStyle = '#B5122B'; rr(g, 24, 30, 42, 42, 12); g.fill();
    g.fillStyle = '#fff8ef'; g.font = '800 27px Manrope, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', 45, 52);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = '700 25px Manrope, Arial, sans-serif'; g.fillText('ForPay', 78, 59);
    g.fillStyle = 'rgba(255,255,255,.45)'; g.font = '600 15px Arial, sans-serif';
    g.fillText('BALANCE', 24, 126);
    g.fillStyle = '#fff8ef'; g.font = '800 38px Manrope, Arial, sans-serif';
    g.fillText('12 480 ₸', 24, 172);
    var cg = g.createLinearGradient(24, 204, 264, 344);
    cg.addColorStop(0, '#e9435d'); cg.addColorStop(0.55, '#9d142b'); cg.addColorStop(1, '#4e111d');
    g.fillStyle = cg; rr(g, 24, 204, 240, 138, 18); g.fill();
    g.fillStyle = 'rgba(255,246,232,.9)'; g.font = '700 19px Manrope, Arial, sans-serif';
    g.fillText('ForPay Card', 44, 240);
    g.fillStyle = 'rgba(255,238,205,.85)'; rr(g, 44, 266, 44, 34, 7); g.fill();
    g.fillStyle = 'rgba(255,246,232,.72)'; g.font = '600 17px Arial, sans-serif';
    g.fillText('••••  4821', 44, 322);
    g.fillStyle = '#fff8ef'; rr(g, 24, 470, 240, 56, 28); g.fill();
    g.fillStyle = '#17151b'; g.font = '800 20px Manrope, Arial, sans-serif';
    g.textAlign = 'center'; g.fillText('Оплатить  →', 144, 504);
    g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, 106, 548, 76, 6, 3); g.fill();
    return ctex(c, 4);
  }

  function makeHowPhoneTex() {
    var c = document.createElement('canvas'); c.width = 256; c.height = 512;
    var g = c.getContext('2d');
    var lg = g.createLinearGradient(0, 0, 0, 512);
    lg.addColorStop(0, '#fffaf2'); lg.addColorStop(0.55, '#fdf1de'); lg.addColorStop(1, '#f3e0c4');
    g.fillStyle = lg; g.fillRect(0, 0, 256, 512);

    g.fillStyle = '#6b4a2b'; g.font = '700 11px Manrope, Arial, sans-serif';
    g.textAlign = 'left'; g.fillText('9:41', 18, 24);
    g.textAlign = 'right'; g.fillText('ForPay', 238, 24);

    g.textAlign = 'left'; g.fillStyle = '#241b14';
    g.font = '800 21px Manrope, Arial, sans-serif'; g.fillText('Оплата по QR', 20, 62);
    g.fillStyle = '#9a7a55'; g.font = '600 11px Arial, sans-serif';
    g.fillText('Отсканируйте код аппарата', 20, 82);

    g.fillStyle = '#ffffff'; rr(g, 24, 98, 208, 208, 20); g.fill();
    g.strokeStyle = 'rgba(190,140,80,.24)'; g.lineWidth = 1; g.stroke();
    var N = 23, cell = 7, qx = 48, qy = 122;
    var mat = qrMatrix(N, 91);
    for (var r = 0; r < N; r++) for (var col = 0; col < N; col++) {
      if (!mat[r][col]) continue;
      g.fillStyle = mat[r][col] === 2 ? '#c9965a' : '#241b14';
      g.fillRect(qx + col * cell, qy + r * cell, cell - 1, cell - 1);
    }
    g.fillStyle = '#B5122B'; rr(g, 108, 182, 40, 40, 12); g.fill();
    g.fillStyle = '#fff8ef'; g.font = '800 24px Manrope, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', 128, 203);
    g.textBaseline = 'alphabetic';

    g.textAlign = 'left'; g.fillStyle = '#241b14';
    g.font = '800 27px Manrope, Arial, sans-serif'; g.fillText('2 450 ₸', 24, 350);
    g.fillStyle = '#9a7a55'; g.font = '600 11px Arial, sans-serif';
    g.fillText('Kaspi QR · Halyk QR', 24, 370);

    var pg = g.createLinearGradient(24, 392, 232, 438);
    pg.addColorStop(0, '#e9435d'); pg.addColorStop(1, '#8e1227');
    g.fillStyle = pg; rr(g, 24, 392, 208, 46, 23); g.fill();
    g.fillStyle = '#fff8ef'; g.font = '800 15px Manrope, Arial, sans-serif';
    g.textAlign = 'center'; g.fillText('Оплатить', 128, 421);

    g.fillStyle = 'rgba(90,60,30,.28)'; rr(g, 96, 470, 64, 5, 2.5); g.fill();
    return ctex(c, 4);
  }

  function makeTermTex() {
    var c = document.createElement('canvas'); c.width = 300; c.height = 200;
    var g = c.getContext('2d');
    var lg = g.createLinearGradient(0, 0, 300, 200);
    lg.addColorStop(0, '#25222b'); lg.addColorStop(1, '#121116');
    g.fillStyle = lg; g.fillRect(0, 0, 300, 200);
    g.fillStyle = '#d64b61'; g.font = '700 19px Manrope, Arial, sans-serif';
    g.textAlign = 'left'; g.fillText('К ОПЛАТЕ', 24, 44);
    g.fillStyle = '#fff8ef'; g.font = '800 44px Manrope, Arial, sans-serif';
    g.fillText('2 450 ₸', 24, 104);
    g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '600 17px Arial, sans-serif';
    g.fillText('Kaspi QR · Halyk QR', 24, 144);
    g.fillStyle = '#B5122B'; rr(g, 24, 160, 96, 7, 4); g.fill();
    return ctex(c, 4);
  }

  function makeKioskTex() {
    var c = document.createElement('canvas'); c.width = 360; c.height = 252;
    var g = c.getContext('2d');
    var lg = g.createLinearGradient(0, 0, 360, 252);
    lg.addColorStop(0, '#292630'); lg.addColorStop(1, '#131217');
    g.fillStyle = lg; g.fillRect(0, 0, 360, 252);
    g.fillStyle = '#B5122B'; rr(g, 20, 18, 32, 32, 9); g.fill();
    g.fillStyle = '#fff8ef'; g.font = '800 20px Manrope, Arial, sans-serif';
    g.fillText('F', 37, 41);
    g.font = '700 21px Manrope, Arial, sans-serif'; g.fillText('ForPay Kiosk', 62, 42);
    var cols = ['#B5122B', '#e3e3e5', '#ffffff', '#4b2029'];
    for (var i = 0; i < 4; i++) {
      g.fillStyle = cols[i];
      rr(g, 20 + (i % 2) * 164, 74 + Math.floor(i / 2) * 82, 152, 66, 14); g.fill();
    }
    g.fillStyle = '#1a171c'; g.font = '800 19px Manrope, Arial, sans-serif';
    g.fillText('Оплата', 36, 114);
    g.fillStyle = 'rgba(255,248,238,.9)'; g.fillText('QR', 200, 114);
    g.fillStyle = '#1a171c'; g.fillText('Карта', 36, 196);
    g.fillStyle = '#fff8ef'; g.fillText('Помощь', 200, 196);
    return ctex(c, 4);
  }

  function shared() {
    if (GLOW) return;
    GLOW = makeGlow(); ENV = makeEnv(); SCAN_TEX = makeScanTex();
    PHONE_TEX = makePhoneTex(); TERM_TEX = makeTermTex(); KIOSK_TEX = makeKioskTex();
    HOW_PHONE_TEX = makeHowPhoneTex();
    var sc = document.createElement('canvas'); sc.width = sc.height = 128;
    var sg = sc.getContext('2d');
    var srg = sg.createRadialGradient(64, 64, 2, 64, 64, 64);
    srg.addColorStop(0, 'rgba(2,10,20,0.58)');
    srg.addColorStop(0.5, 'rgba(2,10,20,0.28)');
    srg.addColorStop(1, 'rgba(2,10,20,0)');
    sg.fillStyle = srg; sg.fillRect(0, 0, 128, 128);
    SHADOW = ctex(sc);
  }
  /* ---------------- materials & geometry ---------------- */
  function matGold() {
    return new THREE.MeshPhysicalMaterial({ color: 0xf0f0f1, metalness: 0.92, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.14, envMapIntensity: 1.55 });
  }
  function matChampagne() {
    return new THREE.MeshPhysicalMaterial({ color: 0x8e1227, metalness: 0.86, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.14, envMapIntensity: 1.45 });
  }
  function matPearl() {
    return new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.12, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.7 });
  }
  function matGraphite() {
    return new THREE.MeshPhysicalMaterial({ color: 0x242426, metalness: 0.58, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.14, envMapIntensity: 1.35 });
  }
  function matCoral() {
    return new THREE.MeshPhysicalMaterial({ color: 0xb5122b, metalness: 0.78, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0x4a0b17, emissiveIntensity: 0.42, envMapIntensity: 1.6 });
  }
  function matEmissive(color, intensity) {
    return new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: intensity || 1.4, roughness: 0.3, metalness: 0.1 });
  }
  function glowSprite(color, opacity, additive) {
    return new THREE.Sprite(new THREE.SpriteMaterial({
      map: GLOW, color: color, transparent: true, opacity: opacity, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
    }));
  }
  function shadowSprite(opacity) {
    return new THREE.Sprite(new THREE.SpriteMaterial({
      map: SHADOW, color: 0xffffff, transparent: true, opacity: opacity === undefined ? 0.5 : opacity, depthWrite: false
    }));
  }

  var GEO = {};
  function rounded(w, h, d, r) {
    var key = 'r' + w.toFixed(4) + '_' + h.toFixed(4) + '_' + d.toFixed(4) + '_' + r.toFixed(4);
    if (GEO[key]) return GEO[key];
    var s = new THREE.Shape();
    var x = -w / 2, y = -h / 2;
    r = Math.min(r, w / 2, h / 2);
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    var geo = new THREE.ExtrudeGeometry(s, {
      depth: d, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012,
      bevelSegments: compact ? 1 : 2, curveSegments: compact ? 3 : 1 + 4
    });
    geo.center();
    geo.computeVertexNormals();
    GEO[key] = geo;
    return geo;
  }
  function boxGeo(w, h, d) {
    var key = 'b' + w.toFixed(4) + '_' + h.toFixed(4) + '_' + d.toFixed(4);
    if (GEO[key]) return GEO[key];
    GEO[key] = new THREE.BoxGeometry(w, h, d);
    return GEO[key];
  }

  /* ================= 1. PAYMENTS — 3D QR relief + scanner ================= */
  function qrMatrix(N, seed) {
    var m = [], r, c;
    for (r = 0; r < N; r++) { m.push([]); for (c = 0; c < N; c++) m[r].push(-1); }
    function finder(r0, c0) {
      for (var dr = -1; dr <= 7; dr++) for (var dc = -1; dc <= 7; dc++) {
        var y = r0 + dr, x = c0 + dc;
        if (y < 0 || x < 0 || y >= N || x >= N) continue;
        if (dr < 0 || dr > 6 || dc < 0 || dc > 6) { if (m[y][x] === -1) m[y][x] = 0; continue; }
        var ring = (dr === 0 || dr === 6 || dc === 0 || dc === 6);
        var core = (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
        m[y][x] = ring ? 1 : (core ? 2 : 0);
      }
    }
    finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
    var rnd = rng(seed);
    for (r = 0; r < N; r++) for (c = 0; c < N; c++) {
      if (m[r][c] !== -1) continue;
      if (r === 6 || c === 6) { m[r][c] = ((r + c) % 2 === 0) ? 1 : 0; continue; }
      m[r][c] = rnd() < 0.44 ? 1 : 0;
    }
    return m;
  }

  function buildQR(ctx) {
    var root = ctx.root;
    var mGold = matGold(), mPearl = matPearl(), mGraphite = matGraphite(), mCoral = matCoral();
    var panel = new THREE.Group(); root.add(panel);

    var frame = new THREE.Mesh(rounded(2.52, 2.52, 0.06, 0.24), mGold);
    frame.position.z = -0.07; panel.add(frame);
    var plate = new THREE.Mesh(rounded(2.36, 2.36, 0.08, 0.18), mPearl);
    plate.position.z = -0.025; panel.add(plate);

    var N = compact ? 15 : 19;
    var mat = qrMatrix(N, 73);
    var cell = 2.04 / N;
    var modGeo = rounded(cell * 0.9, cell * 0.9, 0.075, cell * 0.18);
    var dark = [], gold = [];
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      var val = mat[r][c];
      if (!val) continue;
      var it = { x: (c - (N - 1) / 2) * cell, y: ((N - 1) / 2 - r) * cell };
      (val === 2 ? gold : dark).push(it);
    }
    var dummy = new THREE.Object3D();
    function inst(list, material, baseZ) {
      var im = new THREE.InstancedMesh(modGeo, material, list.length);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      for (var i = 0; i < list.length; i++) {
        dummy.position.set(list[i].x, list[i].y, baseZ); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      panel.add(im);
      return { mesh: im, list: list, baseZ: baseZ };
    }
    var groups = [inst(dark, mGraphite, 0.035), inst(gold, mGold, 0.05)];

    var scan = new THREE.Group(); panel.add(scan);
    var beamMat = new THREE.MeshBasicMaterial({ map: SCAN_TEX, color: 0xd6304a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    var beam = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 2.26), beamMat);
    beam.position.z = 0.17; scan.add(beam);
    var beamLineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false });
    var beamLine = new THREE.Mesh(boxGeo(2.04, 0.028, 0.028), beamLineMat);
    beamLine.position.z = 0.2; scan.add(beamLine);
    var scanGlow = glowSprite(0xb5122b, 0.5, true); scanGlow.scale.set(2.9, 0.75, 1); scanGlow.position.z = 0.24; scan.add(scanGlow);

    var rings = [];
    for (var ri = 0; ri < 2; ri++) {
      var ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1.0, compact ? 36 : 56),
        new THREE.MeshBasicMaterial({ color: ri ? 0xffffff : 0xb5122b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
      ring.position.z = 0.19;
      panel.add(ring);
      rings.push(ring);
    }

    var bits = [];
    var bitMats = [mGold, mGraphite, mCoral];
    for (var bi = 0; bi < 3; bi++) {
      var bit = new THREE.Mesh(rounded(0.12, 0.12, 0.12, 0.03), bitMats[bi]);
      var bitGlow = glowSprite(0xb5122b, 0.55, true); bitGlow.scale.set(0.8, 0.8, 1); bit.add(bitGlow);
      panel.add(bit);
      bits.push({ m: bit, a: bi * 2.1 + 0.4, rad: 1.5 + bi * 0.06, sp: 0.22 + bi * 0.07, yA: 0.75 + bi * 0.18 });
    }
    var halo = glowSprite(0xffffff, 0.34, true); halo.position.set(0, 0, -0.6); halo.scale.set(4.4, 4.4, 1); panel.add(halo);

    var baseY = 0;
    return {
      objects: dark.length + gold.length + 3,
      layout: function (info) {
        panel.scale.setScalar((compact ? 0.95 : 0.56) * info.fit);
        baseY = (compact ? 0.28 : 0.36) * info.halfH * 0.86;
        panel.position.x = (compact ? 0.22 : 0.62) * info.halfW * 0.92;
        panel.position.z = -0.4;
      },
      update: function (t, pointer, scroll) {
        panel.position.y = baseY + Math.sin(t * 0.55) * 0.08 + scroll * 0.18;
        panel.rotation.y = -0.36 + Math.sin(t * 0.3) * 0.08 + pointer.x * 0.12 + scroll * 0.05;
        panel.rotation.x = 0.08 - pointer.y * 0.15 + Math.sin(t * 0.23) * 0.025;
        panel.rotation.z = 0.035 + Math.sin(t * 0.19) * 0.02;
        var scanY = Math.sin(t * 0.85) * 0.94;
        scan.position.y = scanY;
        beamMat.opacity = 0.76 + 0.24 * Math.sin(t * 4.2);
        beamLineMat.opacity = 0.8 + 0.2 * Math.sin(t * 6.1);
        scanGlow.material.opacity = 0.42 + 0.14 * Math.sin(t * 4.2 + 1);
        halo.material.opacity = 0.28 + 0.1 * Math.sin(t * 0.9);
        for (var rj = 0; rj < rings.length; rj++) {
          var rp = (t * 0.42 + rj * 0.5) % 1;
          var rs = 0.16 + rp * 1.42;
          rings[rj].scale.set(rs, rs, 1);
          rings[rj].position.y = scanY * (0.35 + 0.65 * rp);
          rings[rj].material.opacity = Math.sin(Math.PI * rp) * 0.42;
        }
        for (var gi = 0; gi < groups.length; gi++) {
          var gr = groups[gi], im = gr.mesh, list = gr.list;
          for (var i = 0; i < list.length; i++) {
            var p = list[i];
            var d = Math.abs(p.y - scanY);
            var b = d < 0.26 ? 1 - d / 0.26 : 0;
            var wave = 0.5 + 0.5 * Math.sin(t * 1.5 + p.x * 2.3 + p.y * 1.9 + gi);
            var z = gr.baseZ + wave * wave * 0.028 + b * b * 0.085;
            var s = 1 + b * 0.12;
            dummy.position.set(p.x, p.y, z);
            dummy.scale.set(s, s, 0.9 + wave * 0.3 + b * 0.9);
            dummy.updateMatrix();
            im.setMatrixAt(i, dummy.matrix);
          }
          im.instanceMatrix.needsUpdate = true;
        }
        for (var k = 0; k < bits.length; k++) {
          var bt = bits[k], a = t * bt.sp + bt.a;
          bt.m.position.set(Math.cos(a) * bt.rad, Math.sin(a * 1.3) * bt.yA, 0.55 + Math.sin(a * 0.9) * 0.25);
          bt.m.rotation.set(t * 0.5 + k, t * 0.4 + k * 2, 0.2);
        }
      }
    };
  }
  /* ================= 2. DEVICES — floating hardware carousel ================= */
  function buildDevices(ctx) {
    var root = ctx.root;
    var mGold = matGold(), mPearl = matPearl(), mGraphite = matGraphite(), mCoral = matCoral(), mChamp = matChampagne();
    function screenMat(tex) { return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); }

    function makePhone() {
      var g = new THREE.Group();
      g.add(new THREE.Mesh(rounded(0.56, 1.08, 0.075, 0.12), mGold));
      var face = new THREE.Mesh(rounded(0.52, 1.04, 0.035, 0.1), mPearl); face.position.z = 0.05; g.add(face);
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.86), screenMat(PHONE_TEX)); scr.position.z = 0.088; g.add(scr);
      return g;
    }
    function makeTerminal() {
      var g = new THREE.Group();
      g.add(new THREE.Mesh(rounded(0.72, 1.0, 0.13, 0.13), mGold));
      var face = new THREE.Mesh(rounded(0.68, 0.96, 0.06, 0.11), mGraphite); face.position.z = 0.075; g.add(face);
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.36), screenMat(TERM_TEX)); scr.position.set(0, 0.21, 0.124); g.add(scr);
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
        var key = new THREE.Mesh(rounded(0.13, 0.065, 0.035, 0.025), (r + c) % 2 ? mPearl : mChamp);
        key.position.set((c - 1) * 0.18, -0.06 - r * 0.095, 0.132); g.add(key);
      }
      var pay = new THREE.Mesh(rounded(0.44, 0.085, 0.04, 0.04), mCoral); pay.position.set(0, -0.395, 0.135); g.add(pay);
      return g;
    }
    function makeKiosk() {
      var g = new THREE.Group();
      g.add(new THREE.Mesh(rounded(0.9, 1.34, 0.34, 0.16), mChamp));
      var front = new THREE.Mesh(rounded(0.8, 1.24, 0.06, 0.12), mPearl); front.position.z = 0.18; g.add(front);
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.42), screenMat(KIOSK_TEX)); scr.position.set(0, 0.27, 0.229); g.add(scr);
      var slot = new THREE.Mesh(rounded(0.44, 0.08, 0.03, 0.04), mGraphite); slot.position.set(0, -0.12, 0.229); g.add(slot);
      var pad = new THREE.Mesh(rounded(0.42, 0.3, 0.035, 0.08), mChamp); pad.position.set(0, -0.38, 0.232); g.add(pad);
      var pay = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 20), mCoral);
      pay.rotation.x = Math.PI / 2; pay.position.set(0, -0.38, 0.258); g.add(pay);
      var cam = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), mGraphite); cam.position.set(0, 0.62, 0.226); g.add(cam);
      return g;
    }

    var cluster = new THREE.Group(); root.add(cluster);
    var defs = [
      { g: makePhone(), x: -1.24, y: 0.1, z: -0.15, ry: 0.34, ph: 0.2, s: 0.92, sp: 0.52, amp: 0.62, tilt: 0.24 },
      { g: makeTerminal(), x: 0.02, y: -0.05, z: 0.18, ry: 0, ph: 1.8, s: 0.96, sp: 0.41, amp: 0.58, tilt: 0.18 },
      { g: makeKiosk(), x: 1.28, y: 0.06, z: -0.2, ry: -0.34, ph: 3.2, s: 0.8, sp: 0.33, amp: 0.5, tilt: 0.14 }
    ];
    var shadows = [];
    defs.forEach(function (d) {
      d.g.position.set(d.x, d.y, d.z);
      d.g.rotation.y = d.ry;
      d.g.scale.setScalar(d.s);
      cluster.add(d.g);
      var sh = shadowSprite(0.38);
      sh.position.set(d.x, -0.58, d.z + 0.05);
      sh.scale.set(0.8 * d.s, 0.2 * d.s, 1);
      cluster.add(sh);
      shadows.push(sh);
    });
    var floorGlow = glowSprite(0xb5122b, 0.46); root.add(floorGlow);

    var baseX = 0, baseY = 0;
    return {
      objects: 3,
      layout: function (info) {
        var s;
        if (compact) {
          baseX = info.halfW * 0.84;
          baseY = info.halfH * 0.84;
          s = 0.8 * info.fit;
          cluster.scale.setScalar(s);
          defs[0].g.position.set(0, 0, 0);
          defs[0].g.rotation.y = 0.34;
          defs[0].g.scale.setScalar(0.92);
          defs[1].g.visible = false;
          defs[2].g.visible = false;
          shadows[1].visible = false;
          shadows[2].visible = false;
          shadows[0].visible = true;
          shadows[0].position.set(0, -0.56, 0.02);
          shadows[0].scale.set(0.8 * 0.92, 0.2 * 0.92, 1);
          floorGlow.scale.set(1.9 * s, 0.5 * s, 1);
          floorGlow.material.opacity = 0.32;
        } else {
          baseX = 0.68 * info.halfW * 0.92;
          baseY = 0.38 * info.halfH * 0.86;
          s = 0.76 * info.fit;
          cluster.scale.setScalar(s);
          for (var k = 0; k < defs.length; k++) {
            var d = defs[k];
            d.g.visible = true;
            d.g.position.set(d.x, d.y, d.z);
            d.g.rotation.y = d.ry;
            d.g.scale.setScalar(d.s);
            shadows[k].visible = true;
            shadows[k].position.set(d.x, -0.58, d.z + 0.05);
            shadows[k].scale.set(0.8 * d.s, 0.2 * d.s, 1);
          }
          floorGlow.scale.set(3.5 * s, 0.9 * s, 1);
          floorGlow.material.opacity = 0.46;
        }
      },
      update: function (t, pointer, scroll) {
        var px = baseX + pointer.x * 0.16;
        var py = baseY + Math.sin(t * 0.5) * 0.05 + scroll * (compact ? 0.12 : 0.2);
        cluster.position.set(px, py, 0);
        cluster.rotation.y = Math.sin(t * 0.34) * 0.16 + pointer.x * 0.14 + scroll * 0.05;
        cluster.rotation.x = 0.05 - pointer.y * 0.12 + Math.sin(t * 0.3) * 0.025;
        for (var i = 0; i < defs.length; i++) {
          var d = defs[i];
          var bob = Math.sin(t * 0.9 + d.ph) * 0.045;
          d.g.position.y = (compact && i === 0 ? 0 : d.y) + bob;
          d.g.rotation.y = d.ry + Math.sin(t * d.sp + d.ph) * d.amp + pointer.x * 0.1;
          d.g.rotation.x = Math.sin(t * d.sp * 0.86 + d.ph * 1.7) * d.tilt - pointer.y * 0.06;
          d.g.rotation.z = Math.sin(t * d.sp * 0.63 + d.ph * 0.6) * d.tilt * 0.5;
          var sh = shadows[i];
          sh.scale.set(0.8 * d.s * (1 - Math.abs(Math.sin(t * d.sp + d.ph)) * 0.16), 0.2 * d.s, 1);
          sh.material.opacity = 0.34 - bob * 1.2;
        }
        floorGlow.position.set(px, py - 0.86 * cluster.scale.x, -0.9);
        floorGlow.material.opacity = 0.38 + 0.1 * Math.sin(t * 0.7);
      }
    };
  }

  /* ================= 3. HOW — premium payment console diorama ================= */
  function buildSteps(ctx) {
    var root = ctx.root;
    var mPearl = matPearl(), mGraphite = matGraphite(), mCoral = matCoral();
    var mGold = new THREE.MeshPhysicalMaterial({ color: 0xf3f3f4, metalness: 0.9, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 2.05 });
    var mChamp = new THREE.MeshPhysicalMaterial({ color: 0x8e1227, metalness: 0.84, roughness: 0.19, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.9 });
    var group = new THREE.Group(); root.add(group);

    /* two-tier glass podium */
    var glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe5e5e7, metalness: 0.18, roughness: 0.055, clearcoat: 1, clearcoatRoughness: 0.035,
      transparent: true, opacity: 0.46, envMapIntensity: 2.1, depthWrite: false
    });
    var discBase = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.9, 0.16, 72), glassMat);
    discBase.position.set(0.24, -1.7, -0.06); discBase.renderOrder = 1; group.add(discBase);
    var plate = new THREE.Mesh(new THREE.CylinderGeometry(1.46, 1.4, 0.05, 72), mPearl);
    plate.position.set(0.24, -1.6, -0.06); group.add(plate);
    var discTop = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.28, 0.13, 64), glassMat);
    discTop.position.set(0.46, -1.53, 0.04); discTop.renderOrder = 2; group.add(discTop);
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.035, 64), mChamp);
    cap.position.set(0.46, -1.45, 0.04); group.add(cap);
    function addRing(radius, tube, y, x, z, mat, rx) {
      var rm = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 72), mat);
      rm.rotation.x = Math.PI / 2; rm.position.set(x, y, z); group.add(rm); return rm;
    }
    addRing(1.2, 0.02, -1.455, 0.46, 0.04, mGold);
    addRing(1.84, 0.02, -1.64, 0.24, -0.06, mGold);
    addRing(1.215, 0.014, -1.43, 0.46, 0.04, new THREE.MeshBasicMaterial({ color: 0xfff4f5, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    addRing(1.86, 0.014, -1.615, 0.24, -0.06, new THREE.MeshBasicMaterial({ color: 0xc52b45, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    var plinthGlow = glowSprite(0xfff4f5, 0.42, true);
    plinthGlow.scale.set(4.4, 0.9, 1); plinthGlow.position.set(0.24, -1.4, -0.3); group.add(plinthGlow);

    /* POS terminal */
    var term = new THREE.Group(); group.add(term);
    term.position.set(0.5, -0.63, 0.08);
    term.rotation.y = -0.24;
    term.add(new THREE.Mesh(rounded(1.02, 1.62, 0.2, 0.18), mChamp));
    var termFace = new THREE.Mesh(rounded(0.96, 1.56, 0.05, 0.15), mPearl); termFace.position.z = 0.115; term.add(termFace);
    var bezel = new THREE.Mesh(rounded(0.82, 0.6, 0.035, 0.09), mGold); bezel.position.set(0, 0.38, 0.15); term.add(bezel);
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.5), new THREE.MeshBasicMaterial({ map: TERM_TEX, toneMapped: false }));
    screen.position.set(0, 0.38, 0.192); term.add(screen);
    for (var ca = 0; ca < 3; ca++) {
      var arc = new THREE.Mesh(new THREE.TorusGeometry(0.075 + ca * 0.042, 0.006, 6, 18, Math.PI * 0.85), mGold);
      arc.position.set(0.36, 0.68, 0.16); arc.rotation.z = -Math.PI * 0.42; term.add(arc);
    }
    for (var r = 0; r < 4; r++) for (var c = 0; c < 3; c++) {
      var key = new THREE.Mesh(rounded(0.17, 0.08, 0.03, 0.02), (r + c) % 2 ? mPearl : mChamp);
      key.position.set((c - 1) * 0.21, -0.12 - r * 0.105, 0.165); term.add(key);
    }
    var payBtn = new THREE.Mesh(rounded(0.5, 0.1, 0.04, 0.05), mCoral); payBtn.position.set(0, -0.6, 0.17); term.add(payBtn);
    var slot = new THREE.Mesh(boxGeo(0.5, 0.02, 0.03), mGraphite); slot.position.set(0, -0.7, 0.18); term.add(slot);
    var led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), matEmissive(0xb5122b, 1.5)); led.position.set(-0.38, -0.7, 0.18); term.add(led);
    var termGlow = glowSprite(0xe95b70, 0.3, true); termGlow.scale.set(2.2, 2.6, 1); termGlow.position.set(0, 0.1, -0.25); term.add(termGlow);
    var termShadow = shadowSprite(0.4); termShadow.position.set(0, -0.795, 0.05); termShadow.scale.set(1.2, 0.3, 1); term.add(termShadow);

    /* smartphone with QR payment */
    var phone = new THREE.Group(); group.add(phone);
    phone.position.set(-1.02, -0.3, 0.62);
    phone.rotation.set(-0.03, 0.42, 0.06); phone.scale.setScalar(1.06);
    phone.add(new THREE.Mesh(rounded(0.68, 1.36, 0.09, 0.15), mGold));
    var pFace = new THREE.Mesh(rounded(0.64, 1.32, 0.03, 0.13), mPearl); pFace.position.z = 0.055; phone.add(pFace);
    var pScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.57, 1.2), new THREE.MeshBasicMaterial({ map: HOW_PHONE_TEX, toneMapped: false }));
    pScreen.position.z = 0.092; phone.add(pScreen);
    var notch = new THREE.Mesh(rounded(0.15, 0.035, 0.02, 0.015), mGraphite); notch.position.set(0, 0.58, 0.098); phone.add(notch);
    var scanMat = new THREE.MeshBasicMaterial({ map: SCAN_TEX, color: 0xe2445c, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    var scan = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.4), scanMat); scan.position.set(0, 0.06, 0.096); phone.add(scan);
    var scanLineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    var scanLine = new THREE.Mesh(boxGeo(0.48, 0.012, 0.012), scanLineMat); scanLine.position.set(0, 0.06, 0.102); phone.add(scanLine);
    var phoneGlow = glowSprite(0xe95b70, 0.3, true); phoneGlow.scale.set(1.9, 2.3, 1); phoneGlow.position.set(0, 0, -0.18); phone.add(phoneGlow);
    var phoneShadow = shadowSprite(0.34); phoneShadow.position.set(0.02, -1.27, 0.02); phoneShadow.scale.set(1.0, 0.24, 1); phone.add(phoneShadow);

    /* floating gold elements */
    function makeCoin(rad, thick) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, thick, 36), mGold);
      body.rotation.x = Math.PI / 2; g.add(body);
      var inner = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.64, 0.008, 6, 32), mPearl);
      inner.position.z = thick / 2 + 0.003; g.add(inner);
      var gl = glowSprite(0xfff4f5, 0.36, true); gl.scale.set(rad * 5, rad * 5, 1); g.add(gl);
      return g;
    }
    var floats = [];
    [
      { m: makeCoin(0.18, 0.045), x: 1.18, y: 1.02, z: -0.05, ph: 0.4, amp: 0.07, sp: 0.5 },
      { m: makeCoin(0.13, 0.038), x: 1.62, y: 0.52, z: 0.28, ph: 2.1, amp: 0.09, sp: 0.38 },
      { m: makeCoin(0.1, 0.03), x: 0.98, y: 1.34, z: -0.35, ph: 3.4, amp: 0.06, sp: 0.44 }
    ].forEach(function (d) {
      d.m.position.set(d.x, d.y, d.z); group.add(d.m); floats.push(d);
    });
    var card = new THREE.Group();
    card.add(new THREE.Mesh(rounded(0.66, 0.42, 0.035, 0.06), mGold));
    var stripe = new THREE.Mesh(rounded(0.5, 0.055, 0.01, 0.02), mCoral); stripe.position.set(0, 0.12, 0.03); card.add(stripe);
    var chip = new THREE.Mesh(rounded(0.1, 0.075, 0.012, 0.015), mPearl); chip.position.set(-0.2, -0.03, 0.03); card.add(chip);
    card.position.set(-1.46, 0.86, -0.26); card.rotation.set(-0.12, 0.38, 0.16); group.add(card);

    var orbs = [];
    [[-1.62, 0.52, 0.28, 0.055], [1.45, 1.42, -0.3, 0.045], [-0.15, 1.36, 0.2, 0.04]].forEach(function (p, i) {
      var o = new THREE.Mesh(new THREE.SphereGeometry(p[3], 14, 10), i === 1 ? mCoral : mGold);
      var og = glowSprite(i === 1 ? 0xb5122b : 0xfff4f5, 0.38, true); og.scale.set(p[3] * 8, p[3] * 8, 1); o.add(og);
      o.position.set(p[0], p[1], p[2]); group.add(o); orbs.push({ m: o, ph: i * 1.7, by: p[1] });
    });

    /* golden halo + faceted gold gems */
    var halo = new THREE.Group(); group.add(halo);
    halo.position.set(1.42, 0.3, -0.2);
    halo.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.032, 14, 64), mGold));
    var haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.012, 8, 48), mPearl); halo.add(haloInner);
    halo.rotation.set(1.08, -0.16, 0.22);

    var gemMat = new THREE.MeshPhysicalMaterial({
      color: 0xf2e5e7, metalness: 1, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08,
      envMapIntensity: 2.1, flatShading: true
    });
    var gemGeo = new THREE.IcosahedronGeometry(0.13, 0);
    var gems = [];
    [
      { m: new THREE.Mesh(gemGeo, gemMat), x: -1.62, y: -0.42, z: 0.55, s: [1, 1.15, 1], ph: 0.6, sp: 0.5 },
      { m: new THREE.Mesh(gemGeo, gemMat), x: 1.54, y: 1.3, z: 0.16, s: [0.9, 1.22, 0.9], ph: 2.4, sp: 0.38 }
    ].forEach(function (g) {
      g.m.position.set(g.x, g.y, g.z); g.m.scale.set(g.s[0], g.s[1], g.s[2]); group.add(g.m); gems.push(g);
    });

    /* glowing stage path + three interactive nodes */
    var pStart = new THREE.Vector3(-1.15, 0.02, 0.9);
    var nodePos = [
      new THREE.Vector3(-0.98, 0.34, 0.82),
      new THREE.Vector3(0.46, 0.7, 0.42),
      new THREE.Vector3(1.16, 1.02, 0.02)
    ];
    var pEnd = new THREE.Vector3(1.32, 1.3, -0.12);
    var curve = new THREE.CatmullRomCurve3([pStart, nodePos[0], nodePos[1], nodePos[2], pEnd], false, 'catmullrom', 0.35);
    var tubeMat = new THREE.MeshBasicMaterial({ color: 0xfff4f5, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, compact ? 64 : 120, 0.012, 5, false), tubeMat);
    tube.frustumCulled = false; group.add(tube);
    var tubeHaloMat = new THREE.MeshBasicMaterial({ color: 0xc32742, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    var tubeHalo = new THREE.Mesh(new THREE.TubeGeometry(curve, compact ? 64 : 120, 0.05, 6, false), tubeHaloMat);
    tubeHalo.frustumCulled = false; group.add(tubeHalo);

    var BEADS = compact ? 6 : 9;
    var beads = [];
    for (var b = 0; b < BEADS; b++) {
      var bead = glowSprite(0xfff4f5, 0.48, true); bead.scale.set(0.16, 0.16, 1); group.add(bead);
      beads.push({ sp: bead, off: b / BEADS });
    }

    function numberSprite(txt) {
      var c = document.createElement('canvas'); c.width = c.height = 96;
      var g = c.getContext('2d');
      g.beginPath(); g.arc(48, 48, 43, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,249,238,.95)'; g.fill();
      g.lineWidth = 3;       g.strokeStyle = 'rgba(181,18,43,.9)'; g.stroke();
      g.fillStyle = '#5b101d'; g.font = '800 34px Manrope, Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 48, 51);
      return ctex(c);
    }

    var nodeObjs = [];
    for (var ni = 0; ni < 3; ni++) {
      var ng = new THREE.Group(); ng.position.copy(nodePos[ni]); group.add(ng);
      var ringMat = new THREE.MeshBasicMaterial({ color: 0xe97a8b, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 6, 28), ringMat); ng.add(ring);
      var ring2Mat = ringMat.clone(); ring2Mat.opacity = 0.32;
      var ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.005, 6, 28), ring2Mat); ng.add(ring2);
      var core = new THREE.Mesh(new THREE.CircleGeometry(0.036, 18), matEmissive(0xffe9ce, 1.8)); core.position.z = 0.01; ng.add(core);
      var ngl = glowSprite(0xe95b70, 0.52, true); ngl.scale.set(0.85, 0.85, 1); ng.add(ngl);
      var pulseMat = new THREE.MeshBasicMaterial({ color: 0xe85a70, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      var pulse = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.125, 28), pulseMat); ng.add(pulse);
      var num = new THREE.Sprite(new THREE.SpriteMaterial({ map: numberSprite('0' + (ni + 1)), transparent: true, depthWrite: false, toneMapped: false }));
      num.scale.set(0.3, 0.3, 1); num.position.set(0.26, 0.2, 0.07); ng.add(num);
      nodeObjs.push({ g: ng, ring: ring, ring2: ring2, glow: ngl, pulse: pulse, pulseMat: pulseMat, num: num, scale: 1 });
    }

    /* liquid-morph payment token: sphere → teardrop → rounded cube → crystal */
    var blobGeo = new THREE.SphereGeometry(1, compact ? 18 : 28, compact ? 12 : 20);
    var blobPos = blobGeo.attributes.position;
    var blobBase = new Float32Array(blobPos.array);
    var blobMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0f0f1, metalness: 0.92, roughness: 0.13, clearcoat: 1, clearcoatRoughness: 0.08,
      emissive: 0x6a0d21, emissiveIntensity: 0.2, envMapIntensity: 1.95
    });
    var token = new THREE.Mesh(blobGeo, blobMat); token.frustumCulled = false; group.add(token);
    var tokenGlow = glowSprite(0xe95b70, 0.48, true); tokenGlow.scale.set(0.9, 0.9, 1); token.add(tokenGlow);
    var tokenR = 0.125; token.scale.setScalar(tokenR);

    var KEYS = [
      [0.0, 1, 0, 0, 0], [0.06, 1, 0, 0, 0], [0.2, 0, 1, 0, 0], [0.32, 0, 1, 0, 0],
      [0.46, 0, 0, 1, 0], [0.58, 0, 0, 1, 0], [0.72, 0, 0, 0, 1], [0.86, 0, 0, 0, 1], [1.0, 1, 0, 0, 0]
    ];
    var w = [1, 0, 0, 0];
    function smooth(x) { return x * x * (3 - 2 * x); }
    function shapeWeights(ph) {
      for (var k = 0; k < KEYS.length - 1; k++) {
        var a = KEYS[k], b = KEYS[k + 1];
        if (ph >= a[0] && ph <= b[0]) {
          var u = (ph - a[0]) / Math.max(1e-5, b[0] - a[0]); u = smooth(u);
          for (var j = 0; j < 4; j++) w[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * u;
          return;
        }
      }
      w[0] = 1; w[1] = w[2] = w[3] = 0;
    }
    var sp0 = { x: 0, y: 0, z: 0 }, sp1 = { x: 0, y: 0, z: 0 }, sp2 = { x: 0, y: 0, z: 0 }, sp3 = { x: 0, y: 0, z: 0 };
    function shapePoint(shape, x, y, z, out) {
      if (shape === 1) {
        var kk = Math.max(0, y), sx = 1 - 0.5 * kk * kk;
        out.x = x * sx * 0.95; out.y = (y * 1.24 + 0.12) * 0.9; out.z = z * sx * 0.95;
      } else if (shape === 2) {
        var q = Math.pow(Math.pow(Math.abs(x), 5) + Math.pow(Math.abs(y), 5) + Math.pow(Math.abs(z), 5) + 1e-6, -0.2) * 0.9;
        out.x = x * q; out.y = y * q; out.z = z * q;
      } else if (shape === 3) {
        var d3 = Math.pow(Math.pow(Math.abs(x), 1.35) + Math.pow(Math.abs(y), 1.35) + Math.pow(Math.abs(z), 1.35) + 1e-6, -1 / 1.35) * 0.94;
        out.x = x * d3; out.y = y * d3; out.z = z * d3;
      } else {
        out.x = x * 0.97; out.y = y * 0.97; out.z = z * 0.97;
      }
    }
    function morphToken(t, ph) {
      shapeWeights(ph);
      var energy = 1 - Math.max(w[0], Math.max(w[1], Math.max(w[2], w[3])));
      var wob = 0.03 + 0.1 * energy;
      var arr = blobPos.array;
      for (var i = 0; i < blobBase.length; i += 3) {
        var x = blobBase[i], y = blobBase[i + 1], z = blobBase[i + 2];
        var px = 0, py = 0, pz = 0;
        if (w[0] > 0.001) { shapePoint(0, x, y, z, sp0); px += sp0.x * w[0]; py += sp0.y * w[0]; pz += sp0.z * w[0]; }
        if (w[1] > 0.001) { shapePoint(1, x, y, z, sp1); px += sp1.x * w[1]; py += sp1.y * w[1]; pz += sp1.z * w[1]; }
        if (w[2] > 0.001) { shapePoint(2, x, y, z, sp2); px += sp2.x * w[2]; py += sp2.y * w[2]; pz += sp2.z * w[2]; }
        if (w[3] > 0.001) { shapePoint(3, x, y, z, sp3); px += sp3.x * w[3]; py += sp3.y * w[3]; pz += sp3.z * w[3]; }
        var liquid = 1 + wob * (
          Math.sin(x * 4.3 + t * 3.2 + y * 2.1) * 0.55 +
          Math.sin(z * 4.8 - t * 2.6 + y * 1.7) * 0.45
        );
        arr[i] = px * liquid; arr[i + 1] = py * liquid; arr[i + 2] = pz * liquid;
      }
      blobPos.needsUpdate = true;
      blobGeo.computeVertexNormals();
    }

    var trail = [];
    for (var ti = 0; ti < 5; ti++) {
      var tr = glowSprite(0xe95b70, 0.3, true); tr.scale.set(0.14, 0.14, 1); group.add(tr); trail.push(tr);
    }
    var tp = [pStart, nodePos[0], nodePos[1], nodePos[2], pEnd];
    var tpOut = new THREE.Vector3(), trailPos = new THREE.Vector3();
    function travel(ph, out) {
      if (ph < 0.06) return out.copy(tp[0]);
      if (ph < 0.22) { var u1 = (ph - 0.06) / 0.16; out.lerpVectors(tp[0], tp[1], u1); out.y += Math.sin(Math.PI * u1) * 0.14; return out; }
      if (ph < 0.32) return out.copy(tp[1]);
      if (ph < 0.48) { var u2 = (ph - 0.32) / 0.16; out.lerpVectors(tp[1], tp[2], u2); out.y += Math.sin(Math.PI * u2) * 0.14; return out; }
      if (ph < 0.58) return out.copy(tp[2]);
      if (ph < 0.74) { var u3 = (ph - 0.58) / 0.16; out.lerpVectors(tp[2], tp[3], u3); out.y += Math.sin(Math.PI * u3) * 0.16; return out; }
      if (ph < 0.84) return out.copy(tp[3]);
      if (ph < 0.96) { var u4 = (ph - 0.84) / 0.12; out.lerpVectors(tp[3], tp[4], u4); out.y += Math.sin(Math.PI * u4) * 0.1; return out; }
      return out.copy(tp[4]);
    }

    var focusIdx = -1, focusUntil = 0, activeIdx = -1, active = 0;
    document.addEventListener('forpay:howfocus', function (e) {
      if (!e.detail || typeof e.detail.index !== 'number') return;
      focusIdx = e.detail.index; focusUntil = performance.now() * 0.001 + 7;
    });

    var baseY = 0;
    return {
      objects: compact ? 34 : 40,
      layout: function (info) {
        group.scale.setScalar((compact ? 1.86 : 1.8) * info.fit);
        baseY = compact ? 0.08 : 0.1;
        group.position.set(0, baseY, 0);
      },
      update: function (t, pointer, scroll) {
        var TT = 7.2, ph = (t / TT) % 1;
        var auto = ph < 0.32 ? 0 : (ph < 0.58 ? 1 : 2);
        var idx = (t < focusUntil && focusIdx >= 0) ? focusIdx : auto;
        if (idx !== activeIdx) {
          activeIdx = idx; active = idx;
          document.dispatchEvent(new CustomEvent('forpay:howstep', { detail: { index: idx } }));
        }

        group.position.y = baseY + Math.sin(t * 0.42) * 0.03 + scroll * 0.14;
        group.rotation.y = -0.06 + pointer.x * 0.07 + Math.sin(t * 0.2) * 0.035 + (active - 1) * 0.04;
        group.rotation.x = 0.03 - pointer.y * 0.05 + scroll * 0.02;
        group.rotation.z = Math.sin(t * 0.26) * 0.006;

        term.position.y = -0.63 + Math.sin(t * 0.8) * 0.015;
        term.rotation.y = -0.24 + Math.sin(t * 0.27) * 0.1 + pointer.x * 0.05;
        term.rotation.x = 0.01 - pointer.y * 0.025;
        term.rotation.z = Math.sin(t * 0.2) * 0.01;

        phone.position.y = -0.3 + Math.sin(t * 0.9 + 1.2) * 0.022;
        phone.rotation.y = 0.42 + Math.sin(t * 0.31 + 1.4) * 0.07 + pointer.x * 0.04;
        phone.rotation.x = -0.03 - pointer.y * 0.02;
        phone.rotation.z = 0.06 + Math.sin(t * 0.36) * 0.018;

        var scanY = -0.04 + Math.sin(t * 1.1) * 0.2;
        scan.position.y = scanY; scanLine.position.y = scanY;
        scanMat.opacity = 0.55 + 0.2 * Math.sin(t * 3.4);
        scanLineMat.opacity = 0.75 + 0.2 * Math.sin(t * 5.2);

        for (var fi = 0; fi < floats.length; fi++) {
          var d = floats[fi];
          d.m.position.y = d.y + Math.sin(t * 0.7 + d.ph) * d.amp;
          d.m.rotation.y = t * d.sp + d.ph;
          d.m.rotation.z = Math.sin(t * 0.4 + d.ph) * 0.2;
        }
        card.position.y = 0.86 + Math.sin(t * 0.62 + 0.9) * 0.055;
        card.rotation.y = 0.38 + Math.sin(t * 0.33) * 0.08;
        card.rotation.z = 0.18 + Math.sin(t * 0.45 + 1) * 0.03;
        for (var oi = 0; oi < orbs.length; oi++) {
          orbs[oi].m.position.y = orbs[oi].by + Math.sin(t * 0.75 + orbs[oi].ph) * 0.055;
        }

        halo.position.y = 0.3 + Math.sin(t * 0.6 + 0.7) * 0.05;
        halo.rotation.z = 0.22 + Math.sin(t * 0.34) * 0.25;
        halo.rotation.x = 1.08 + Math.sin(t * 0.27 + 1) * 0.14;
        for (var gi = 0; gi < gems.length; gi++) {
          var gm = gems[gi];
          gm.m.position.y = gm.y + Math.sin(t * 0.68 + gm.ph) * 0.06;
          gm.m.rotation.y = t * gm.sp + gm.ph;
          gm.m.rotation.x = t * gm.sp * 0.6 + gm.ph;
        }

        for (var nj = 0; nj < 3; nj++) {
          var no = nodeObjs[nj];
          var isA = nj === active;
          no.scale += ((isA ? 1.3 : 0.92) - no.scale) * 0.08;
          no.g.scale.setScalar(no.scale);
          var pp = ((t * 0.36) + nj * 0.33) % 1;
          var ps = 1 + pp * 1.9;
          no.pulse.scale.set(ps, ps, 1);
          no.pulseMat.opacity = (1 - pp) * 0.5 * (isA ? 1.2 : 0.6);
          no.ring.rotation.z = t * (isA ? 0.8 : 0.3) + nj;
          no.ring2.rotation.z = -t * 0.2 + nj;
          no.glow.material.opacity = (isA ? 0.72 : 0.34) + 0.1 * Math.sin(t * 2.4 + nj);
          no.num.material.opacity = isA ? 1 : 0;
        }
        tubeMat.opacity = 0.42 + 0.12 * Math.sin(t * 1.3);
        tubeHaloMat.opacity = 0.09 + 0.04 * Math.sin(t * 1.3 + 0.6);
        for (var bi = 0; bi < beads.length; bi++) {
          var bu = (t * 0.11 + beads[bi].off) % 1;
          curve.getPointAt(bu, tpOut);
          beads[bi].sp.position.copy(tpOut);
          var bs = 0.12 + 0.07 * Math.sin(Math.PI * bu);
          beads[bi].sp.scale.set(bs, bs, 1);
          beads[bi].sp.material.opacity = 0.2 + 0.35 * Math.sin(Math.PI * bu);
        }

        var tokenVisible = ph < 0.96;
        token.visible = tokenVisible;
        if (tokenVisible) {
          travel(ph, tpOut);
          token.position.copy(tpOut);
          var pop = ph < 0.06 ? 0.35 + 0.65 * (ph / 0.06) : (ph > 0.9 ? Math.max(0.05, 1 - (ph - 0.9) / 0.07) : 1);
          var squash = 1 + 0.08 * Math.sin(t * 3.1);
          token.scale.set(tokenR * pop * squash, tokenR * pop / squash, tokenR * pop * squash);
          token.rotation.y = t * 0.7;
          token.rotation.x = Math.sin(t * 0.5) * 0.2;
          tokenGlow.material.opacity = 0.45 + 0.14 * Math.sin(t * 3.1);
          morphToken(t, ph);
        }
        for (var tii = 0; tii < trail.length; tii++) {
          var tph = ph - (tii + 1) * 0.022;
          if (tph < 0.02 || tph > 0.95) { trail[tii].visible = false; continue; }
          trail[tii].visible = true;
          travel(tph, trailPos);
          trail[tii].position.copy(trailPos);
          var ts = 0.12 * (1 - tii / trail.length);
          trail[tii].scale.set(ts, ts, 1);
          trail[tii].material.opacity = 0.3 * (1 - tii / trail.length);
        }
      }
    };
  }

  /* ================= 4. CTA — paper plane + light trail + message bubbles ================= */
  function buildCta(ctx) {
    var root = ctx.root;
    var mGold = matGold(), mPearl = matPearl(), mChamp = matChampagne(), mCoral = matCoral();
    var planeMat = new THREE.MeshPhysicalMaterial({
      color: 0xb5122b, metalness: 0.9, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1,
      side: THREE.DoubleSide, flatShading: true, envMapIntensity: 1.4
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
      0, 0, 0.42, -0.34, 0.02, -0.26, 0.34, 0.02, -0.26,
      0, 0, 0.42, -0.34, 0.02, -0.26, 0, -0.15, -0.2,
      0, 0, 0.42, 0, -0.15, -0.2, 0.34, 0.02, -0.26
    ]), 3));
    geo.computeVertexNormals();
    var plane = new THREE.Mesh(geo, planeMat);
    plane.frustumCulled = false;
    root.add(plane);
    var planeGlow = glowSprite(0xfff4f5, 0.36, true); planeGlow.position.z = -0.1; planeGlow.scale.set(1.4, 1.4, 1); plane.add(planeGlow);

    var TRAIL = compact ? 26 : 44;
    var trailPos = new Float32Array(TRAIL * 3);
    var trailCol = new Float32Array(TRAIL * 3);
    var cNear = new THREE.Color(0xb5122b), cFar = new THREE.Color(0xfff4f5), tmpC = new THREE.Color();
    for (var k = 0; k < TRAIL; k++) {
      tmpC.copy(cNear).lerp(cFar, Math.pow(k / (TRAIL - 1), 0.7));
      trailCol[k * 3] = tmpC.r; trailCol[k * 3 + 1] = tmpC.g; trailCol[k * 3 + 2] = tmpC.b;
    }
    var trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3).setUsage(THREE.DynamicDrawUsage));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
    var trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false }));
    trail.frustumCulled = false;
    root.add(trail);

    var BEADS = compact ? 4 : 6;
    var beadGeo = new THREE.SphereGeometry(1, 10, 8);
    var beads = [];
    for (var bi = 0; bi < BEADS; bi++) {
      var bead = new THREE.Mesh(beadGeo, new THREE.MeshBasicMaterial({
        color: bi % 2 ? 0xfff4f5 : 0xb5122b, transparent: true, opacity: 0.62, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending
      }));
      root.add(bead);
      beads.push({ m: bead, off: 0.12 + bi * 0.12, size: (compact ? 0.075 : 0.09) * (1 - bi / (BEADS * 1.25)) });
    }

    function makeBubble() {
      var g = new THREE.Group();
      g.add(new THREE.Mesh(rounded(0.76, 0.52, 0.04, 0.13), mGold));
      var body = new THREE.Mesh(rounded(0.69, 0.45, 0.06, 0.11), mPearl); body.position.z = 0.02; g.add(body);
      var b1 = new THREE.Mesh(rounded(0.36, 0.05, 0.025, 0.025), mCoral); b1.position.set(-0.075, 0.06, 0.058); g.add(b1);
      var b2 = new THREE.Mesh(rounded(0.24, 0.045, 0.02, 0.02), mChamp); b2.position.set(-0.135, -0.07, 0.058); g.add(b2);
      var tail = new THREE.Mesh(rounded(0.16, 0.16, 0.045, 0.04), mPearl); tail.position.set(-0.22, -0.27, 0.01); tail.rotation.z = Math.PI / 4; g.add(tail);
      root.add(g);
      return g;
    }
    var bubbles = [
      { m: makeBubble(), nx: 0.95, cx: 0.86, ny: 0.26, rz: -0.12, ph: 0.4, bx: 0, by: 0 },
      { m: makeBubble(), nx: -0.95, cx: -0.86, ny: 0.34, rz: 0.14, ph: 2.2, bx: 0, by: 0 }
    ];

    var sw = { halfW: 5, halfH: 3 };
    var pA = new THREE.Vector3(), pB = new THREE.Vector3(), pC = new THREE.Vector3(), pT = new THREE.Vector3();
    function orbit(u, out, scroll) {
      return out.set(
        Math.sin(u) * sw.halfW * 0.83,
        Math.sin(u * 2 + 0.45) * sw.halfH * 0.52 + scroll * 0.35,
        0.45 + Math.cos(u) * 0.9
      );
    }

    return {
      objects: 3,
      layout: function (info) {
        sw.halfW = info.halfW; sw.halfH = info.halfH;
        plane.scale.setScalar(compact ? 0.86 : 1.16);
        bubbles.forEach(function (b) {
          var nx = compact ? b.cx : b.nx;
          b.bx = nx * info.halfW * 0.94;
          b.by = b.ny * info.halfH * 0.86;
          b.m.scale.setScalar((compact ? 0.68 : 0.86) * info.fit);
        });
      },
      update: function (t, pointer, scroll) {
        var u = t * 0.7;
        orbit(u, pA, scroll);
        plane.position.copy(pA);
        orbit(u + 0.03, pB, scroll);
        orbit(u - 0.03, pC, scroll);
        pT.copy(pB).sub(pC);
        plane.lookAt(pA.x + pT.x, pA.y + pT.y, pA.z + pT.z);
        plane.rotateZ(Math.sin(u * 2.0) * 0.38 + pointer.x * 0.12);
        planeGlow.material.opacity = 0.32 + 0.12 * Math.sin(t * 2.2);

        for (var k = 0; k < TRAIL; k++) {
          orbit(u - k * 0.055, pA, scroll);
          trailPos[k * 3] = pA.x; trailPos[k * 3 + 1] = pA.y; trailPos[k * 3 + 2] = pA.z;
        }
        trailGeo.attributes.position.needsUpdate = true;
        for (var bd = 0; bd < beads.length; bd++) {
          var bj = beads[bd];
          orbit(u - bj.off, pB, scroll);
          bj.m.position.copy(pB);
          var bs = bj.size * (0.8 + 0.25 * Math.sin(t * 3.1 - bd * 0.8));
          bj.m.scale.setScalar(bs);
          bj.m.material.opacity = 0.62 * (1 - bd / (BEADS + 0.6));
        }

        for (var i = 0; i < bubbles.length; i++) {
          var b = bubbles[i];
          b.m.position.set(
            b.bx + pointer.x * 0.14,
            b.by + Math.sin(t * 0.7 + b.ph) * 0.07 + scroll * 0.25,
            0.25 + Math.sin(t * 0.4 + b.ph) * 0.15
          );
          b.m.rotation.y = (b.nx > 0 ? -0.35 : 0.35) + Math.sin(t * 0.35 + b.ph) * 0.14;
          b.m.rotation.x = -pointer.y * 0.1;
          b.m.rotation.z = b.rz + Math.sin(t * 0.5 + b.ph) * 0.045;
        }
      }
    };
  }

  /* ================= 5. FOOTER — payment-network constellation ================= */
  function buildFooter(ctx) {
    var root = ctx.root;
    var mGold = matGold(), mCoral = matEmissive(0xb5122b, 1.3), mPearl = matPearl();
    var N = compact ? 10 : 15;
    var sphGeo = new THREE.SphereGeometry(1, compact ? 14 : 20, compact ? 10 : 14);
    var nodes = [];
    for (var i = 0; i < N; i++) {
      var mesh = new THREE.Mesh(sphGeo, i % 4 === 2 ? mCoral : (i % 3 === 0 ? mGold : mPearl));
      mesh.frustumCulled = false;
      root.add(mesh);
      nodes.push({
        m: mesh,
        nx: -0.96 + (1.92 * i) / (N - 1),
        ny: Math.sin(i * 1.55) * 0.34 + (i % 2 ? 0.12 : -0.12),
        nz: -0.4 + Math.sin(i * 0.9) * 0.8,
        ph: i * 0.7, bx: 0, by: 0, rad: 0.15
      });
    }
    var links = [];
    for (i = 0; i < N - 1; i++) links.push([i, i + 1]);
    for (i = 0; i < N - 3; i += 2) links.push([i, i + 3]);
    var linkPos = new Float32Array(links.length * 2 * 3);
    var linkGeo = new THREE.BufferGeometry();
    linkGeo.setAttribute('position', new THREE.BufferAttribute(linkPos, 3).setUsage(THREE.DynamicDrawUsage));
    var lines = new THREE.LineSegments(linkGeo, new THREE.LineBasicMaterial({ color: 0x5daec7, transparent: true, opacity: 0.52 }));
    lines.frustumCulled = false;
    root.add(lines);

    var pulses = [];
    for (var p = 0; p < 2; p++) {
      var sp = glowSprite(0x75dce1, 0.85, true);
      sp.scale.set(1.0, 1.0, 1);
      root.add(sp);
      pulses.push({ sp: sp, off: p * 0.5 });
    }
    var cur = new Float32Array(N * 3);
    return {
      objects: N,
      layout: function (info) {
        var rad = Math.max(0.065, info.halfH * 0.055);
        for (var j = 0; j < N; j++) {
          var n = nodes[j];
          n.bx = n.nx * info.halfW * 0.93;
          n.by = n.ny * info.halfH * 0.86;
          n.rad = rad * (j % 4 === 2 ? 1.18 : (j % 3 === 0 ? 1.0 : 0.78)) * (compact ? 0.95 : 1);
        }
      },
      update: function (t, pointer, scroll) {
        for (var j = 0; j < N; j++) {
          var n = nodes[j];
          var x = n.bx + pointer.x * 0.22;
          var y = n.by + Math.sin(t * 0.7 + n.ph) * 0.05 + scroll * 0.14 - pointer.y * 0.1;
          var z = n.nz + Math.sin(t * 0.5 + n.ph * 1.3) * 0.12;
          n.m.position.set(x, y, z);
          n.m.scale.setScalar(n.rad * (1 + 0.16 * Math.sin(t * 1.4 + n.ph * 2)));
          cur[j * 3] = x; cur[j * 3 + 1] = y; cur[j * 3 + 2] = z;
        }
        for (var l = 0; l < links.length; l++) {
          var a = links[l][0], b = links[l][1];
          linkPos[l * 6] = cur[a * 3]; linkPos[l * 6 + 1] = cur[a * 3 + 1]; linkPos[l * 6 + 2] = cur[a * 3 + 2];
          linkPos[l * 6 + 3] = cur[b * 3]; linkPos[l * 6 + 4] = cur[b * 3 + 1]; linkPos[l * 6 + 5] = cur[b * 3 + 2];
        }
        linkGeo.attributes.position.needsUpdate = true;
        for (var q = 0; q < pulses.length; q++) {
          var pulse = pulses[q];
          var pp = (t * 0.16 + pulse.off) % 1;
          var idx = pp * (N - 1);
          var i0 = Math.floor(idx), i1 = Math.min(N - 1, i0 + 1), f = idx - i0;
          pulse.sp.position.set(
            cur[i0 * 3] + (cur[i1 * 3] - cur[i0 * 3]) * f,
            cur[i0 * 3 + 1] + (cur[i1 * 3 + 1] - cur[i0 * 3 + 1]) * f + 0.03,
            cur[i0 * 3 + 2] + (cur[i1 * 3 + 2] - cur[i0 * 3 + 2]) * f + 0.12
          );
          var ps = (compact ? 0.7 : 0.86) * (0.8 + 0.3 * Math.sin(Math.PI * pp));
          pulse.sp.scale.set(ps, ps, 1);
          pulse.sp.material.opacity = 0.45 + 0.35 * Math.sin(Math.PI * pp);
        }
      }
    };
  }
  /* ---------------- engine ---------------- */
  var BUILDERS = { payments: buildQR, devices: buildDevices, how: buildSteps, cta: buildCta, footer: buildFooter };

  function createScene(canvas) {
    var name = canvas.getAttribute('data-bg3d');
    var builder = BUILDERS[name];
    var host = canvas.parentElement;
    if (!builder || !host) return null;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !compact, powerPreference: 'high-performance' });
    } catch (e) { return null; }
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x131315, 22, 46);
    var camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 120);
    camera.position.set(0, 0.1, CAM_Z);
    camera.lookAt(0, 0, 0);

    var envSrc = new THREE.CanvasTexture(ENV);
    envSrc.mapping = THREE.EquirectangularReflectionMapping;
    envSrc.colorSpace = THREE.SRGBColorSpace;
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envRT = pmrem.fromEquirectangular(envSrc);
    scene.environment = envRT.texture;
    envSrc.dispose(); pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xf7f7f8, 0x373133, 1.25));
    var keyLight = new THREE.DirectionalLight(0xffffff, 2.35); keyLight.position.set(5, 7, 6); scene.add(keyLight);
    var rim = new THREE.DirectionalLight(0xf3bac2, 1.4); rim.position.set(-5, 4, -3); scene.add(rim);
    var warm = new THREE.PointLight(0xb5122b, 26, 26, 2); warm.position.set(3.4, 2.4, 4.5); scene.add(warm);

    var root = new THREE.Group();
    scene.add(root);
    var built = builder({ root: root, compact: compact });

    var state = {
      name: name, canvas: canvas, host: host, renderer: renderer, scene: scene, camera: camera,
      built: built, objects: built.objects || 0, envRT: envRT, active: false, shown: false,
      width: 0, height: 0, halfW: 1, halfH: HALF_H, scroll: 0, scrollInit: false
    };

    function resize() {
      var w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      state.width = w; state.height = h;
      var aspect = w / h;
      camera.aspect = aspect; camera.updateProjectionMatrix();
      var budget = compact ? 1500000 : 2300000;
      var dpr = Math.max(0.8, Math.min(compact ? 1.25 : 1.5, Math.sqrt(budget / (w * h))));
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      var halfH = HALF_H, halfW = halfH * aspect;
      state.halfW = halfW; state.halfH = halfH;
      var fit = Math.min(1, Math.max(compact ? 0.5 : 0.62, aspect / 1.25));
      built.layout({ w: w, h: h, halfW: halfW, halfH: halfH, aspect: aspect, fit: fit, compact: compact });
    }
    state.resize = resize;
    return state;
  }

  shared();

  var scenes = [], byCanvas = new Map();
  var pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  var raf = 0, running = false, last = 0;

  window.addEventListener('pointermove', function (e) {
    pointer.tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    pointer.ty = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
  }, { passive: true });
  window.addEventListener('pointerleave', function () { pointer.tx = 0; pointer.ty = 0; }, { passive: true });

  function frame(now) {
    if (document.hidden) { running = false; return; }
    var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    var ease = 1 - Math.pow(0.001, dt);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;
    var t = now * 0.001, any = false;
    for (var i = 0; i < scenes.length; i++) {
      var sc = scenes[i];
      if (!sc.active) continue;
      any = true;
      var rect = sc.canvas.getBoundingClientRect();
      var p = (window.innerHeight - rect.top) / (window.innerHeight + Math.max(1, rect.height));
      p = Math.max(0, Math.min(1, p));
      var scrollTarget = (p - 0.5) * 2;
      if (!sc.scrollInit) { sc.scroll = scrollTarget; sc.scrollInit = true; }
      sc.scroll += (scrollTarget - sc.scroll) * (1 - Math.pow(0.004, dt));
      sc.camera.position.x = pointer.x * 0.36;
      sc.camera.position.y = 0.1 - pointer.y * 0.24;
      sc.camera.lookAt(0, 0, 0);
      sc.built.update(t, pointer, sc.scroll);
      sc.renderer.render(sc.scene, sc.camera);
      if (!sc.shown) { sc.shown = true; sc.host.classList.add('has-bg3d'); }
    }
    if (any) raf = requestAnimationFrame(frame); else running = false;
  }

  function startLoop() {
    if (running) return;
    if (!scenes.some(function (s) { return s.active; })) return;
    running = true; last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  var visObs = null;
  function initScene(canvas) {
    if (byCanvas.has(canvas)) return;
    var sc = null;
    try { sc = createScene(canvas); } catch (e) { sc = null; }
    if (!sc) { canvas.style.display = 'none'; return; }
    scenes.push(sc); byCanvas.set(canvas, sc);
    if (!visObs && typeof IntersectionObserver !== 'undefined') {
      visObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var s = byCanvas.get(en.target);
          if (!s) return;
          s.active = en.isIntersecting && !document.hidden;
          if (s.active) { s.resize(); startLoop(); }
        });
      }, { threshold: 0.01 });
    }
    if (visObs) visObs.observe(canvas);
    else { sc.active = true; sc.resize(); startLoop(); }
    if (scenes.length === 1) {
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) { running = false; if (raf) cancelAnimationFrame(raf); }
        else {
          scenes.forEach(function (s) {
            var r = s.canvas.getBoundingClientRect();
            s.active = r.bottom > 0 && r.top < window.innerHeight;
          });
          startLoop();
        }
      });
    }
  }

  if (typeof IntersectionObserver !== 'undefined') {
    var lazy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { lazy.unobserve(en.target); initScene(en.target); }
      });
    }, { rootMargin: '650px 0px' });
    nodes.forEach(function (c) { lazy.observe(c); });
  } else nodes.forEach(initScene);

  window.__bg3d = {
    get scenes() {
      return scenes.map(function (s) {
        return { name: s.name, active: s.active, objects: s.objects, ribbons: 0, size: [s.width, s.height] };
      });
    }
  };
})();
