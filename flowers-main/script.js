/**
 * BELLIS PERENNIS - PROCEDURAL 3D DAISY SIMULATION (STABLE & CENTERED)
 */

(function () {
  'use strict';

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  let scene, camera, renderer, clock;
  let flowerGroup, mainStemMesh;
  const daisies = [];
  let leavesGroup;
  let sporeParticles, sporeGeo;
  const SPORE_COUNT = 400;

  let fxCanvas, fxCtx;
  let fxWidth = window.innerWidth;
  let fxHeight = window.innerHeight;
  const particles2D = [];

  // 360° Rotation & Camera State
  let isDragging = false;
  let previousMousePosition = { x: 0, y: 0 };
  let targetRotation = { x: 0.48, y: 0.0 };
  let currentRotation = { x: 0.48, y: 0.0 };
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

  let isBlooming = false;
  let bloomStartTime = 0;
  const BLOOM_DURATION = 2.0;
  let currentBloomValue = 1.0;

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
    radGrad.add
