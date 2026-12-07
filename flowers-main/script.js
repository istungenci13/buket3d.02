/**
 * BELLIS PERENNIS - PROCEDURAL 3D DAISY SIMULATION (v2 - TRUE RADIAL DAISY)
 * - 100% Daisy (Bellis perennis) blooms with prominent domed golden-yellow center disc
 * - Dense radiating white ray florets arranged in 3 overlapping 3D rings
 * - Synchronized opening, breathing, petal wave, and 360-degree rotation
 */

(function () {
  'use strict';

  let scene, camera, renderer, clock;
  let flowerGroup, mainStemMesh;
  const daisies = [];
  const pedicelMeshes = [];
  let leavesGroup;
  let sporeParticles, sporeGeo;
  const SPORE_COUNT = 460;

  // 360° Rotation & Camera State
  let isDragging = false;
  let previousMousePosition = { x: 0, y: 0 };
  let targetRotation = { x: 0.42, y: 0.0 };
  let currentRotation = { x: 0.42, y: 0.0 };
  let targetZoom = 13.5;
  let currentZoom = 13.5;
  let isAutoRotating = true;

  // Synchronized White & Golden-Yellow Palettes
  const DAISY_TONES = {
    classicGold: {
      name: 'Classic Ivory & Gold',
      petalTop: '#ffffff',
      petalMid: '#fffef9',
      petalBase: '#fff1b8',
      petalShadow: 'rgba(225, 212, 178, 0.28)',
      veinColor: 'rgba(210, 185, 120, 0.12)',
      discCenter: '#ffe57f',
      discMid: '#ffc107',
      discEdge: '#ff8f00',
      floretDot: '#d84315',
      floretHighlight: '#fffde7'
    },
    sunlitHoney: {
      name: 'Sunlit Honey & Snow',
      petalTop: '#ffffff',
      petalMid: '#fffaf0',
      petalBase: '#ffe082',
      petalShadow: 'rgba(235, 205, 130, 0.26)',
      veinColor: 'rgba(205, 155, 45, 0.14)',
      discCenter: '#ffd54f',
      discMid: '#ffa000',
      discEdge: '#e65100',
      floretDot: '#bf360c',
      floretHighlight: '#ffffff'
    },
    moonlitLemon: {
      name: 'Moonlit White & Lemon',
      petalTop: '#ffffff',
      petalMid: '#f8fff9',
      petalBase: '#fff59d',
      petalShadow: 'rgba(195, 215, 200, 0.25)',
      veinColor: 'rgba(140, 180, 120, 0.13)',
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
  // 1. Procedural Textures (White Ray Petals & Bumpy Golden Disc)
  // -------------------------------------------------------------
  function generateDaisyPetalTexture(toneKey) {
    const tone = DAISY_TONES[toneKey] || DAISY_TONES.classicGold;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // u=0 (base near yellow disc) is at y=1024; u=1 (white rounded tip) is at y=0
    const grad = ctx.createLinearGradient(0, 1024, 0, 0);
    grad.addColorStop(0.0, tone.petalBase);
    grad.addColorStop(0.22, tone.petalMid);
    grad.addColorStop(1.0, tone.petalTop);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1024);

    const sideGrad = ctx.createLinearGradient(0, 0, 512, 0);
    sideGrad.addColorStop(0.0, tone.petalShadow);
    sideGrad.addColorStop(0.25, 'rgba(255,255,255,0)');
    sideGrad.addColorStop(0.75, 'rgba(255,255,255,0)');
    sideGrad.addColorStop(1.0, tone.petalShadow);
    ctx.fillStyle = sideGrad;
    ctx.fillRect(0, 0, 512, 1024);

    ctx.strokeStyle = tone.veinColor;
    ctx.lineWidth = 1.4;
    for (let v = -3; v <= 3; v++) {
      ctx.beginPath();
      const sx = 256 + v * 20;
      ctx.moveTo(sx, 1024);
      ctx.quadraticCurveTo(256 + v * 26, 520, 256 + v * 10, 80);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    return texture;
  }

  function generateGoldenDiscTexture(toneKey) {
    const tone = DAISY_TONES[toneKey] || DAISY_TONES.classicGold;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const radGrad = ctx.createRadialGradient(256, 256, 10, 256, 256, 256);
    radGrad.addColorStop(0.0, tone.discCenter);
    radGrad.addColorStop(0.62, tone.discMid);
    radGrad.addColorStop(1.0, tone.discEdge);
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, 512, 512);

    const totalFlorets = 420;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 1; i <= totalFlorets; i++) {
      const r = Math.sqrt(i / totalFlorets) * 240;
      const theta = i * goldenAngle;
      const x = 256 + Math.cos(theta) * r;
      const y = 256 + Math.sin(theta) * r;
      const dotR = 3.0 + (r / 245) * 2.2;

      ctx.beginPath();
      ctx.arc(x, y, dotR, 0, Math.PI * 2);
      ctx.fillStyle = tone.floretDot;
      ctx.globalAlpha = 0.48;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x - dotR * 0.25, y - dotR * 0.25, dotR * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = tone.floretHighlight;
      ctx.globalAlpha = 0.78;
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

    ctx.fillStyle = '#585858';
    ctx.fillRect(0, 0, 256, 256);

    const total = 260;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 1; i <= total; i++) {
      const r = Math.sqrt(i / total) * 118;
      const theta = i * goldenAngle;
      const x = 128 + Math.cos(theta) * r;
      const y = 128 + Math.sin(theta) * r;

      ctx.beginPath();
      ctx.arc(x, y, 3.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    return new THREE.CanvasTexture(canvas);
  }

  // -------------------------------------------------------------
  // 2. Daisy Ray Petal Geometry (Extends along +Z from disc edge)
  // -------------------------------------------------------------
  function createDaisyPetalGeometry(ringIndex, bloom, wavePhase) {
    const geo = new THREE.BufferGeometry();
    const uSegs = 20;
    const vSegs = 10;

    const positions = [];
    const uvs = [];
    const indices = [];

    // Distinct daisy petal lengths & widths across 3 rings
    const length = ringIndex === 0 ? 2.15 : ringIndex === 1 ? 1.95 : 1.72;
    const maxW = ringIndex === 0 ? 0.34 : ringIndex === 1 ? 0.31 : 0.28;

    // bloom=0: petals folded upward like a closed daisy bud
    // bloom=1: petals spread outward horizontally/slightly upward like a classic daisy
    const liftAngle = THREE.MathUtils.lerp(1.35, 0.14 + ringIndex * 0.08, bloom);
    const tipDrop = THREE.MathUtils.lerp(0.05, 0.24, bloom);

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs; // 0 at base, 1 at rounded tip
      const widthShape = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.48);
      const w = maxW * widthShape + (u === 0 ? 0.05 : 0);

      // +Z is radially outward from center
      const zOut = length * u * Math.cos(liftAngle * (1 - 0.25 * u));
      const yUp = length * u * Math.sin(liftAngle) - tipDrop * Math.pow(u, 2.1);

      // Synchronized gentle ripple
      const ripple = Math.sin(wavePhase + u * 2.8) * 0.035 * u * bloom;

      for (let j = 0; j <= vSegs; j++) {
        const vNorm = (j / vSegs) * 2 - 1; // -1 .. +1
        const xPos = vNorm * w;
        const archY = -0.03 * (1 - vNorm * vNorm) * Math.sin(Math.PI * u);

        positions.push(xPos, yUp + archY + ripple, zOut);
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
  // 3. Complete Daisy Flower Builder (360° Radial White + Yellow)
  // -------------------------------------------------------------
  function buildDaisyFlower(toneKey) {
    const daisyRoot = new THREE.Group();
    const petalTexture = generateDaisyPetalTexture(toneKey);
    const discTexture = generateGoldenDiscTexture(toneKey);
    const discBump = generateDiscBumpTexture();

    const petalMat = new THREE.MeshStandardMaterial({
      map: petalTexture,
      roughness: 0.34,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    const discMat = new THREE.MeshStandardMaterial({
      map: discTexture,
      bumpMap: discBump,
      bumpScale: 0.07,
      roughness: 0.55,
      metalness: 0.05
    });

    const petalEntries = [];

    // 3 concentric rings of crisp white petals around the golden center
    const rings = [
      { count: 22, ringIndex: 0, radius: 0.66, yOff: 0.0, rotOffset: 0.0 },
      { count: 20, ringIndex: 1, radius: 0.62, yOff: 0.05, rotOffset: 0.16 },
      { count: 16, ringIndex: 2, radius: 0.56, yOff: 0.1, rotOffset: 0.32 }
    ];

    rings.forEach(ring => {
      for (let i = 0; i < ring.count; i++) {
        const angle = (i / ring.count) * Math.PI * 2 + ring.rotOffset;
        const geo = createDaisyPetalGeometry(ring.ringIndex, 1.0, 0);
        const mesh = new THREE.Mesh(geo, petalMat);
