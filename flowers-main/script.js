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

        // Smooth synchronized bloom & ripple without recreating buffers
        const basePitch = THREE.MathUtils.lerp(-1.15, 0.02, bloom);
        const baseScaleY = THREE.MathUtils.lerp(0.25, 1.0, bloom);

        for (let i = 0; i < this.petalEntries.length; i++) {
          const entry = this.petalEntries[i];
          const ripple = Math.sin(elapsed * 2.2 + entry.index * 0.3 + entry.ringIndex * 0.7) * 0.045 * bloom;
          entry.mesh.rotation.x = basePitch + ripple;
          entry.mesh.scale.set(1.0, baseScaleY, 1.0);
        }
      }
    };
  }

  // -------------------------------------------------------------
  // 4. Daisy Leaves
  // -------------------------------------------------------------
  function createDaisyLeafGeometry() {
    const geo = new THREE.BufferGeometry();
    const length = 2.1;
    const maxW = 0.4;
    const segsL = 14;
    const segsW = 6;

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segsL; i++) {
      const u = i / segsL;
      const w = maxW * Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 - u * 0.25);
      const archZ = length * (0.85 * u - 0.4 * u * u);
      const droopY = -length * 0.35 * Math.pow(u, 2.0);

      for (let j = 0; j <= segsW; j++) {
        const v = (j / segsW) * 2 - 1;
        const x = v * w;
        const foldY = -0.09 * (1 - v * v) * Math.sin(Math.PI * u);

        positions.push(x, droopY + foldY, archZ);
        uvs.push(j / segsW, u);
      }
    }

    for (let i = 0; i < segsL; i++) {
      for (let j = 0; j < segsW; j++) {
        const a = i * (segsW + 1) + j;
        const b = (i + 1) * (segsW + 1) + j;
        const c = (i + 1) * (segsW + 1) + (j + 1);
        const d = i * (segsW + 1) + (j + 1);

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
  // 5. Main 3D Scene Initialization (Centered in Viewport)
  // -------------------------------------------------------------
  function initScene() {
    const container = document.getElementById('canvas-container');
    const width = window.innerWidth;
    const height = window.innerHeight;

    scene = new THREE.Scene();
    clock = new THREE.Clock();

    camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xfffbe8, 0.95);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(4, 10, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffd54f, 1.0);
    rimLight.position.set(-6, -2, -6);
    scene.add(rimLight);

    const goldenLight = new THREE.PointLight(0xffca28, 1.7, 14);
    goldenLight.position.set(0, 1.5, 2.5);
    scene.add(goldenLight);

    flowerGroup = new THREE.Group();
    scene.add(flowerGroup);

    updateResponsiveFraming();
    currentZoom = targetZoom;
    camera.position.set(0, 0.0, currentZoom);
    camera.lookAt(0, 0, 0);

    // Main Stem (centered vertically around y=0)
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, -3.2, 0.0),
      new THREE.Vector3(0.03, -1.8, 0.02),
      new THREE.Vector3(-0.03, -0.4, -0.02),
      new THREE.Vector3(0.03, 0.7, 0.02),
      new THREE.Vector3(0.0, 1.55, 0.0)
    ]);
    const stemGeo = new THREE.TubeGeometry(stemCurve, 32, 0.095, 14, false);
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x224b1b,
      roughness: 0.36,
      metalness: 0.04
    });
    mainStemMesh = new THREE.Mesh(stemGeo, stemMat);
    flowerGroup.add(mainStemMesh);

    const sharedGeos = [
      createDaisyPetalGeometry(0),
      createDaisyPetalGeometry(1),
      createDaisyPetalGeometry(2)
    ];

    // 4 Synchronized Daisies clustered right around the center
    const daisyConfigs = [
      {
        pos: [0.0, 1.55, 0.0],
        rot: [0.15, 0.0, 0.0],
        scale: 1.02,
        stemStart: [0.0, 0.85, 0.0]
      },
      {
        pos: [-1.25, 0.65, 0.35],
        rot: [0.28, -0.22, 0.18],
        scale: 0.94,
        stemStart: [-0.02, 0.15, 0.0]
      },
      {
        pos: [1.25, 0.60, 0.35],
        rot: [0.28, 0.22, -0.18],
        scale: 0.94,
        stemStart: [0.02, 0.10, 0.0]
      },
      {
        pos: [0.0, -0.55, 0.85],
        rot: [0.42, 0.0, 0.0],
        scale: 0.98,
        stemStart: [0.0, -1.05, 0.0]
      }
    ];

    daisyConfigs.forEach(cfg => {
      const daisy = buildDaisyFlower(toneKeys[currentToneIndex], sharedGeos);
      daisy.group.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      daisy.group.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
      daisy.group.scale.set(cfg.scale, cfg.scale, cfg.scale);
      daisy.basePos = cfg.pos.slice();
      daisy.baseRot = cfg.rot.slice();
      daisy.baseScale = cfg.scale;
      flowerGroup.add(daisy.group);
      daisies.push(daisy);

      const midX = (cfg.stemStart[0] + cfg.pos[0]) * 0.5;
      const midY = (cfg.stemStart[1] + cfg.pos[1]) * 0.5 - 0.12;
      const midZ = (cfg.stemStart[2] + cfg.pos[2]) * 0.5;
      const stalkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cfg.stemStart[0], cfg.stemStart[1], cfg.stemStart[2]),
        new THREE.Vector3(midX, midY, midZ),
        new THREE.Vector3(cfg.pos[0], cfg.pos[1] - 0.14, cfg.pos[2])
      ]);
      const stalkGeo = new THREE.TubeGeometry(stalkCurve, 12, 0.05, 8, false);
      const stalkMesh = new THREE.Mesh(stalkGeo, stemMat);
      flowerGroup.add(stalkMesh);
    });

    // Leaves
    leavesGroup = new THREE.Group();
    const leafGeo = createDaisyLeafGeometry();
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x265c1e,
      roughness: 0.3,
      metalness: 0.04,
      side: THREE.DoubleSide
    });

    const leafPositions = [
      { y: -2.5, rotY: 0.3, scale: 1.05, tilt: 0.22 },
      { y: -2.05, rotY: 2.2, scale: 1.0, tilt: 0.18 },
      { y: -1.55, rotY: 4.1, scale: 0.92, tilt: 0.24 },
      { y: -1.05, rotY: 1.1, scale: 0.85, tilt: 0.2 },
      { y: -0.55, rotY: 3.4, scale: 0.78, tilt: 0.16 }
    ];

    leafPositions.forEach(cfg => {
      const leafMesh = new THREE.Mesh(leafGeo, leafMat);
      leafMesh.position.set(0, cfg.y, 0);
      leafMesh.rotation.y = cfg.rotY;
      leafMesh.rotation.x = cfg.tilt;
      leafMesh.scale.set(cfg.scale, cfg.scale, cfg.scale);
      leavesGroup.add(leafMesh);
    });
    flowerGroup.add(leavesGroup);

    initSpores();
    setupInteractions();
    triggerRebloom();
  }

  // -------------------------------------------------------------
  // 6. Floating Golden & White Pollen Spores
  // -------------------------------------------------------------
  function initSpores() {
    sporeGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(SPORE_COUNT * 3);

    for (let i = 0; i < SPORE_COUNT; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }

    sporeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const pCanvas = document.createElement('canvas');
    pCanvas.width = 64;
    pCanvas.height = 64;
    const pCtx = pCanvas.getContext('2d');
    const radGrad = pCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    radGrad.addColorStop(0, 'rgba(255, 250, 210, 1.0)');
    radGrad.addColorStop(0.38, 'rgba(255, 213, 79, 0.7)');
    radGrad.addColorStop(0.8, 'rgba(255, 193, 7, 0.16)');
    radGrad.addColorStop(1, 'rgba(255, 193, 7, 0)');
    pCtx.fillStyle = radGrad;
    pCtx.fillRect(0, 0, 64, 64);

    const pTexture = new THREE.CanvasTexture(pCanvas);
    const sporeMat = new THREE.PointsMaterial({
      size: 0.34,
      map: pTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    sporeParticles = new THREE.Points(sporeGeo, sporeMat);
    scene.add(sporeParticles);
  }

  // -------------------------------------------------------------
  // 7. Synchronized Blooming Animation
  // -------------------------------------------------------------
  let isBlooming = false;
  let bloomStartTime = 0;
  const BLOOM_DURATION = 2.0;
  let currentBloomValue = 1.0;

  function triggerRebloom() {
    isBlooming = true;
    bloomStartTime = clock.getElapsedTime();
    currentBloomValue = 0.05;
    spawnPetals(24);
  }

  function updateSynchronizedBloom(elapsed) {
    if (isBlooming) {
      const progress = (elapsed - bloomStartTime) / BLOOM_DURATION;
      if (progress >= 1.0) {
        isBlooming = false;
        currentBloomValue = 1.0;
      } else {
        const eased = 1 - Math.pow(1 - progress, 3);
        currentBloomValue = 0.05 + 0.95 * eased;
      }
    } else {
      currentBloomValue = 0.97 + Math.sin(elapsed * 2.0) * 0.03;
    }

    for (let i = 0; i < daisies.length; i++) {
      const d = daisies[i];
      d.updateSynchronizedState(currentBloomValue, elapsed);

      const bob = Math.sin(elapsed * 2.0) * 0.03;
      const tiltPulse = Math.cos(elapsed * 1.8) * 0.025;
      d.group.position.set(d.basePos[0], d.basePos[1] + bob, d.basePos[2]);
      d.group.rotation.set(d.baseRot[0] + tiltPulse, d.baseRot[1], d.baseRot[2] + tiltPulse * 0.5);

      const s = d.baseScale * (0.97 + 0.03 * currentBloomValue);
      d.group.scale.set(s, s, s);
    }
  }

  // -------------------------------------------------------------
  // 8. Falling 2D White & Golden Petals + Sparkles
  // -------------------------------------------------------------
  const fxCanvas = document.getElementById('fx-canvas');
  const fxCtx = fxCanvas.getContext('2d');
  let fxWidth = (fxCanvas.width = window.innerWidth);
  let fxHeight = (fxCanvas.height = window.innerHeight);
  const particles2D = [];

  function spawnPetals(count = 24, isSparkleBurst = false) {
    for (let i = 0; i < count; i++) {
      const isGold = isSparkleBurst || Math.random() < 0.28;
      particles2D.push({
        x: Math.random() * fxWidth,
        y: -30 - Math.random() * 80,
        vx: (Math.random() - 0.5) * 1.6,
        vy: Math.random() * 1.4 + 1.1,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.04,
        size: Math.random() * 10 + 9,
        isGold: isGold,
        opacity: Math.random() * 0.35 + 0.65,
        color: isGold ? '#ffd54f' : '#ffffff'
      });
    }
  }

  function update2DParticles() {
    fxCtx.clearRect(0, 0, fxWidth, fxHeight);

    for (let i = particles2D.length - 1; i >= 0; i--) {
      const p = particles2D[i];
      p.x += p.vx + Math.sin(p.rot) * 0.65;
      p.y += p.vy;
      p.rot += p.vRot;

      fxCtx.save();
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.globalAlpha = p.opacity;

      if (p.isGold) {
        fxCtx.fillStyle = '#ffd54f';
        fxCtx.beginPath();
        fxCtx.arc(0, 0, p.size * 0.34, 0, Math.PI * 2);
        fxCtx.fill();
      } else {
        fxCtx.fillStyle = p.color;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -p.size);
        fxCtx.quadraticCurveTo(p.size * 0.45, -p.size * 0.2, p.size * 0.35, p.size * 0.7);
        fxCtx.quadraticCurveTo(0, p.size * 1.05, -p.size * 0.35, p.size * 0.7);
        fxCtx.quadraticCurveTo(-p.size * 0.45, -p.size * 0.2, 0, -p.size);
        fxCtx.closePath();
        fxCtx.fill();
      }

      fxCtx.restore();

      if (p.y > fxHeight + 40) {
        particles2D.splice(i, 1);
      }
    }
  }

  setInterval(() => {
    if (particles2D.length < 36) spawnPetals(2);
  }, 950);

  // -------------------------------------------------------------
  // 9. Web Audio Music Box Synthesizer & MP3 Player
  // -------------------------------------------------------------
  function getAudioContext() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  const MELODY_NOTES = [
    587.33, 659.25, 739.99, 880.00, 987.77, 1174.66,
    880.00, 739.99, 659.25, 587.33, 523.25, 659.25,
    739.99, 880.00, 1046.50, 987.77, 880.00, 739.99
  ];

  function playMusicBoxChime(freq, time) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.2, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 1.8);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(time);
    osc.stop(time + 1.85);
  }

  function startMusic() {
    const bgAudio = document.getElementById('bg-audio');
    const musicIcon = document.getElementById('music-icon');

    if (bgAudio) {
      const playPromise = bgAudio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            isMusicPlaying = true;
            if (musicIcon) musicIcon.textContent = '🔊';
          })
          .catch(() => {
            startSynthMusic();
          });
      }
    } else {
      startSynthMusic();
    }
  }

  function startSynthMusic() {
    getAudioContext();
    isMusicPlaying = true;
    const musicIcon = document.getElementById('music-icon');
    if (musicIcon) musicIcon.textContent = '🔊';

    if (synthInterval) clearInterval(synthInterval);
    synthInterval = setInterval(() => {
      if (!isMusicPlaying || !audioCtx) return;
      const note = MELODY_NOTES[synthStep % MELODY_NOTES.length];
      playMusicBoxChime(note, audioCtx.currentTime);

      if (synthStep % 4 === 0) {
        playMusicBoxChime(note / 2, audioCtx.currentTime);
      }
      synthStep++;
    }, 450);
  }

  function toggleMusic() {
    const bgAudio = document.getElementById('bg-audio');
    const musicIcon = document.getElementById('music-icon');

    if (isMusicPlaying) {
      isMusicPlaying = false;
      if (bgAudio) bgAudio.pause();
      if (synthInterval) clearInterval(synthInterval);
      if (musicIcon) musicIcon.textContent = '🔇';
    } else {
      startMusic();
    }
  }

  // -------------------------------------------------------------
  // 10. Interactive Controls & 360° Rotation Events
  // -------------------------------------------------------------
  function setupInteractions() {
    const dom = renderer.domElement;

    dom.addEventListener('mousedown', e => {
      isDragging = true;
      isAutoRotating = false;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mousemove', e => {
      if (!isDragging) return;
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;

      targetRotation.y += deltaX * 0.008;
      targetRotation.x += deltaY * 0.0065;
      targetRotation.x = Math.max(-0.55, Math.min(1.1, targetRotation.x));

      previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
      setTimeout(() => {
        if (!isDragging) isAutoRotating = true;
      }, 2200);
    });

    let initialPinchDistance = null;
    let pinchStartZoom = targetZoom;
    let touchStartTime = 0;
    let touchStartPos = { x: 0, y: 0 };

    dom.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        isDragging = true;
        isAutoRotating = false;
        touchStartTime = Date.now();
        touchStartPos = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2) {
        isDragging = false;
        initialPinchDistance = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchStartZoom = targetZoom;
      }
    }, { passive: true });

    window.addEventListener('touchmove', e => {
      if (e.touches.length === 1 && isDragging) {
        const deltaX = e.touches[0].clientX - previousMousePosition.x;
        const deltaY = e.touches[0].clientY - previousMousePosition.y;

        targetRotation.y += deltaX * 0.0085;
        targetRotation.x += deltaY * 0.007;
        targetRotation.x = Math.max(-0.55, Math.min(1.1, targetRotation.x));

        previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2 && initialPinchDistance) {
        const currentDistance = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (currentDistance > 10) {
          const pinchFactor = initialPinchDistance / currentDistance;
          targetZoom = Math.max(8.5, Math.min(25.0, pinchStartZoom * pinchFactor));
        }
      }
    }, { passive: true });

    window.addEventListener('touchend', e => {
      if (e.touches.length === 0) {
        const dt = Date.now() - touchStartTime;
        const dx = previousMousePosition.x - touchStartPos.x;
        const dy = previousMousePosition.y - touchStartPos.y;
        if (dt < 280 && Math.hypot(dx, dy) < 14) {
          spawnPetals(12, true);
        }
        isDragging = false;
        initialPinchDistance = null;
        setTimeout(() => {
          if (!isDragging && !initialPinchDistance) isAutoRotating = true;
        }, 2200);
      }
    });

    window.addEventListener('wheel', e => {
      targetZoom += e.deltaY * 0.008;
      targetZoom = Math.max(8.5, Math.min(22.0, targetZoom));
    }, { passive: true });

    dom.addEventListener('click', () => {
      spawnPetals(12, true);
    });

    const btnMusic = document.getElementById('btn-music');
    if (btnMusic) btnMusic.addEventListener('click', toggleMusic);

    const btnRebloom = document.getElementById('btn-rebloom');
    if (btnRebloom) btnRebloom.addEventListener('click', triggerRebloom);

    const btnTheme = document.getElementById('btn-theme-toggle');
    if (btnTheme) {
      btnTheme.addEventListener('click', () => {
        currentToneIndex = (currentToneIndex + 1) % toneKeys.length;
        const nextToneKey = toneKeys[currentToneIndex];
        daisies.forEach(d => d.setTone(nextToneKey));
        spawnPetals(20, true);
      });
    }

    window.addEventListener('resize', onWindowResize);
  }

  function updateResponsiveFraming() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;

    if (aspect < 0.75) {
      targetZoom = 15.5;
      if (flowerGroup) {
        flowerGroup.position.set(0, -0.35, 0);
        flowerGroup.scale.set(0.92, 0.92, 0.92);
      }
    } else if (aspect < 1.1) {
      targetZoom = 13.5;
      if (flowerGroup) {
        flowerGroup.position.set(0, -0.35, 0);
        flowerGroup.scale.set(0.96, 0.96, 0.96);
      }
    } else {
      targetZoom = 12.5;
      if (flowerGroup) {
        flowerGroup.position.set(0, -0.35, 0);
        flowerGroup.scale.set(1.0, 1.0, 1.0);
      }
    }
  }

  function onWindowResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    fxWidth = fxCanvas.width = width;
    fxHeight = fxCanvas.height = height;

    updateResponsiveFraming();
  }

  // -------------------------------------------------------------
  // 11. Main Animation Loop
  // -------------------------------------------------------------
  function animate() {
    requestAnimationFrame(animate);

    const elapsed = clock.getElapsedTime();

    currentRotation.x += (targetRotation.x - currentRotation.x) * 0.08;
    currentRotation.y += (targetRotation.y - currentRotation.y) * 0.08;
    currentZoom += (targetZoom - currentZoom) * 0.08;

    if (isAutoRotating) {
      targetRotation.y += 0.006;
    }

    camera.position.z = currentZoom;
    flowerGroup.rotation.x = currentRotation.x;
    flowerGroup.rotation.y = currentRotation.y;

    const sway = Math.sin(elapsed * 1.2) * 0.03;
    flowerGroup.rotation.z = sway;

    if (leavesGroup) {
      leavesGroup.children.forEach((leaf, idx) => {
        leaf.rotation.z = Math.sin(elapsed * 1.5 + idx * 0.5) * 0.04;
      });
    }

    updateSynchronizedBloom(elapsed);

    if (sporeParticles && sporeGeo) {
      const pos = sporeGeo.attributes.position.array;
      for (let i = 0; i < SPORE_COUNT; i++) {
        pos[i * 3 + 1] += 0.012;
        pos[i * 3 + 0] += Math.sin(elapsed + i) * 0.005;

        if (pos[i * 3 + 1] > 7.0) {
          pos[i * 3 + 1] = -7.0;
          pos[i * 3 + 0] = (Math.random() - 0.5) * 12;
        }
      }
      sporeGeo.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
    update2DParticles();
  }

  window.addEventListener('DOMContentLoaded', () => {
    initScene();
    animate();
  });

})();
