/**
 * BELLIS PERENNIS - PROCEDURAL 3D DAISY SIMULATION
 *
 * Features:
 * - Procedural 3D Daisy (Bellis Perennis) arrangement centered in viewport.
 * - Synchronized, same-type daisies with crisp white ray petals and domed golden-yellow discs.
 * - Parametric petal geometry with organic opening, breathing, and unfolding animations.
 * - Procedural canvas textures for white/ivory petals with delicate veins and bumpy golden disc florets.
 * - Full 360-degree smooth rotation (auto-spin + drag/touch + zoom).
 * - Ambient living sway, floating golden-white pollen spores, and 2D falling petals/sparkles.
 * - Web Audio music box synthesizer + audio player.
 */

(function () {
  'use strict';

  // --- Configuration & Global State ---
  let scene, camera, renderer, clock;
  let flowerGroup, mainStemMesh;
  const daisies = [];
  const pedicelMeshes = [];
  let leavesGroup;
  let sporeParticles, sporeGeo;
  const SPORE_COUNT = 460;

  // Interaction State (360° free horizontal spin)
  let isDragging = false;
  let previousMousePosition = { x: 0, y: 0 };
  let targetRotation = { x: 0.22, y: 0.0 };
  let currentRotation = { x: 0.22, y: 0.0 };
  let targetZoom = 14.0;
  let currentZoom = 14.0;
  let isAutoRotating = true;

  // Synchronized White & Yellow Daisy Palettes
  const DAISY_TONES = {
    classicGold: {
      name: 'Classic Ivory & Gold',
      petalTop: '#ffffff',
      petalMid: '#fffdf7',
      petalBase: '#fff3c4',
      petalShadow: 'rgba(235, 224, 195, 0.35)',
      veinColor: 'rgba(215, 190, 130, 0.14)',
      discCenter: '#ffe082',
      discMid: '#ffc107',
      discEdge: '#ff8f00',
      floretDot: '#e65100',
      floretHighlight: '#fff8e1'
    },
    sunlitHoney: {
      name: 'Sunlit Honey & Snow',
      petalTop: '#ffffff',
      petalMid: '#fffaf0',
      petalBase: '#ffe89e',
      petalShadow: 'rgba(240, 210, 140, 0.32)',
      veinColor: 'rgba(210, 165, 60, 0.16)',
      discCenter: '#ffd54f',
      discMid: '#ffa000',
      discEdge: '#ef6c00',
      floretDot: '#bf360c',
      floretHighlight: '#fffde7'
    },
    moonlitLemon: {
      name: 'Moonlit White & Lemon',
      petalTop: '#ffffff',
      petalMid: '#f9fffb',
      petalBase: '#fff59d',
      petalShadow: 'rgba(200, 220, 205, 0.28)',
      veinColor: 'rgba(150, 185, 130, 0.15)',
      discCenter: '#fff59d',
      discMid: '#ffca28',
      discEdge: '#f57f17',
      floretDot: '#e65100',
      floretHighlight: '#ffffff'
    }
  };
  const toneKeys = Object.keys(DAISY_TONES);
  let currentToneIndex = 0;

  // Audio State
  let audioCtx = null;
  let isMusicPlaying = false;
  let synthInterval = null;
  let synthStep = 0;

  // -------------------------------------------------------------
  // 1. Procedural Texture Synthesizer (White Petals & Golden Disc)
  // -------------------------------------------------------------
  function generateDaisyPetalTexture(toneKey) {
    const tone = DAISY_TONES[toneKey] || DAISY_TONES.classicGold;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Vertical gradient from golden-ivory base (bottom u=0 -> y=1024) to pure white tip (top u=1 -> y=0)
    const grad = ctx.createLinearGradient(0, 1024, 0, 0);
    grad.addColorStop(0.0, tone.petalBase);
    grad.addColorStop(0.28, tone.petalMid);
    grad.addColorStop(1.0, tone.petalTop);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1024);

    // Subtle lateral shading for rounded petal volume
    const sideGrad = ctx.createLinearGradient(0, 0, 512, 0);
    sideGrad.addColorStop(0.0, tone.petalShadow);
    sideGrad.addColorStop(0.25, 'rgba(255,255,255,0)');
    sideGrad.addColorStop(0.75, 'rgba(255,255,255,0)');
    sideGrad.addColorStop(1.0, tone.petalShadow);
    ctx.fillStyle = sideGrad;
    ctx.fillRect(0, 0, 512, 1024);

    // Delicate longitudinal veins
    ctx.strokeStyle = tone.veinColor;
    ctx.lineWidth = 1.5;
    for (let v = -4; v <= 4; v++) {
      ctx.beginPath();
      const startX = 256 + v * 18;
      ctx.moveTo(startX, 1024);
      ctx.quadraticCurveTo(256 + v * 28, 520, 256 + v * 12, 60);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    return texture;
  }

  function generatePetalBumpTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 512);

    ctx.strokeStyle = '#686868';
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(128 + i * 14, 512);
      ctx.lineTo(128 + i * 10, 20);
      ctx.stroke();
    }

    return new THREE.CanvasTexture(canvas);
  }

  function generateGoldenDiscTexture(toneKey) {
    const tone = DAISY_TONES[toneKey] || DAISY_TONES.classicGold;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const radGrad = ctx.createRadialGradient(256, 256, 15, 256, 256, 256);
    radGrad.addColorStop(0.0, tone.discCenter);
    radGrad.addColorStop(0.65, tone.discMid);
    radGrad.addColorStop(1.0, tone.discEdge);
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Phyllotaxis / spiral golden floret texture
    const totalFlorets = 360;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 1; i <= totalFlorets; i++) {
      const r = Math.sqrt(i / totalFlorets) * 238;
      const theta = i * goldenAngle;
      const x = 256 + Math.cos(theta) * r;
      const y = 256 + Math.sin(theta) * r;
      const dotR = 3.2 + (r / 245) * 2.2;

      ctx.beginPath();
      ctx.arc(x, y, dotR, 0, Math.PI * 2);
      ctx.fillStyle = tone.floretDot;
      ctx.globalAlpha = 0.45;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x - dotR * 0.25, y - dotR * 0.25, dotR * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = tone.floretHighlight;
      ctx.globalAlpha = 0.72;
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    return new THREE.CanvasTexture(canvas);
  }

  function generateDiscBumpTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#606060';
    ctx.fillRect(0, 0, 256, 256);

    const total = 220;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 1; i <= total; i++) {
      const r = Math.sqrt(i / total) * 118;
      const theta = i * goldenAngle;
      const x = 128 + Math.cos(theta) * r;
      const y = 128 + Math.sin(theta) * r;

      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    return new THREE.CanvasTexture(canvas);
  }

  // -------------------------------------------------------------
  // 2. Parametric Daisy Ray Petal Geometry
  // -------------------------------------------------------------
  function createDaisyPetalGeometry(layerIndex, bloom, flutterPhase) {
    const geo = new THREE.BufferGeometry();
    const uSegs = 24;
    const vSegs = 12;

    const positions = [];
    const uvs = [];
    const indices = [];

    const length = layerIndex === 0 ? 2.45 : 2.22;
    const maxW = layerIndex === 0 ? 0.36 : 0.32;

    // bloom = 0 means upright/closed bud-like; bloom = 1 means open daisy petal
    const openAngle = THREE.MathUtils.lerp(1.38, 0.16, bloom);
    const curlAmount = THREE.MathUtils.lerp(0.12, 0.42, bloom);

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      // Narrower near base, fuller toward rounded tip
      const widthProfile = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.78)), 0.52);
      const w = maxW * widthProfile + (u === 0 ? 0.04 : 0);

      // Radial outward spread & vertical lift
      const rDist = length * u * Math.cos(openAngle * (1 - 0.35 * u));
      const yLift = length * u * Math.sin(openAngle) - curlAmount * Math.pow(u, 2.2);

      // Subtle synchronized animation wave along petal
      const animWave = Math.sin(flutterPhase + u * 3.2) * 0.045 * u * bloom;

      for (let j = 0; j <= vSegs; j++) {
        const vNorm = (j / vSegs) * 2 - 1; // -1 .. +1 across width
        const xPos = vNorm * w;

        // Slight trough/cupping across width
        const cupY = -0.045 * (1 - vNorm * vNorm) * Math.sin(Math.PI * u);
        const cupZ = 0.03 * (vNorm * vNorm) * Math.sin(Math.PI * u);

        positions.push(xPos, yLift + cupY + animWave, rDist + cupZ);
        uvs.push((vNorm + 1) * 0.5, 1 - u);
      }
    }

    for (let i = 0; i < uSegs; i++) {
      for (let j = 0; j < vSegs; j++) {
        const a = i * (vSegs + 1) + j;
        const b = (i + 1) * (vSegs + 1) + j;
        const c = (i + 1) * (vSegs + 1) + (j + 1);
        const d = i * (vSegs + 1) + (j + 1);

        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    return geo;
  }

  // -------------------------------------------------------------
  // 3. Complete Synchronized Bellis Perennis Daisy Builder
  // -------------------------------------------------------------
  function buildDaisyFlower(toneKey) {
    const daisyRoot = new THREE.Group();
    const petalTexture = generateDaisyPetalTexture(toneKey);
    const bumpTexture = generatePetalBumpTexture();
    const discTexture = generateGoldenDiscTexture(toneKey);
    const discBump = generateDiscBumpTexture();

    const petalMat = new THREE.MeshStandardMaterial({
      map: petalTexture,
      bumpMap: bumpTexture,
      bumpScale: 0.025,
      roughness: 0.36,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    const discMat = new THREE.MeshStandardMaterial({
      map: discTexture,
      bumpMap: discBump,
      bumpScale: 0.06,
      roughness: 0.58,
      metalness: 0.05
    });

    const petalEntries = [];

    // Two staggered concentric rings of crisp white petals (20 outer + 18 inner)
    const ringConfigs = [
      { count: 20, layer: 0, yOffset: 0.0, radiusStart: 0.68, phaseOffset: 0.0 },
      { count: 18, layer: 1, yOffset: 0.055, radiusStart: 0.64, phaseOffset: 0.4 }
    ];

    ringConfigs.forEach(ring => {
      for (let i = 0; i < ring.count; i++) {
        const angle = (i / ring.count) * Math.PI * 2 + ring.phaseOffset;
        const geo = createDaisyPetalGeometry(ring.layer, 1.0, 0);
        const mesh = new THREE.Mesh(geo, petalMat);

        const pivot = new THREE.Group();
        pivot.rotation.y = angle;
        pivot.position.set(
          Math.cos(angle) * ring.radiusStart * 0.12,
          ring.yOffset,
          Math.sin(angle) * ring.radiusStart * 0.12
        );

        pivot.add(mesh);
        daisyRoot.add(pivot);

        petalEntries.push({
          mesh,
          pivot,
          layer: ring.layer,
          index: i,
          baseAngle: angle
        });
      }
    });

    // Domed Golden-Yellow Center Disc
    const discGeo = new THREE.SphereGeometry(0.82, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52);
    discGeo.scale(1.0, 0.52, 1.0);
    const discMesh = new THREE.Mesh(discGeo, discMat);
    discMesh.position.y = 0.05;
    daisyRoot.add(discMesh);

    // Green Receptacle / Calyx underneath
    const calyxGeo = new THREE.ConeGeometry(0.86, 0.36, 24);
    const calyxMat = new THREE.MeshStandardMaterial({
      color: 0x366920,
      roughness: 0.45,
      metalness: 0.02
    });
    const calyxMesh = new THREE.Mesh(calyxGeo, calyxMat);
    calyxMesh.rotation.x = Math.PI;
    calyxMesh.position.y = -0.14;
    daisyRoot.add(calyxMesh);

    return {
      group: daisyRoot,
      discMesh: discMesh,
      petalEntries: petalEntries,
      petal
