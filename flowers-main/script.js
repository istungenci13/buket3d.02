/**
 * BELLIS PERENNIS - PROCEDURAL 3D DAISY SIMULATION (CENTERED & SMOOTH)
 */

(function () {
  'use strict';

  let scene, camera, renderer, clock;
  let flowerGroup, mainStemMesh;
  const daisies = [];
  let leavesGroup;
  let sporeParticles, sporeGeo;
  const SPORE_COUNT = 420;

  // 360° Rotation & Camera State (Centered view)
  let isDragging = false;
  let previousMousePosition = { x: 0, y: 0 };
  let targetRotation = { x: 0.52, y: 0.0 };
  let currentRotation = { x: 0.52, y: 0.0 };
  let targetZoom = 12.5;
  let currentZoom = 12.5;
  let isAutoRotating = true;

  const DAISY_TONES = {
    classicGold: {
      petalTop: '#ffffff',
      petalMid: '#fffef9',
      petalBase: '#fff1b8',
      petalShadow: 'rgba(225, 212, 178, 0.25)',
      veinColor: 'rgba(210, 185, 120, 0.12)',
      discCenter: '#ffe57f',
      discMid: '#ffc107',
      discEdge: '#ff8f00',
      floretDot: '#d84315',
      floretHighlight: '#fffde7'
    },
    sunlitHoney: {
      petalTop: '#ffffff',
      petalMid: '#fffaf0',
      petalBase: '#ffe082',
      petalShadow: 'rgba(235, 205, 130, 0.24)',
      veinColor: 'rgba(205, 155, 45, 0.14)',
      discCenter: '#ffd54f',
      discMid: '#ffa000',
      discEdge: '#e65100',
      floretDot: '#bf360c',
      floretHighlight: '#ffffff'
    },
    moonlitLemon: {
      petalTop: '#ffffff',
      petalMid: '#f8fff9',
      petalBase: '#fff59d',
      petalShadow: 'rgba(195, 215, 200, 0.22)',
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

  let audioCtx = null;
  let isMusicPlaying = false;
  let synthInterval = null;
  let synthStep = 0;

  // -------------------------------------------------------------
  // 1. Procedural Textures
  // -------------------------------------------------------------
  function generateDaisyPetalTexture(toneKey) {
    const tone = DAISY_TONES[toneKey] || DAISY_TONES.classicGold;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 512, 0, 0);
    grad.addColorStop(0.0, tone.petalBase);
    grad.addColorStop(0.24, tone.petalMid);
    grad.addColorStop(1.0, tone.petalTop);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    const sideGrad = ctx.createLinearGradient(0, 0, 256, 0);
    sideGrad.addColorStop(0.0, tone.petalShadow);
    sideGrad.addColorStop(0.25, 'rgba(255,255,255,0)');
    sideGrad.addColorStop(0.75, 'rgba(255,255,255,0)');
    sideGrad.addColorStop(1.0, tone.petalShadow);
    ctx.fillStyle = sideGrad;
    ctx.fillRect(0, 0, 256, 512);

    ctx.strokeStyle = tone.veinColor;
    ctx.lineWidth = 1.2;
    for (let v = -2; v <= 2; v++) {
      ctx.beginPath();
      ctx.moveTo(128 + v * 10, 512);
      ctx.quadraticCurveTo(128 + v * 14, 260, 128 + v * 6, 40);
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

    const totalFlorets = 380;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 1; i <= totalFlorets; i++) {
      const r = Math.sqrt(i / totalFlorets) * 240;
      const theta = i * goldenAngle;
      const x = 256 + Math.cos(theta) * r;
      const y = 256 + Math.sin(theta) * r;
      const dotR = 3.0 + (r / 245) * 2.1;

      ctx.beginPath();
      ctx.arc(x, y, dotR, 0, Math.PI * 2);
      ctx.fillStyle = tone.floretDot;
      ctx.globalAlpha = 0.46;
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

    const total = 240;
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
  // 2. Daisy Ray Petal Geometry (Created once per ring for high FPS)
  // -------------------------------------------------------------
  function createDaisyPetalGeometry(ringIndex) {
    const geo = new THREE.BufferGeometry();
    const uSegs = 16;
    const vSegs = 8;

    const positions = [];
    const uvs = [];
    const indices = [];

    const length = ringIndex === 0 ? 2.1 : ringIndex === 1 ? 1.9 : 1.7;
    const maxW = ringIndex === 0 ? 0.34 : ringIndex === 1 ? 0.31 : 0.28;

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const widthShape = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.48);
      const w = maxW * widthShape + (u === 0 ? 0.05 : 0);

      // Local +Z is outward from center disc, +Y is slight upward/arch curve
      const zOut = length * u;
      const yUp = length * u * (0.14 + ringIndex * 0.05) - 0.22 * Math.pow(u, 2.1);

      for (let j = 0; j <= vSegs; j++) {
        const vNorm = (j / vSegs) * 2 - 1;
        const xPos = vNorm * w;
        const archY = -0.03 * (1 - vNorm * vNorm) * Math.sin(Math.PI * u);

        positions.push(xPos, yUp + archY, zOut);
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
  // 3. Complete Synchronized Daisy Builder
  // -------------------------------------------------------------
  function buildDaisyFlower(toneKey, sharedGeos) {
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

    const rings = [
      { count: 22, ringIndex: 0, radius: 0.64, yOff: 0.0, rotOffset: 0.0 },
      { count: 20, ringIndex: 1, radius: 0.60, yOff: 0.05, rotOffset: 0.16 },
      { count: 16, ringIndex: 2, radius: 0.55, yOff: 0.10, rotOffset: 0.32 }
    ];

    rings.forEach(ring => {
      for (let i = 0; i < ring.count; i++) {
        const angle = (i / ring.count) * Math.PI * 2 + ring.rotOffset;
        const mesh = new THREE.Mesh(sharedGeos[ring.ringIndex], petalMat);

        const pivot = new THREE.Group();
        pivot.position.set(
          Math.sin(angle) * ring.radius,
          ring.yOff,
          Math.cos(angle) * ring.radius
        );
        pivot.rotation.y = angle;
        pivot.add(mesh);
        daisyRoot.add(pivot);

        petalEntries.push({
          mesh,
          ringIndex: ring.ringIndex,
          index: i
        });
      }
    });

    // Golden-Yellow Center Disc
    const discGeo = new THREE.SphereGeometry(0.75, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52);
    discGeo.scale(1.0, 0.54, 1.0);
    const discMesh = new THREE.Mesh(discGeo, discMat);
    discMesh.position.y = 0.06;
    daisyRoot.add(discMesh);

    // Green Receptacle
    const calyxGeo = new THREE.ConeGeometry(0.77, 0.32, 20);
    const calyxMat = new THREE.MeshStandardMaterial({
      color: 0x35681f,
      roughness: 0.45
    });
    const calyxMesh = new THREE.Mesh(calyxGeo, calyxMat);
    calyxMesh.rotation.x = Math.PI;
    calyxMesh.position.y = -0.14;
    daisyRoot.add(calyxMesh);

    return {
      group: daisyRoot,
      discMesh: discMesh,
      petalEntries: petalEntries,
      petalMat: petalMat,
      discMat: discMat,
      setTone: function (newToneKey) {
        this.petalMat.map = generateDaisyPetalTexture(newToneKey);
        this.petalMat.map.needsUpdate = true;

        this.discMat.map = generateGoldenDiscTexture(newToneKey);
        this.discMat.map.needsUpdate = true;
      },
      updateSynchronizedState: function (bloom, elapsed) {
        const discPulse = 1.0 + Math.sin(elapsed * 2.2) * 0.025;
        this.discMesh.scale.set(discPulse, 0.54 * (1.0 + Math.cos(elapsed * 2.2) * 0.03), discPulse);
