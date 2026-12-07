/**
 * LILIUM ORIENTALIS - EPISODE 01: PROCEDURAL BOTANICAL SHADER
 * 
 * Features:
 * - Procedural 3D Lilium Orientalis (Stargazer Lily) plant centered in viewport.
 * - 3 fully bloomed Stargazer lilies + 1 apex bud + curving botanical stem & leaves.
 * - Mathematically modeled recurved petals with undulating ruffled edges.
 * - Procedural canvas textures with white margins, magenta midrib, chartreuse throat, and papillae freckles.
 * - Anatomically accurate pistil & 6 radiating stamens with rusty pollen anthers.
 * - Dynamic blooming animation with organic unfolding timelines.
 * - Ambient living wind sway and floating luminous pollen spores.
 * - Falling flower petals 2D particle simulation.
 * - Romantic Web Audio music box / lullaby synthesizer + audio player.
 */

(function () {
  'use strict';

  // --- Configuration & Global State ---
  let scene, camera, renderer, clock;
  let flowerGroup, mainStemMesh;
  const flowers = [];
  let leavesGroup;
  let sporeParticles, sporeGeo;
  const SPORE_COUNT = 450;

  // Interaction State
  let isDragging = false;
  let previousMousePosition = { x: 0, y: 0 };
  let targetRotation = { x: 0.05, y: -0.15 };
  let currentRotation = { x: 0.05, y: -0.15 };
  let targetZoom = 14.0;
  let currentZoom = 14.0;
  let isAutoRotating = true;

  // Flower Color Themes
  const THEMES = {
    stargazer: {
      name: 'Stargazer',
      petalBase: '#ffffff',
      petalThroat: '#e91e63',
      petalDeep: '#b7094c',
      throatGreen: '#8bc34a',
      freckles: '#540822',
      anther: '#8d2816'
    },
    midnight: {
      name: 'Midnight',
      petalBase: '#f3e8ff',
      petalThroat: '#8a2be2',
      petalDeep: '#4a0e80',
      throatGreen: '#00e5ff',
      freckles: '#2d0654',
      anther: '#e040fb'
    },
    madonna: {
      name: 'Madonna',
      petalBase: '#ffffff',
      petalThroat: '#fff9c4',
      petalDeep: '#ffecb3',
      throatGreen: '#9ccc65',
      freckles: '#bcaaa4',
      anther: '#ff8f00'
    },
    sunset: {
      name: 'Sunset',
      petalBase: '#fff0f3',
      petalThroat: '#ff5722',
      petalDeep: '#e64a19',
      throatGreen: '#ffd54f',
      freckles: '#791a00',
      anther: '#bf360c'
    }
  };
  const themeKeys = Object.keys(THEMES);
  let currentThemeIndex = 0;

  // Audio State
  let audioCtx = null;
  let isMusicPlaying = false;
  let synthInterval = null;
  let synthStep = 0;

  // -------------------------------------------------------------
  // 1. Procedural Texture Synthesizer (Canvas)
  // -------------------------------------------------------------
  function generatePetalTexture(themeKey) {
    const theme = THEMES[themeKey] || THEMES.stargazer;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Base background: Soft pure ivory
    ctx.fillStyle = theme.petalBase;
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle edge shading
    const edgeGrad = ctx.createLinearGradient(0, 0, 1024, 0);
    edgeGrad.addColorStop(0, 'rgba(240, 240, 245, 0.4)');
    edgeGrad.addColorStop(0.15, 'rgba(255, 255, 255, 0)');
    edgeGrad.addColorStop(0.85, 'rgba(255, 255, 255, 0)');
    edgeGrad.addColorStop(1, 'rgba(240, 240, 245, 0.4)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Central vibrant blush along the midrib
    const blushGrad = ctx.createLinearGradient(0, 1024, 0, 0);
    blushGrad.addColorStop(0, theme.throatGreen);
    blushGrad.addColorStop(0.18, theme.petalDeep);
    blushGrad.addColorStop(0.55, theme.petalThroat);
    blushGrad.addColorStop(0.88, 'rgba(255, 255, 255, 0)');
    blushGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.save();
    ctx.fillStyle = blushGrad;
    ctx.beginPath();
    ctx.moveTo(490, 1024);
    ctx.bezierCurveTo(440, 600, 360, 250, 512, 60);
    ctx.bezierCurveTo(664, 250, 584, 600, 534, 1024);
    ctx.closePath();
    ctx.fill();

    const softGlow = ctx.createRadialGradient(512, 650, 40, 512, 650, 320);
    softGlow.addColorStop(0, theme.petalThroat);
    softGlow.addColorStop(0.5, 'rgba(233, 30, 99, 0.25)');
    softGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = softGlow;
    ctx.fillRect(200, 200, 624, 824);
    ctx.restore();

    // Basal Nectary Star
    const nectaryGrad = ctx.createLinearGradient(0, 1024, 0, 750);
    nectaryGrad.addColorStop(0, theme.throatGreen);
    nectaryGrad.addColorStop(0.7, theme.throatGreen);
    nectaryGrad.addColorStop(1, 'rgba(139, 195, 74, 0)');
    ctx.fillStyle = nectaryGrad;
    ctx.beginPath();
    ctx.moveTo(500, 1024);
    ctx.lineTo(512, 750);
    ctx.lineTo(524, 1024);
    ctx.closePath();
    ctx.fill();

    // Veins
    ctx.strokeStyle = 'rgba(200, 20, 80, 0.12)';
    ctx.lineWidth = 1.2;
    for (let i = -8; i <= 8; i++) {
      if (i === 0) continue;
      ctx.beginPath();
      const startX = 512 + i * 16;
      ctx.moveTo(startX, 1024);
      ctx.bezierCurveTo(512 + i * 38, 700, 512 + i * 45, 400, 512 + (i * 0.4) * 20, 100);
      ctx.stroke();
    }

    // Iconic Papillae (Burgundy Freckles)
    const dotCount = 280;
    let seed = 42;
    function rand() {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    }

    for (let i = 0; i < dotCount; i++) {
      const u = rand();
      if (u > 0.85) continue;

      const spread = (1 - u * 0.4) * (rand() - 0.5) * 2;
      const x = 512 + spread * 135 * Math.sin(Math.PI * u);
      const y = 1024 - u * 880;
      const dotRadius = (1.5 + rand() * 3.2) * (1 - u * 0.4);

      ctx.beginPath();
      ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
      ctx.fillStyle = theme.freckles;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x - dotRadius * 0.3, y - dotRadius * 0.3, dotRadius * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    return texture;
  }

  function generatePetalBumpTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);

    const creaseGrad = ctx.createLinearGradient(0, 0, 512, 0);
    creaseGrad.addColorStop(0.44, '#808080');
    creaseGrad.addColorStop(0.49, '#505050');
    creaseGrad.addColorStop(0.51, '#505050');
    creaseGrad.addColorStop(0.56, '#808080');
    ctx.fillStyle = creaseGrad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#ffffff';
    let seed = 1337;
    function rand() {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    }
    for (let i = 0; i < 200; i++) {
      const u = rand();
      if (u > 0.8) continue;
      const spread = (rand() - 0.5) * 2;
      const x = 256 + spread * 65 * Math.sin(Math.PI * u);
      const y = 512 - u * 450;
      const r = 1.2 + rand() * 2.5;

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  // -------------------------------------------------------------
  // 2. Parametric Stargazer Petal Geometry
  // -------------------------------------------------------------
  function createLilyPetalGeometry(isInner, bloom) {
    const geo = new THREE.BufferGeometry();
    const uSegs = 36;
    const vSegs = 20;

    const positions = [];
    const uvs = [];
    const indices = [];

    const length = 4.3;
    const maxW = isInner ? 0.98 : 0.74;

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const w = maxW * Math.pow(Math.sin(Math.PI * u), 0.65) * (1.0 + 0.22 * (1.0 - u)) + (u === 0 ? 0.08 : 0);

      const b = bloom;
      const radius = length * (0.68 * u + 0.42 * u * u) * b + (1 - b) * 0.28 * Math.sin(Math.PI * u) * length;
      const height = length * (0.82 * u - 0.74 * Math.pow(u, 2.2)) * b + (1 - b) * (length * u);

      let recurveCurl = 0;
      if (u > 0.62) {
        const t = (u - 0.62) / 0.38;
        recurveCurl = -0.58 * Math.pow(t, 2.1) * b * length;
      }

      for (let j = 0; j <= vSegs; j++) {
        const vNorm = (j / vSegs) * 2 - 1;
        const xPos = vNorm * w;

        const cupping = -0.22 * (vNorm * vNorm) * Math.pow(Math.sin(Math.PI * u), 0.5);
        const keel = -0.12 * (1.0 - vNorm * vNorm) * Math.sin(Math.PI * u);
        const ruffle = 0.088 * Math.sin(10.0 * Math.PI * u + vNorm * 2.8) * (vNorm * vNorm) * Math.sin(Math.PI * u);

        const zPos = radius + cupping + keel + ruffle + recurveCurl;
        const yPos = height + cupping * 0.5;

        positions.push(xPos, yPos, zPos);
        uvs.push(j / vSegs, 1 - u);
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
  // 3. Complete Stargazer Lily Flower Builder
  // -------------------------------------------------------------
  function buildLilyFlower(themeKey) {
    const flowerRoot = new THREE.Group();
    const petalTexture = generatePetalTexture(themeKey);
    const bumpTexture = generatePetalBumpTexture();

    const petalMat = new THREE.MeshStandardMaterial({
      map: petalTexture,
      bumpMap: bumpTexture,
      bumpScale: 0.08,
      roughness: 0.42,
      metalness: 0.05,
      side: THREE.DoubleSide
    });

    const petalMeshes = [];
    const angles = [0, 60, 120, 180, 240, 300];

    angles.forEach((deg, idx) => {
      const isInner = idx % 2 === 0;
      const geo = createLilyPetalGeometry(isInner, 1.0);
      const mesh = new THREE.Mesh(geo, petalMat);

      const petalPivot = new THREE.Group();
      petalPivot.rotation.z = THREE.MathUtils.degToRad(deg);

      if (isInner) {
        mesh.rotation.x = THREE.MathUtils.degToRad(8);
        mesh.position.z = 0.06;
      } else {
        mesh.rotation.x = THREE.MathUtils.degToRad(4);
        mesh.position.z = -0.06;
      }

      petalPivot.add(mesh);
      flowerRoot.add(petalPivot);
      petalMeshes.push({ mesh, isInner, pivot: petalPivot });
    });

    // Central Pistil
    const pistilGroup = new THREE.Group();
    const pistilCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.04, 0.9, 0.4),
      new THREE.Vector3(0.08, 1.9, 0.95),
      new THREE.Vector3(0.12, 2.7, 1.25)
    ]);
    const pistilGeo = new THREE.TubeGeometry(pistilCurve, 24, 0.065, 12, false);
    const pistilMat = new THREE.MeshStandardMaterial({
      color: 0x8cb85c,
      roughness: 0.35
    });
    const pistilMesh = new THREE.Mesh(pistilGeo, pistilMat);
    pistilGroup.add(pistilMesh);

    // 3-Lobed Stigma Tip
    const stigmaMat = new THREE.MeshStandardMaterial({ color: 0x3d4a26, roughness: 0.4 });
    for (let k = 0; k < 3; k++) {
      const lobeGeo = new THREE.SphereGeometry(0.1, 12, 12);
      lobeGeo.scale(1.2, 0.7, 0.8);
      const lobe = new THREE.Mesh(lobeGeo, stigmaMat);
      const angle = (k * 120 * Math.PI) / 180;
      lobe.position.set(0.12 + Math.cos(angle) * 0.07, 2.72, 1.25 + Math.sin(angle) * 0.07);
      pistilGroup.add(lobe);
    }
    flowerRoot.add(pistilGroup);

    // 6 Stamens with elongated pollen anthers
    const stamenGroup = new THREE.Group();
    const antherMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(THEMES[themeKey].anther),
      roughness: 0.7,
      metalness: 0.0
    });
    const filamentMat = new THREE.MeshStandardMaterial({ color: 0xcae89b, roughness: 0.3 });

    for (let s = 0; s < 6; s++) {
      const sAngle = (s * 60 + 30) * (Math.PI / 180);
      const radSpread = 0.78;

      const fCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(sAngle) * 0.25, 0.8, 0.3),
        new THREE.Vector3(Math.cos(sAngle) * radSpread, 1.8, 0.75),
        new THREE.Vector3(Math.cos(sAngle) * (radSpread + 0.22), 2.2, 0.95)
      ]);
      const fGeo = new THREE.TubeGeometry(fCurve, 20, 0.032, 8, false);
      const filamentMesh = new THREE.Mesh(fGeo, filamentMat);
      stamenGroup.add(filamentMesh);

      const antherGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.48, 12);
      const antherMesh = new THREE.Mesh(antherGeo, antherMat);
      antherMesh.position.set(Math.cos(sAngle) * (radSpread + 0.22), 2.22, 0.95);
      antherMesh.rotation.z = Math.PI / 2 + Math.cos(sAngle) * 0.3;
      antherMesh.rotation.x = Math.sin(sAngle) * 0.4;
      stamenGroup.add(antherMesh);
    }
    flowerRoot.add(stamenGroup);

    // Green Calyx / Receptacle
    const calyxGeo = new THREE.ConeGeometry(0.25, 0.6, 16);
    const calyxMat = new THREE.MeshStandardMaterial({ color: 0x2e5e24, roughness: 0.4 });
    const calyxMesh = new THREE.Mesh(calyxGeo, calyxMat);
    calyxMesh.rotation.x = Math.PI;
    calyxMesh.position.y = -0.28;
    flowerRoot.add(calyxMesh);

    return {
      group: flowerRoot,
      petals: petalMeshes,
      petalMat: petalMat,
      antherMat: antherMat,
      bloomProgress: 1.0,
      setTheme: function (newThemeKey) {
        this.petalMat.map = generatePetalTexture(newThemeKey);
        this.petalMat.map.needsUpdate = true;
        this.antherMat.color.set(THEMES[newThemeKey].anther);
      },
      updateBloom: function (factor) {
        this.bloomProgress = factor;
        this.petals.forEach(p => {
          p.mesh.geometry.dispose();
          p.mesh.geometry = createLilyPetalGeometry(p.isInner, factor);
        });
      }
    };
  }

  // -------------------------------------------------------------
  // 4. Closed Apex Bud
  // -------------------------------------------------------------
  function buildLilyBud() {
    const budGroup = new THREE.Group();
    const sepalMat = new THREE.MeshStandardMaterial({ color: 0x5a8a42, roughness: 0.4 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xe91e63, roughness: 0.45 });

    const budBodyGeo = new THREE.ConeGeometry(0.32, 1.4, 16);
    const budBody = new THREE.Mesh(budBodyGeo, sepalMat);
    budBody.position.y = 0.7;
    budGroup.add(budBody);

    const budTipGeo = new THREE.ConeGeometry(0.22, 0.8, 16);
    const budTip = new THREE.Mesh(budTipGeo, tipMat);
    budTip.position.y = 1.35;
    budGroup.add(budTip);

    return budGroup;
  }

  // -------------------------------------------------------------
  // 5. Lily Lanceolate Leaves
  // -------------------------------------------------------------
  function createLilyLeafGeometry() {
    const geo = new THREE.BufferGeometry();
    const length = 2.6;
    const maxW = 0.42;
    const segsL = 20;
    const segsW = 8;

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segsL; i++) {
      const u = i / segsL;
      const w = maxW * Math.sin(Math.PI * u) * (1 - u * 0.3);

      const archZ = length * (0.85 * u - 0.45 * u * u);
      const droopY = -length * 0.38 * Math.pow(u, 2.0);

      for (let j = 0; j <= segsW; j++) {
        const v = (j / segsW) * 2 - 1;
        const x = v * w;
        const foldY = -0.12 * (1 - v * v) * Math.sin(Math.PI * u);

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
  // 6. Main 3D Scene Initialization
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

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xfff3f6, 0.85);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(5, 8, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff7597, 1.2);
    rimLight.position.set(-6, -4, -6);
    scene.add(rimLight);

    const innerLight = new THREE.PointLight(0xff85a2, 1.8, 14);
    innerLight.position.set(0, 1.0, 2);
    scene.add(innerLight);

    // Master Flower Group (Centered in screen)
    flowerGroup = new THREE.Group();
    scene.add(flowerGroup);

    // Apply Responsive Centering
    updateResponsiveFraming();
    currentZoom = targetZoom;
    camera.position.set(0, 0.4, currentZoom);

    // Main Botanical Stem
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, -4.2, -0.2),
      new THREE.Vector3(0.05, -2.5, -0.1),
      new THREE.Vector3(-0.08, -0.8, 0.05),
      new THREE.Vector3(0.12, 0.9, -0.05),
      new THREE.Vector3(-0.05, 2.2, 0.0),
      new THREE.Vector3(-0.08, 2.8, 0.0)
    ]);
    const stemGeo = new THREE.TubeGeometry(stemCurve, 40, 0.11, 16, false);
    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x1d3d19,
      roughness: 0.35,
      metalness: 0.05
    });
    mainStemMesh = new THREE.Mesh(stemGeo, stemMat);
    flowerGroup.add(mainStemMesh);

    // 3 Blooming Lilies (Centered composition matching reel)
    const f1 = buildLilyFlower('stargazer');
    f1.group.position.set(-0.35, 1.55, 0.18);
    f1.group.rotation.set(
      THREE.MathUtils.degToRad(-26),
      THREE.MathUtils.degToRad(-15),
      THREE.MathUtils.degToRad(12)
    );
    f1.group.scale.set(0.95, 0.95, 0.95);
    flowerGroup.add(f1.group);
    flowers.push(f1);

    const f2 = buildLilyFlower('stargazer');
    f2.group.position.set(-0.45, -0.42, 0.38);
    f2.group.rotation.set(
      THREE.MathUtils.degToRad(12),
      THREE.MathUtils.degToRad(-22),
      THREE.MathUtils.degToRad(-8)
    );
    f2.group.scale.set(1.0, 1.0, 1.0);
    flowerGroup.add(f2.group);
    flowers.push(f2);

    const f3 = buildLilyFlower('stargazer');
    f3.group.position.set(0.72, 0.58, 0.15);
    f3.group.rotation.set(
      THREE.MathUtils.degToRad(18),
      THREE.MathUtils.degToRad(38),
      THREE.MathUtils.degToRad(10)
    );
    f3.group.scale.set(0.92, 0.92, 0.92);
    flowerGroup.add(f3.group);
    flowers.push(f3);

    // Apex Bud
    const bud = buildLilyBud();
    bud.position.set(-0.08, 2.78, 0.0);
    bud.rotation.set(0.1, 0, -0.05);
    flowerGroup.add(bud);

    // Stalks
    const pedicels = [
      new THREE.LineCurve3(new THREE.Vector3(0.08, 1.2, 0.0), new THREE.Vector3(-0.35, 1.55, 0.18)),
      new THREE.LineCurve3(new THREE.Vector3(-0.06, -0.7, 0.0), new THREE.Vector3(-0.45, -0.42, 0.38)),
      new THREE.LineCurve3(new THREE.Vector3(0.1, 0.3, 0.0), new THREE.Vector3(0.72, 0.58, 0.15))
    ];
    pedicels.forEach(curve => {
      const pGeo = new THREE.TubeGeometry(curve, 10, 0.065, 8, false);
      const pMesh = new THREE.Mesh(pGeo, stemMat);
      flowerGroup.add(pMesh);
    });

    // Leaves
    leavesGroup = new THREE.Group();
    const leafGeo = createLilyLeafGeometry();
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x224d1a,
      roughness: 0.28,
      metalness: 0.05,
      side: THREE.DoubleSide
    });

    const leafPositions = [
      { y: -3.4, rotY: 0.2, scale: 1.15, tilt: 0.25 },
      { y: -3.0, rotY: 2.1, scale: 1.1, tilt: 0.2 },
      { y: -2.3, rotY: 4.2, scale: 1.05, tilt: 0.3 },
      { y: -1.7, rotY: 0.8, scale: 1.0, tilt: 0.25 },
      { y: -1.1, rotY: 3.1, scale: 0.95, tilt: 0.2 },
      { y: -0.2, rotY: 5.2, scale: 0.88, tilt: 0.15 },
      { y: 0.4, rotY: 1.7, scale: 0.82, tilt: 0.2 },
      { y: 1.1, rotY: 3.9, scale: 0.75, tilt: 0.15 },
      { y: 1.9, rotY: 0.5, scale: 0.65, tilt: 0.1 }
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

    // Floating Spores
    initSpores();

    // Interaction bindings
    setupInteractions();

    // Initial Bloom
    triggerRebloom();
  }

  // -------------------------------------------------------------
  // 7. Ambient Pollen Spores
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
    radGrad.addColorStop(0, 'rgba(255, 230, 240, 1.0)');
    radGrad.addColorStop(0.35, 'rgba(255, 180, 210, 0.65)');
    radGrad.addColorStop(0.8, 'rgba(255, 120, 170, 0.15)');
    radGrad.addColorStop(1, 'rgba(255, 120, 170, 0)');
    pCtx.fillStyle = radGrad;
    pCtx.fillRect(0, 0, 64, 64);

    const pTexture = new THREE.CanvasTexture(pCanvas);
    const sporeMat = new THREE.PointsMaterial({
      size: 0.35,
      map: pTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    sporeParticles = new THREE.Points(sporeGeo, sporeMat);
    scene.add(sporeParticles);
  }

  // -------------------------------------------------------------
  // 8. Blooming Animation
  // -------------------------------------------------------------
  let isBlooming = false;
  let bloomStartTime = 0;
  const BLOOM_DURATION = 2.4;

  function triggerRebloom() {
    isBlooming = true;
    bloomStartTime = clock.getElapsedTime();
    flowers.forEach(f => f.updateBloom(0.05));
    spawnPetals(30);
  }

  function updateBloomAnimation(elapsed) {
    if (!isBlooming) return;
    const progress = (elapsed - bloomStartTime) / BLOOM_DURATION;
    if (progress >= 1.0) {
      isBlooming = false;
      flowers.forEach(f => f.updateBloom(1.0));
    } else {
      const eased = 1 - Math.pow(1 - progress, 3);
      flowers.forEach(f => f.updateBloom(0.05 + 0.95 * eased));
    }
  }

  // -------------------------------------------------------------
  // 9. Falling 2D Petals & Hearts
  // -------------------------------------------------------------
  const fxCanvas = document.getElementById('fx-canvas');
  const fxCtx = fxCanvas.getContext('2d');
  let fxWidth = (fxCanvas.width = window.innerWidth);
  let fxHeight = (fxCanvas.height = window.innerHeight);
  const particles2D = [];

  function spawnPetals(count = 25, isHeart = false) {
    for (let i = 0; i < count; i++) {
      particles2D.push({
        x: Math.random() * fxWidth,
        y: -30 - Math.random() * 80,
        vx: (Math.random() - 0.5) * 1.8,
        vy: Math.random() * 1.6 + 1.2,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.04,
        size: Math.random() * 12 + 10,
        isHeart: isHeart || Math.random() < 0.25,
        opacity: Math.random() * 0.4 + 0.6,
        color: Math.random() < 0.5 ? '#ff7597' : '#ffb3c6'
      });
    }
  }

  function update2DParticles() {
    fxCtx.clearRect(0, 0, fxWidth, fxHeight);

    for (let i = particles2D.length - 1; i >= 0; i--) {
      const p = particles2D[i];
      p.x += p.vx + Math.sin(p.rot) * 0.6;
      p.y += p.vy;
      p.rot += p.vRot;

      fxCtx.save();
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.globalAlpha = p.opacity;

      if (p.isHeart) {
        fxCtx.fillStyle = '#ff4081';
        fxCtx.beginPath();
        const topCurveHeight = p.size * 0.3;
        fxCtx.moveTo(0, topCurveHeight);
        fxCtx.bezierCurveTo(0, 0, -p.size / 2, 0, -p.size / 2, topCurveHeight);
        fxCtx.bezierCurveTo(-p.size / 2, (p.size + topCurveHeight) / 2, 0, (p.size + topCurveHeight) / 1.4, 0, p.size);
        fxCtx.bezierCurveTo(0, (p.size + topCurveHeight) / 1.4, p.size / 2, (p.size + topCurveHeight) / 2, p.size / 2, topCurveHeight);
        fxCtx.bezierCurveTo(p.size / 2, 0, 0, 0, 0, topCurveHeight);
        fxCtx.closePath();
        fxCtx.fill();
      } else {
        fxCtx.fillStyle = p.color;
        fxCtx.beginPath();
        fxCtx.moveTo(0, -p.size);
        fxCtx.quadraticCurveTo(p.size * 0.6, 0, 0, p.size);
        fxCtx.quadraticCurveTo(-p.size * 0.6, 0, 0, -p.size);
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
    if (particles2D.length < 40) spawnPetals(2);
  }, 900);

  // -------------------------------------------------------------
  // 10. Web Audio Music Box Synthesizer & MP3 Player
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
    gain.gain.exponentialRampToValueAtTime(0.22, time + 0.02);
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
    if (musicIcon) musicIcon.textContent = '🔔';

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
      if (musicIcon) musicIcon.textContent = '🎵';
    } else {
      startMusic();
    }
  }

  // -------------------------------------------------------------
  // 11. Interactive Controls & Events
  // -------------------------------------------------------------
  function setupInteractions() {
    const dom = renderer.domElement;

    // Mouse Dragging
    dom.addEventListener('mousedown', e => {
      isDragging = true;
      isAutoRotating = false;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mousemove', e => {
      if (!isDragging) return;
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;

      targetRotation.y += deltaX * 0.007;
      targetRotation.x += deltaY * 0.007;
      targetRotation.x = Math.max(-0.6, Math.min(0.6, targetRotation.x));

      previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
      setTimeout(() => {
        if (!isDragging) isAutoRotating = true;
      }, 2500);
    });

    // Touch & Multi-Touch Pinch Zoom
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

        targetRotation.y += deltaX * 0.0075;
        targetRotation.x += deltaY * 0.0075;
        targetRotation.x = Math.max(-0.65, Math.min(0.65, targetRotation.x));

        previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      } else if (e.touches.length === 2 && initialPinchDistance) {
        const currentDistance = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (currentDistance > 10) {
          const pinchFactor = initialPinchDistance / currentDistance;
          targetZoom = Math.max(9.5, Math.min(26.0, pinchStartZoom * pinchFactor));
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
        }, 2500);
      }
    });

    window.addEventListener('wheel', e => {
      targetZoom += e.deltaY * 0.008;
      targetZoom = Math.max(9.5, Math.min(22.0, targetZoom));
    }, { passive: true });

    dom.addEventListener('click', () => {
      spawnPetals(12, true);
    });

    // Top Controls
    const btnMusic = document.getElementById('btn-music');
    if (btnMusic) btnMusic.addEventListener('click', toggleMusic);

    const btnRebloom = document.getElementById('btn-rebloom');
    if (btnRebloom) btnRebloom.addEventListener('click', triggerRebloom);

    const btnTheme = document.getElementById('btn-theme-toggle');
    if (btnTheme) {
      btnTheme.addEventListener('click', () => {
        currentThemeIndex = (currentThemeIndex + 1) % themeKeys.length;
        const nextThemeKey = themeKeys[currentThemeIndex];
        flowers.forEach(f => f.setTheme(nextThemeKey));
        spawnPetals(20);
      });
    }

    window.addEventListener('resize', onWindowResize);
  }

  // Dynamic Responsive Framing: Keeps flower in the absolute center
  function updateResponsiveFraming() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;

    if (aspect < 0.75) {
      // Narrow Vertical Phone Screen
      const mobileDistance = 15.5 + (0.75 - aspect) * 8.0;
      targetZoom = Math.max(16.5, Math.min(21.0, mobileDistance));
      if (flowerGroup) {
        flowerGroup.position.set(0, -0.1, 0); // Center
        flowerGroup.scale.set(0.92, 0.92, 0.92);
      }
    } else if (aspect < 1.1) {
      targetZoom = 15.0;
      if (flowerGroup) {
        flowerGroup.position.set(0, -0.15, 0);
        flowerGroup.scale.set(0.96, 0.96, 0.96);
      }
    } else {
      targetZoom = 14.0;
      if (flowerGroup) {
        flowerGroup.position.set(0, -0.2, 0);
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
  // 12. Main Animation Loop
  // -------------------------------------------------------------
  function animate() {
    requestAnimationFrame(animate);

    const delta = clock.getDelta();
    const elapsed = clock.getElapsedTime();

    currentRotation.x += (targetRotation.x - currentRotation.x) * 0.08;
    currentRotation.y += (targetRotation.y - currentRotation.y) * 0.08;
    currentZoom += (targetZoom - currentZoom) * 0.08;

    if (isAutoRotating) {
      targetRotation.y += 0.0035;
    }

    camera.position.z = currentZoom;
    flowerGroup.rotation.x = currentRotation.x;
    flowerGroup.rotation.y = currentRotation.y;

    const sway = Math.sin(elapsed * 1.2) * 0.035;
    flowerGroup.rotation.z = sway;
    if (leavesGroup) {
      leavesGroup.children.forEach((leaf, idx) => {
        leaf.rotation.z = Math.sin(elapsed * 1.5 + idx) * 0.04;
      });
    }

    updateBloomAnimation(elapsed);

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
