/**
 * Unified 60FPS 3D Scene: Deep Mysterious Black Hole + Massive Minecraft Space Station
 * ------------------------------------------------------------------------------------
 * Everything lives in ONE shared THREE.Scene with unified camera perspective,
 * volumetric fog, shared cosmic dust particles, and physically cohesive lighting:
 * - Zero heavy 96-step raymarching -> silky smooth 60 FPS on integrated GPUs
 * - Deep, layered 3D Black Hole: pitch-black event horizon sphere, razor-sharp
 *   double Einstein photon ring, curved upper/lower gravitational lensing arches,
 *   3-layer volumetric Keplerian accretion disk, atmospheric abyssal halo,
 *   and 2,200 3D orbiting plasma dust motes
 * - Monumental Minecraft-style Space Station (~38 units wide) built with genuine
 *   16x16 pixel-art NearestFilter CanvasTextures:
 *   giant rotating habitation ring, towering central observatory spire,
 *   illuminated drydock hangar bay with docked voxel freighter, 4 huge solar wings,
 *   gantry cranes, energy conduits, and 8 authentic Minecraft-proportioned
 *   (8x8 head / 8x12 torso / 4x12 limbs) working astronauts + cube drones
 * - Interactive drag-to-orbit & scroll-to-zoom camera for patient scene inspection
 */
(function () {
  "use strict";

  const canvas = document.getElementById("scene-canvas");
  if (!canvas || typeof window.THREE === "undefined") return;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03050c);
  scene.fog = new THREE.FogExp2(0x040711, 0.0046);

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.2, 420);

  // Soft circular glow sprite for pinpoint stars & floating cosmic dust (eliminates square GL_POINTS!)
  function makeSoftGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0.0, "rgba(255,255,255,1)");
    g.addColorStop(0.28, "rgba(255,248,232,0.72)");
    g.addColorStop(0.65, "rgba(180,200,240,0.16)");
    g.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }
  const softGlowTex = makeSoftGlowTexture();

  /* ==========================================================================
     1. Procedural 16x16 Minecraft Pixel-Art Texture Factory (NearestFilter!)
     ========================================================================== */
  function makePixelTexture(size, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  function seededRand(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Pixel-art block textures inspired by Minecraft Space / Sci-Fi resource packs
  const texHullPlate = makePixelTexture(16, (ctx, s) => {
    const r = seededRand(11);
    ctx.fillStyle = "#c8cfd8";
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const v = Math.floor(194 + (r() - 0.5) * 18);
        ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Crisp Minecraft panel seam & corner rivets
    ctx.fillStyle = "#8a94a3";
    ctx.fillRect(0, 0, s, 1);
    ctx.fillRect(0, 0, 1, s);
    ctx.fillStyle = "#e2e7ee";
    ctx.fillRect(1, 1, s - 2, 1);
    ctx.fillRect(1, 1, 1, s - 2);
    ctx.fillStyle = "#6c7584";
    ctx.fillRect(2, 2, 1, 1);
    ctx.fillRect(s - 3, 2, 1, 1);
    ctx.fillRect(2, s - 3, 1, 1);
    ctx.fillRect(s - 3, s - 3, 1, 1);
  });

  const texDarkArmor = makePixelTexture(16, (ctx, s) => {
    const r = seededRand(29);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const v = Math.floor(42 + (r() - 0.5) * 14);
        ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = "#191e27";
    ctx.fillRect(0, 0, s, 1);
    ctx.fillRect(0, 0, 1, s);
    ctx.fillRect(0, 8, s, 1);
    ctx.fillStyle = "#485263";
    ctx.fillRect(1, 1, s - 2, 1);
    ctx.fillRect(1, 9, s - 2, 1);
  });

  const texTruss = makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = "#1d222c";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#4a5363";
    ctx.fillRect(0, 0, s, 2);
    ctx.fillRect(0, s - 2, s, 2);
    ctx.fillRect(0, 0, 2, s);
    ctx.fillRect(s - 2, 0, 2, s);
    // Diagonal pixel girder X
    for (let i = 2; i < s - 2; i++) {
      ctx.fillStyle = "#3a4250";
      ctx.fillRect(i, i, 2, 1);
      ctx.fillRect(s - 2 - i, i, 2, 1);
    }
  });

  const texHazard = makePixelTexture(16, (ctx, s) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const band = ((x + y) >> 2) & 1;
        ctx.fillStyle = band ? "#d49a2a" : "#1f232b";
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, 0, s, 1);
    ctx.fillRect(0, s - 1, s, 1);
  });

  const texSolar = makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = "#142642";
    ctx.fillRect(0, 0, s, s);
    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 4; gx++) {
        ctx.fillStyle = (gx + gy) % 2 === 0 ? "#1b3963" : "#183358";
        ctx.fillRect(gx * 4 + 1, gy * 4 + 1, 3, 3);
        ctx.fillStyle = "#2b5b94";
        ctx.fillRect(gx * 4 + 1, gy * 4 + 1, 2, 1);
      }
    }
    // Fine gold/silver busbar grid
    ctx.fillStyle = "#5c6d82";
    ctx.fillRect(0, 0, s, 1);
    ctx.fillRect(0, 8, s, 1);
    ctx.fillRect(0, 0, 1, s);
    ctx.fillRect(8, 0, 1, s);
  }, 2, 4);

  const texWindowBand = makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = "#262d38";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#485263";
    ctx.fillRect(0, 0, s, 2);
    ctx.fillRect(0, s - 2, s, 2);
    // Warm Minecraft lantern-lit cabin windows
    const wins = [2, 6, 10, 13];
    wins.forEach((wx, idx) => {
      const lit = idx !== 2;
      ctx.fillStyle = lit ? "#ffd584" : "#3a4b63";
      ctx.fillRect(wx, 4, 2, 7);
      if (lit) {
        ctx.fillStyle = "#fff4d2";
        ctx.fillRect(wx, 5, 1, 3);
      }
    });
  });

  const texCrate = makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = "#b86b35";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#7a421d";
    ctx.fillRect(0, 0, s, 2);
    ctx.fillRect(0, s - 2, s, 2);
    ctx.fillRect(0, 0, 2, s);
    ctx.fillRect(s - 2, 0, 2, s);
    ctx.fillStyle = "#d9894a";
    ctx.fillRect(3, 3, s - 6, 2);
    ctx.fillRect(3, 11, s - 6, 2);
    ctx.fillStyle = "#2b2f38";
    ctx.fillRect(6, 6, 4, 4);
  });

  const texEnergyCore = makePixelTexture(16, (ctx, s) => {
    ctx.fillStyle = "#2c8da8";
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = "#6ce8ff";
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = "#d9fbff";
    ctx.fillRect(5, 5, 6, 6);
    ctx.fillStyle = "#194f63";
    ctx.fillRect(0, 0, s, 1);
    ctx.fillRect(0, s - 1, s, 1);
    ctx.fillRect(0, 0, 1, s);
    ctx.fillRect(s - 1, 0, 1, s);
  });

  const texGoldFoil = makePixelTexture(16, (ctx, s) => {
    const r = seededRand(88);
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const t = r();
        ctx.fillStyle = t > 0.65 ? "#e0b65c" : t > 0.3 ? "#bd903b" : "#966d27";
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  // Shared station PBR materials (calibrated so black hole rim light & dark shadows unify the scene!)
  const stationMats = {
    hull: new THREE.MeshStandardMaterial({ map: texHullPlate, roughness: 0.58, metalness: 0.22 }),
    dark: new THREE.MeshStandardMaterial({ map: texDarkArmor, roughness: 0.64, metalness: 0.35 }),
    truss: new THREE.MeshStandardMaterial({ map: texTruss, roughness: 0.72, metalness: 0.42 }),
    hazard: new THREE.MeshStandardMaterial({ map: texHazard, roughness: 0.55, metalness: 0.15 }),
    solar: new THREE.MeshStandardMaterial({
      map: texSolar,
      roughness: 0.28,
      metalness: 0.52,
      emissive: 0x091a33,
      emissiveIntensity: 0.45
    }),
    windowBand: new THREE.MeshStandardMaterial({
      map: texWindowBand,
      emissiveMap: texWindowBand,
      emissive: 0xffd07a,
      emissiveIntensity: 1.05,
      roughness: 0.4
    }),
    warmGlow: new THREE.MeshStandardMaterial({
      color: 0xffe4a8,
      emissive: 0xffbe55,
      emissiveIntensity: 1.65,
      roughness: 0.25
    }),
    cyanGlow: new THREE.MeshStandardMaterial({
      map: texEnergyCore,
      emissiveMap: texEnergyCore,
      emissive: 0x4de8ff,
      emissiveIntensity: 1.45,
      roughness: 0.22
    }),
    redBeacon: new THREE.MeshStandardMaterial({
      color: 0xff5a5a,
      emissive: 0xff2e2e,
      emissiveIntensity: 2.0,
      roughness: 0.25
    }),
    greenBeacon: new THREE.MeshStandardMaterial({
      color: 0x6dffaa,
      emissive: 0x22e077,
      emissiveIntensity: 1.7,
      roughness: 0.25
    }),
    crate: new THREE.MeshStandardMaterial({ map: texCrate, roughness: 0.68, metalness: 0.1 }),
    gold: new THREE.MeshStandardMaterial({ map: texGoldFoil, roughness: 0.36, metalness: 0.62 }),
    tether: new THREE.MeshStandardMaterial({
      color: 0xd8d2c5,
      emissive: 0x615b52,
      emissiveIntensity: 0.45,
      roughness: 0.6
    }),
    spark: new THREE.MeshBasicMaterial({ color: 0xffe8a3 }),
    puff: new THREE.MeshBasicMaterial({ color: 0xd8eeff, transparent: true, opacity: 0.7 })
  };

  /* ==========================================================================
     2. Authentic Minecraft Pixel-Art Astronaut Factory
        True MC Steve proportions: Head 8x8x8, Torso 8x12x4, Arms/Legs 4x12x4
     ========================================================================== */
  function makeMcSuitMats(accentHex) {
    // Helmet Front (8x8 pixel art: white helmet rim + reflective dark visor + pixel eyes + glint!)
    const headFront = makePixelTexture(8, (ctx) => {
      ctx.fillStyle = "#e6ebf2";
      ctx.fillRect(0, 0, 8, 8);
      // Helmet outer shading
      ctx.fillStyle = "#bcc5d1";
      ctx.fillRect(0, 0, 8, 1);
      ctx.fillRect(0, 7, 8, 1);
      // Recessed dark golden-indigo space visor (6x4)
      ctx.fillStyle = "#161d2b";
      ctx.fillRect(1, 2, 6, 4);
      ctx.fillStyle = "#222e42";
      ctx.fillRect(1, 2, 6, 1);
      // Subtle pixel-art eyes peeking through visor!
      ctx.fillStyle = "#8fd3ff";
      ctx.fillRect(2, 4, 1, 1);
      ctx.fillRect(5, 4, 1, 1);
      // Classic bright specular glint pixel
      ctx.fillStyle = "#fff9e8";
      ctx.fillRect(1, 2, 2, 1);
      // Chin mic accent
      ctx.fillStyle = accentHex;
      ctx.fillRect(3, 6, 2, 1);
    });

    const headSide = makePixelTexture(8, (ctx) => {
      ctx.fillStyle = "#dde3ec";
      ctx.fillRect(0, 0, 8, 8);
      ctx.fillStyle = "#b5bfcc";
      ctx.fillRect(0, 0, 8, 1);
      ctx.fillRect(0, 7, 8, 1);
      // Side ear comm module
      ctx.fillStyle = accentHex;
      ctx.fillRect(2, 3, 4, 3);
      ctx.fillStyle = "#28303e";
      ctx.fillRect(3, 4, 2, 1);
    });

    const headTop = makePixelTexture(8, (ctx) => {
      ctx.fillStyle = "#e6ebf2";
      ctx.fillRect(0, 0, 8, 8);
      ctx.fillStyle = accentHex;
      ctx.fillRect(3, 0, 2, 8);
      ctx.fillStyle = "#c0c8d4";
      ctx.fillRect(0, 0, 8, 1);
      ctx.fillRect(0, 7, 8, 1);
    });

    const torsoFront = makePixelTexture(8, (ctx) => {
      ctx.fillStyle = "#e4e9f0";
      ctx.fillRect(0, 0, 8, 8);
      // Shoulder straps & belt
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 8, 1);
      ctx.fillRect(0, 6, 8, 1);
      // Chest control unit with pixel LEDs
      ctx.fillStyle = "#485263";
      ctx.fillRect(2, 2, 4, 3);
      ctx.fillStyle = "#5eeeff";
      ctx.fillRect(2, 2, 2, 1);
      ctx.fillStyle = "#ff5e5e";
      ctx.fillRect(5, 2, 1, 1);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(3, 4, 2, 1);
    });

    const limbTex = makePixelTexture(8, (ctx) => {
      ctx.fillStyle = "#dfe5ee";
      ctx.fillRect(0, 0, 8, 8);
      // Shoulder/hip accent band
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 1, 8, 2);
      // Dark glove / boot cuff at bottom
      ctx.fillStyle = "#2c3340";
      ctx.fillRect(0, 6, 8, 2);
    });

    const packTex = makePixelTexture(8, (ctx) => {
      ctx.fillStyle = "#b8c1cf";
      ctx.fillRect(0, 0, 8, 8);
      ctx.fillStyle = "#2a313e";
      ctx.fillRect(3, 0, 2, 8);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 1, 8, 2);
      ctx.fillStyle = "#56e8ff";
      ctx.fillRect(1, 5, 1, 1);
      ctx.fillRect(6, 5, 1, 1);
    });

    const mSide = new THREE.MeshStandardMaterial({ map: headSide, roughness: 0.45, metalness: 0.12 });
    const mTop = new THREE.MeshStandardMaterial({ map: headTop, roughness: 0.45, metalness: 0.12 });
    const mFront = new THREE.MeshStandardMaterial({ map: headFront, roughness: 0.32, metalness: 0.25 });
    return {
      headMats: [mSide, mSide, mTop, mSide, mFront, mSide],
      torso: new THREE.MeshStandardMaterial({ map: torsoFront, roughness: 0.48, metalness: 0.1 }),
      limb: new THREE.MeshStandardMaterial({ map: limbTex, roughness: 0.5, metalness: 0.1 }),
      pack: new THREE.MeshStandardMaterial({ map: packTex, roughness: 0.52, metalness: 0.2 })
    };
  }

  const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

  function createMinecraftAstronaut(accentHex, scale = 0.075) {
    // 1 pixel = scale units => total height = 32 pixels * 0.075 = 2.4 units (or smaller relative to megastructure)
    const p = scale;
    const m = makeMcSuitMats(accentHex);
    const root = new THREE.Group();

    // Classic Minecraft Steve proportions: Legs 12px, Torso 12px, Head 8px (origin at hip y=0)
    const head = new THREE.Group();
    head.position.set(0, 12 * p, 0);
    const headMesh = new THREE.Mesh(UNIT_BOX, m.headMats);
    headMesh.scale.set(8 * p, 8 * p, 8 * p);
    headMesh.position.set(0, 4 * p, 0);
    head.add(headMesh);
    root.add(head);

    // Torso (8x12x4)
    const torso = new THREE.Mesh(UNIT_BOX, m.torso);
    torso.scale.set(8 * p, 12 * p, 4 * p);
    torso.position.set(0, 6 * p, 0);
    root.add(torso);

    // Oxygen Backpack (6x9x3) on back (-Z)
    const pack = new THREE.Mesh(UNIT_BOX, m.pack);
    pack.scale.set(6.5 * p, 9 * p, 3.2 * p);
    pack.position.set(0, 6.8 * p, -3.5 * p);
    root.add(pack);

    // Left Arm (4x12x4, pivots at shoulder y=10p)
    const leftArm = new THREE.Group();
    leftArm.position.set(-6 * p, 10 * p, 0);
    const laMesh = new THREE.Mesh(UNIT_BOX, m.limb);
    laMesh.scale.set(4 * p, 12 * p, 4 * p);
    laMesh.position.set(0, -4 * p, 0);
    leftArm.add(laMesh);
    root.add(leftArm);

    // Right Arm (4x12x4)
    const rightArm = new THREE.Group();
    rightArm.position.set(6 * p, 10 * p, 0);
    const raMesh = new THREE.Mesh(UNIT_BOX, m.limb);
    raMesh.scale.set(4 * p, 12 * p, 4 * p);
    raMesh.position.set(0, -4 * p, 0);
    rightArm.add(raMesh);
    root.add(rightArm);

    // Left Leg (4x12x4, pivots at hip y=0)
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-2 * p, 0, 0);
    const llMesh = new THREE.Mesh(UNIT_BOX, m.limb);
    llMesh.scale.set(4 * p, 12 * p, 4 * p);
    llMesh.position.set(0, -6 * p, 0);
    leftLeg.add(llMesh);
    root.add(leftLeg);

    // Right Leg (4x12x4)
    const rightLeg = new THREE.Group();
    rightLeg.position.set(2 * p, 0, 0);
    const rlMesh = new THREE.Mesh(UNIT_BOX, m.limb);
    rlMesh.scale.set(4 * p, 12 * p, 4 * p);
    rlMesh.position.set(0, -6 * p, 0);
    rightLeg.add(rlMesh);
    root.add(rightLeg);

    return { root, head, leftArm, rightArm, leftLeg, rightLeg, p };
  }

  /* ==========================================================================
     3. Deep, Mysterious, Silky-Layered 3D Black Hole (Zero Moiré / Zero Ripples!)
        Warm champagne-ivory -> amber-gold -> smoky bronze -> abyssal midnight blue
     ========================================================================== */
  const BH_POS = new THREE.Vector3(19.5, 4.2, -52);
  const BH_RADIUS = 12.2;
  const bhGroup = new THREE.Group();
  bhGroup.position.copy(BH_POS);
  scene.add(bhGroup);

  // Layer A: Bottomless Pitch-Black Event Horizon Sphere (explicit opaque depth occluder!)
  const horizonMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    depthWrite: true,
    depthTest: true,
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 8.0);
        vec3 rim = vec3(1.0, 0.88, 0.68) * fresnel * 0.42;
        gl_FragColor = vec4(rim, 1.0);
      }
    `
  });
  const horizonSphere = new THREE.Mesh(new THREE.SphereGeometry(BH_RADIUS, 56, 40), horizonMat);
  bhGroup.add(horizonSphere);

  // Layer B: Silky Camera-Facing Gravitational Lensing Halo (Smooth Einstein rings + curved plasma arches + deep nebula glow)
  const lensingUniforms = { uTime: { value: 0 } };
  const lensingMat = new THREE.ShaderMaterial({
    uniforms: lensingUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbmSmooth(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p = p * 2.02 + vec2(13.7, 29.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        // Match the 3D accretion disk tilt (~17deg counter-clockwise)
        float tilt = 0.30;
        float ct = cos(tilt), st = sin(tilt);
        vec2 p = vec2(vUv.x * ct + vUv.y * st, -vUv.x * st + vUv.y * ct);
        float r = length(p);
        if (r > 0.995) discard;

        float rEdge = 0.244;
        float ang = atan(p.y, p.x);

        // Seamless periodic azimuthal coordinates for smooth flowing plasma along the lensed arches
        float flow = ang - uTime * 0.24;
        vec2 aDir = vec2(cos(flow), sin(flow));
        vec2 aDir2 = vec2(cos(flow * 2.0), sin(flow * 2.0));
        float silkyFlow = fbmSmooth(aDir * 2.4 + vec2(r * 6.0, 0.0));
        float fineFlow = fbmSmooth(aDir2 * 3.8 + vec2(r * 12.0, 1.7));

        // 1. Razor-sharp Einstein Inner Photon Ring + delicate secondary ring (NO wavy ripples!)
        float innerPhoton = exp(-pow((r - rEdge * 1.018) * 92.0, 2.0));
        float secondaryPhoton = exp(-pow((r - rEdge * 1.095) * 72.0, 2.0)) * 0.34;
        float outsideShadow = smoothstep(rEdge * 0.97, rEdge * 1.04, r);

        // 2. Silky Gravitational Lensing Upper & Lower Arches (Gargantua-style smooth arcs)
        float upperArcMask = smoothstep(-0.02, 0.22, p.y);
        float lowerArcMask = smoothstep(0.01, -0.22, p.y);

        // Upper lensed arch: luminous, stratified into 2 silky nested arcs without zebra ringing
        float uBand1 = exp(-pow((r - (rEdge * 1.19 + 0.018 * max(-p.x, 0.0))) / 0.042, 2.0));
        float uBand2 = exp(-pow((r - (rEdge * 1.31 + 0.024 * max(-p.x, 0.0))) / 0.072, 2.0)) * 0.62;
        float upperArch = (uBand1 + uBand2) * upperArcMask * (0.68 + 0.45 * silkyFlow) * (0.78 + 0.32 * fineFlow);

        // Lower lensed arch: thinner, mysterious amber-silver glow curving underneath
        float lBand = exp(-pow((r - rEdge * 1.16) / 0.036, 2.0));
        float lowerArch = lBand * lowerArcMask * (0.62 + 0.48 * silkyFlow) * 0.56;

        // 3. Relativistic Doppler asymmetry with soft-knee roll-off (preserves silky filaments, no white blowout!)
        float doppler = 0.68 + 0.44 * smoothstep(-0.36, 0.36, -p.x);
        float throatGlow = exp(-length(p - vec2(-rEdge * 1.14, 0.02)) * 6.4) * 0.22 * outsideShadow;

        // 4. Deep mysterious abyssal outer atmosphere (warm amber near core -> deep midnight-indigo mist far out)
        float nearCorona = exp(-(r - rEdge) * 6.8) * outsideShadow * 0.26 * doppler;
        float deepMist = exp(-(r - rEdge) * 2.4) * outsideShadow * 0.34;

        // Spectral color grading: Abyssal Indigo -> Smoky Bronze -> Warm Amber-Gold -> Incandescent Ivory
        vec3 colIndigo = vec3(0.10, 0.16, 0.34);
        vec3 colBronze = vec3(0.68, 0.44, 0.24);
        vec3 colChampagne = vec3(0.95, 0.80, 0.58);
        vec3 colIvory = vec3(1.0, 0.95, 0.85);

        float archLum = (upperArch * 0.78 + lowerArch * 0.82 + throatGlow) * doppler;
        archLum = archLum / (1.0 + 0.45 * archLum); // Soft highlight compression preserves filament texture
        float ringLum = (innerPhoton * 1.25 + secondaryPhoton) * doppler;
        ringLum = ringLum / (1.0 + 0.28 * ringLum);

        vec3 archCol = mix(colBronze, colChampagne, smoothstep(0.06, 0.58, archLum));
        archCol = mix(archCol, colIvory, smoothstep(0.55, 1.05, archLum));

        vec3 col = colIndigo * deepMist
                 + colBronze * nearCorona * 0.75
                 + archCol * archLum
                 + colIvory * ringLum;

        // Ultra-smooth edge fade to zero well before quad border (zero circular cutoff!)
        float quadFade = pow(smoothstep(0.98, 0.32, r), 1.85);
        gl_FragColor = vec4(col * quadFade, 1.0);
      }
    `
  });
  const lensingPlane = new THREE.Mesh(new THREE.PlaneGeometry(BH_RADIUS * 8.2, BH_RADIUS * 8.2), lensingMat);
  bhGroup.add(lensingPlane);

  // Layer C: 4-Layer Volumetric 3D Accretion Disk (Band-limited silky filaments — ZERO moiré dots!)
  const diskTiltGroup = new THREE.Group();
  diskTiltGroup.rotation.set(0.24, 0.0, 0.30);
  bhGroup.add(diskTiltGroup);

  function createAccretionDiskMat(cfg) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: cfg.speed },
        uOpacity: { value: cfg.opacity },
        uSeed: { value: cfg.seed },
        uCoreCol: { value: new THREE.Color(cfg.coreCol) },
        uMidCol: { value: new THREE.Color(cfg.midCol) },
        uOuterCol: { value: new THREE.Color(cfg.outerCol) }
      },
      transparent: true,
      depthWrite: false,
      blending: cfg.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vLocalPos;
        void main() {
          vLocalPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        varying vec2 vLocalPos;
        uniform float uTime;
        uniform float uSpeed;
        uniform float uOpacity;
        uniform float uSeed;
        uniform vec3 uCoreCol;
        uniform vec3 uMidCol;
        uniform vec3 uOuterCol;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm3(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p = p * 2.03 + vec2(11.3, 27.1);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          float r = length(vLocalPos);
          float rIn = 12.8;
          float rOut = 54.0;
          if (r < rIn || r > rOut) discard;

          float rn = (r - rIn) / (rOut - rIn);
          float innerFade = smoothstep(0.0, 0.055, rn);
          float outerFade = pow(1.0 - rn, 1.85);

          // Smooth Keplerian differential rotation
          float phi = atan(vLocalPos.y, vLocalPos.x);
          float omega = (0.72 / pow(rn + 0.18, 1.08)) * uSpeed;
          float fp = phi - uTime * omega + uSeed;

          vec2 d1 = vec2(cos(fp), sin(fp));
          vec2 d2 = vec2(cos(fp * 2.0 + rn * 5.2), sin(fp * 2.0 + rn * 5.2));
          vec2 d3 = vec2(cos(fp * 3.0 - rn * 7.8), sin(fp * 3.0 - rn * 7.8));

          // Band-limited silky plasma lanes & dark dust channels (NO high-freq dot aliasing!)
          float swirl = fbm3(vec2(rn * 5.5, uSeed) + d1 * 1.9);
          float bands = 0.5 + 0.5 * sin(rn * 26.0 + swirl * 4.2 - uTime * 0.45);
          float subBands = 0.5 + 0.5 * sin(rn * 12.0 - swirl * 2.8);
          float plasma = fbm3(vec2(rn * 8.5, swirl * 1.8) + d2 * 2.4);
          float dustCut = smoothstep(0.20, 0.78, fbm3(vec2(rn * 10.0, 2.4) + d3 * 2.1));

          // Smooth relativistic left-throat Doppler boost (controlled so filaments stay silky & crisp)
          float doppler = 0.58 + 0.58 * smoothstep(-22.0, 24.0, -vLocalPos.x);
          float innerHot = exp(-rn * 7.2);

          float structure = (0.32 + 0.84 * plasma) * mix(0.35, 1.0, bands * 0.55 + subBands * 0.45);
          float lum = (structure * (0.42 + 0.78 * dustCut) + innerHot * 1.05) * doppler;
          lum = lum / (1.0 + 0.35 * lum);

          vec3 col = mix(uOuterCol, uMidCol, smoothstep(0.04, 0.48, lum * 0.62 + (1.0 - rn) * 0.22));
          col = mix(col, uCoreCol, smoothstep(0.55, 1.15, lum * 0.68 + innerHot * 0.45));
          col *= lum * 1.05;

          float alpha = clamp(innerFade * outerFade * (0.24 + 0.72 * structure * dustCut + innerHot * 0.45) * uOpacity, 0.0, 0.94);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
  }

  const diskGeo = new THREE.RingGeometry(12.7, 54.2, 128, 16);
  const diskMats = [];

  // 4 vertically stacked volumetric layers for real 3D thickness from EVERY orbit angle!
  [
    { y: -0.95, speed: 0.48, opacity: 0.78, seed: 1.1, coreCol: 0xd9a86c, midCol: 0x5c3e26, outerCol: 0x0b1020, additive: false },
    { y: -0.25, speed: 0.72, opacity: 0.85, seed: 3.7, coreCol: 0xfff2d6, midCol: 0xc98c4a, outerCol: 0x1a1e33, additive: true },
    { y: 0.35, speed: 0.94, opacity: 0.68, seed: 7.4, coreCol: 0xfff8ea, midCol: 0xe3b476, outerCol: 0x242840, additive: true },
    { y: 1.05, speed: 0.62, opacity: 0.36, seed: 11.9, coreCol: 0xffe4b8, midCol: 0x8f6642, outerCol: 0x10182d, additive: true }
  ].forEach((cfg) => {
    const mat = createAccretionDiskMat(cfg);
    diskMats.push(mat);
    const mesh = new THREE.Mesh(diskGeo, mat);
    mesh.rotation.x = Math.PI * 0.5;
    mesh.position.y = cfg.y;
    diskTiltGroup.add(mesh);
  });

  /* ==========================================================================
     4. Unified Deep-Space Starfield & Shared Cosmic Dust Motes
        (Shared across BOTH the distant Black Hole AND foreground Space Station!)
     ========================================================================== */
  // Distant crisp starfield dome
  const starCount = 1500;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const randStar = seededRand(2026);
  for (let i = 0; i < starCount; i++) {
    const theta = randStar() * Math.PI * 2;
    const phi = Math.acos(2 * randStar() - 1);
    const dist = 135 + randStar() * 140;
    starPos[i * 3] = dist * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = dist * Math.cos(phi);
    starPos[i * 3 + 2] = dist * Math.sin(phi) * Math.sin(theta);

    const bright = 0.35 + randStar() * 0.65;
    const warm = randStar() > 0.45;
    starCol[i * 3] = bright * (warm ? 1.0 : 0.82);
    starCol[i * 3 + 1] = bright * (warm ? 0.96 : 0.88);
    starCol[i * 3 + 2] = bright * (warm ? 0.88 : 1.0);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  scene.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 1.45,
        map: softGlowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    )
  );

  // Orbiting 3D Accretion Dust & Foreground Ambient Space Motes (bridges BH & Station visually!)
  const dustCount = 1400;
  const dustPos = new Float32Array(dustCount * 3);
  const dustData = [];
  const randDust = seededRand(777);
  for (let i = 0; i < dustCount; i++) {
    const isForeground = i < 160;
    if (isForeground) {
      // Drifting gently around the Space Station's left/lower flank (never projecting over the black hole void!)
      const x = -28 + randDust() * 22;
      const y = -11 + randDust() * 14;
      const z = -6 + randDust() * 16;
      dustPos[i * 3] = x;
      dustPos[i * 3 + 1] = y;
      dustPos[i * 3 + 2] = z;
      dustData.push({ fg: true, x, y, z, vx: 0.12 + randDust() * 0.14, phase: randDust() * 6.28 });
    } else {
      // Orbiting tightly along the black hole's tilted accretion disk plane
      const r = 15.6 + Math.pow(randDust(), 1.35) * 38.0;
      const angle = randDust() * Math.PI * 2;
      const yOff = (randDust() - 0.5) * (0.28 + (r - 15.6) * 0.025);
      const speed = (0.35 + randDust() * 0.22) / Math.pow(r * 0.09, 1.15);
      dustData.push({ fg: false, r, angle, yOff, speed });
    }
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: 0xffdfb0,
      size: 0.52,
      map: softGlowTex,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  scene.add(dustPoints);

  /* ==========================================================================
     5. Physically Cohesive Lighting (Warm Amber Black Hole Rim + Deep Shadow Side!)
     ========================================================================== */
  // Deep cavernous cosmic ambient so shadow faces drop into mysterious midnight blue-black
  scene.add(new THREE.HemisphereLight(0x3a527a, 0x070912, 0.32));

  // Primary Warm Champagne-Amber Key/Rim Light shining DIRECTLY from the Black Hole!
  const bhSunLight = new THREE.DirectionalLight(0xffcf87, 3.15);
  bhSunLight.position.set(22, 10, -48);
  scene.add(bhSunLight);

  // Subtle cool midnight-blue bounce on the dark front-left flank so pixel textures stay crisp
  const coolFill = new THREE.DirectionalLight(0x4668a0, 0.44);
  coolFill.position.set(-22, 8, 26);
  scene.add(coolFill);

  // Warm accretion bounce grazing the station's starboard/black-hole-facing flank
  const bhBounceLight = new THREE.PointLight(0xffb964, 2.8, 52);
  bhBounceLight.position.set(10, 2, -10);
  scene.add(bhBounceLight);

  // Warm local point lights inside the massive Space Station's hangar & core ring
  const hangarLight = new THREE.PointLight(0xffc96b, 2.6, 28);
  hangarLight.position.set(-16.5, -1.5, 6.5);
  scene.add(hangarLight);

  const coreCyanLight = new THREE.PointLight(0x4be3ff, 1.9, 24);
  coreCyanLight.position.set(-6.5, -1.5, 6.0);
  scene.add(coreCyanLight);

  /* ==========================================================================
     6. MASSIVE Minecraft-Style Orbital Space Station ("庞大且繁忙的空间站")
        Framed heroically in foreground-left so the colossal Black Hole looms clear on the right!
     ========================================================================== */
  const stationRoot = new THREE.Group();
  stationRoot.position.set(-7.6, -1.6, 4.2);
  stationRoot.rotation.set(0.13, 0.32, -0.07);
  scene.add(stationRoot);

  function addBlk(parent, w, h, d, x, y, z, mat) {
    const m = new THREE.Mesh(UNIT_BOX, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  // --- 6A. Towering Central Command Spire (16 units tall!) ---
  const spire = new THREE.Group();
  stationRoot.add(spire);

  // Armored core shaft
  addBlk(spire, 3.2, 11.2, 3.2, 0, 0, 0, stationMats.hull);
  addBlk(spire, 3.6, 1.0, 3.6, 0, 3.2, 0, stationMats.dark);
  addBlk(spire, 3.6, 1.0, 3.6, 0, -3.2, 0, stationMats.dark);
  addBlk(spire, 3.45, 1.4, 3.45, 0, 1.2, 0, stationMats.windowBand);
  addBlk(spire, 3.45, 1.4, 3.45, 0, -1.2, 0, stationMats.windowBand);

  // Upper Observatory Bridge Deck (multi-tiered Minecraft citadel)
  addBlk(spire, 4.6, 1.4, 4.6, 0, 5.4, 0, stationMats.dark);
  addBlk(spire, 4.2, 1.3, 4.2, 0, 6.7, 0, stationMats.windowBand);
  addBlk(spire, 3.2, 1.0, 3.2, 0, 7.8, 0, stationMats.hull);
  addBlk(spire, 2.0, 0.8, 2.0, 0, 8.7, 0, stationMats.dark);
  // Twin communication spires & rotating deep-space radar array
  addBlk(spire, 0.28, 3.4, 0.28, -0.8, 10.6, 0.5, stationMats.truss);
  addBlk(spire, 0.28, 2.6, 0.28, 0.8, 10.2, -0.5, stationMats.truss);

  const mainRadar = new THREE.Group();
  mainRadar.position.set(0, 9.4, 0);
  addBlk(mainRadar, 0.4, 1.2, 0.4, 0, 0.5, 0, stationMats.dark);
  addBlk(mainRadar, 2.6, 1.3, 0.25, 0, 1.3, 0.35, stationMats.hull);
  addBlk(mainRadar, 1.9, 0.85, 0.3, 0, 1.3, 0.42, stationMats.gold);
  addBlk(mainRadar, 0.25, 0.25, 1.1, 0, 1.3, 0.95, stationMats.cyanGlow);
  spire.add(mainRadar);

  // Lower Deep-Core Energy Reactor & Gravity Stabilizer
  addBlk(spire, 4.2, 1.2, 4.2, 0, -5.8, 0, stationMats.dark);
  addBlk(spire, 3.0, 2.2, 3.0, 0, -7.2, 0, stationMats.cyanGlow);
  addBlk(spire, 3.8, 0.7, 3.8, 0, -6.5, 0, stationMats.truss);
  addBlk(spire, 3.8, 0.7, 3.8, 0, -7.9, 0, stationMats.truss);
  addBlk(spire, 2.0, 1.6, 2.0, 0, -9.0, 0, stationMats.dark);

  // --- 6B. Giant Slowly Rotating Centrifugal Habitation Ring (16 segments, radius 7.8!) ---
  const habRing = new THREE.Group();
  habRing.position.set(0, 0.4, 0);
  stationRoot.add(habRing);

  const RING_SEGS = 16;
  const RING_R = 7.8;
  for (let i = 0; i < RING_SEGS; i++) {
    const a = (i / RING_SEGS) * Math.PI * 2;
    const seg = new THREE.Group();
    seg.position.set(Math.cos(a) * RING_R, 0, Math.sin(a) * RING_R);
    seg.rotation.y = -a;

    // Massive armored Minecraft habitat block module
    addBlk(seg, 1.9, 2.1, 3.15, 0, 0, 0, stationMats.hull);
    addBlk(seg, 2.06, 0.38, 3.24, 0, 0.92, 0, stationMats.dark);
    addBlk(seg, 2.06, 0.38, 3.24, 0, -0.92, 0, stationMats.dark);
    // Warm glowing cabin windows along outer & inner faces
    addBlk(seg, 2.04, 0.85, 2.4, 0, 0, 0, stationMats.windowBand);
    // Bulkhead collar between segments
    addBlk(seg, 2.18, 2.28, 0.32, 0, 0, 1.55, stationMats.truss);
    habRing.add(seg);

    // 4 Giant Radial Spoke Tunnels connecting ring to central spire
    if (i % 4 === 0) {
      const spoke = new THREE.Group();
      spoke.rotation.y = -a;
      addBlk(spoke, RING_R - 2.4, 0.95, 1.1, RING_R * 0.5, 0, 0, stationMats.truss);
      addBlk(spoke, RING_R - 2.8, 0.32, 0.45, RING_R * 0.5, 0.55, 0, stationMats.hull);
      habRing.add(spoke);
    }
  }

  // --- 6C. Colossal Horizontal Backbone Truss & Industrial Drydock Hangar Wing (Left-Front) ---
  const backbone = new THREE.Group();
  stationRoot.add(backbone);

  // Giant truss spine running 30 units wide from x = -15 to x = +15!
  addBlk(backbone, 30.0, 1.05, 1.25, 0, -3.5, 0, stationMats.truss);
  addBlk(backbone, 28.0, 0.28, 1.65, 0, -2.85, 0, stationMats.dark);
  // Glowing blue energy conduit running along the full spine
  addBlk(backbone, 27.0, 0.26, 0.26, 0, -3.5, 0.72, stationMats.cyanGlow);
  addBlk(backbone, 27.0, 0.26, 0.26, 0, -3.5, -0.72, stationMats.cyanGlow);

  // Massive Port-Side Drydock Hangar Bay & Cargo Deck (x = -14.5 .. -6.5)
  const hangar = new THREE.Group();
  hangar.position.set(-10.8, -2.5, 1.8);
  backbone.add(hangar);

  // Wide armored flight deck floor with hazard edges & illuminated runway strip
  addBlk(hangar, 8.6, 0.65, 6.2, 0, -0.65, 0, stationMats.dark);
  addBlk(hangar, 8.8, 0.25, 0.45, 0, -0.4, 3.15, stationMats.hazard);
  addBlk(hangar, 8.8, 0.25, 0.45, 0, -0.4, -3.15, stationMats.hazard);
  // Runway guide lights
  for (let rx = -3.4; rx <= 3.4; rx += 1.7) {
    addBlk(hangar, 0.55, 0.08, 0.18, rx, -0.28, 1.45, stationMats.cyanGlow);
    addBlk(hangar, 0.55, 0.08, 0.18, rx, -0.28, -1.45, stationMats.cyanGlow);
  }
  // Open Hangar Overhead Gantry Frame (makes the bay feel colossal & industrial!)
  [-3.8, 0, 3.8].forEach((gx) => {
    addBlk(hangar, 0.55, 4.4, 0.55, gx, 1.7, -2.7, stationMats.truss);
    addBlk(hangar, 0.55, 4.4, 0.55, gx, 1.7, 2.7, stationMats.truss);
    addBlk(hangar, 0.6, 0.55, 6.0, gx, 3.9, 0, stationMats.truss);
  });
  addBlk(hangar, 8.2, 0.4, 1.1, 0, 4.2, -2.5, stationMats.hull);
  // Hangar Control Tower on back-left corner
  addBlk(hangar, 2.4, 3.2, 2.2, -3.2, 1.2, -1.9, stationMats.hull);
  addBlk(hangar, 2.52, 0.9, 2.32, -3.2, 2.0, -1.9, stationMats.windowBand);

  // Stacked Minecraft Cargo Crates & Energy Containers on deck
  addBlk(hangar, 1.0, 1.0, 1.0, -2.2, 0.18, 1.8, stationMats.crate);
  addBlk(hangar, 1.0, 1.0, 1.0, -1.1, 0.18, 1.9, stationMats.crate);
  addBlk(hangar, 0.9, 0.9, 0.9, -1.65, 1.12, 1.85, stationMats.crate);
  addBlk(hangar, 0.85, 0.85, 0.85, 2.9, 0.12, 1.9, stationMats.cyanGlow);
  addBlk(hangar, 0.85, 0.85, 0.85, 2.9, 0.12, -1.9, stationMats.gold);

  // Docked Minecraft Blocky Cargo Freighter parked inside the hangar!
  const freighter = new THREE.Group();
  freighter.position.set(0.4, 0.65, -0.1);
  addBlk(freighter, 3.6, 1.3, 2.0, 0, 0.1, 0, stationMats.hull);
  addBlk(freighter, 1.2, 0.9, 1.6, 2.1, 0.0, 0, stationMats.dark);
  addBlk(freighter, 0.35, 0.55, 1.35, 2.65, 0.1, 0, stationMats.warmGlow); // Glowing cockpit glass
  addBlk(freighter, 1.4, 0.25, 3.6, -0.4, -0.2, 0, stationMats.dark); // Stubby cargo wings
  addBlk(freighter, 0.6, 0.7, 0.7, -2.0, 0.1, -0.55, stationMats.dark);
  addBlk(freighter, 0.6, 0.7, 0.7, -2.0, 0.1, 0.55, stationMats.dark);
  addBlk(freighter, 0.18, 0.45, 0.45, -2.35, 0.1, -0.55, stationMats.cyanGlow); // Thrusters
  addBlk(freighter, 0.18, 0.45, 0.45, -2.35, 0.1, 0.55, stationMats.cyanGlow);
  // Landing skids
  addBlk(freighter, 2.6, 0.2, 0.25, 0, -0.72, 0.85, stationMats.hazard);
  addBlk(freighter, 2.6, 0.2, 0.25, 0, -0.72, -0.85, stationMats.hazard);
  hangar.add(freighter);

  // Articulated Heavy Gantry Crane sweeping across the Hangar roof
  const craneCarriage = new THREE.Group();
  craneCarriage.position.set(0, 3.55, 0);
  addBlk(craneCarriage, 0.9, 0.5, 1.4, 0, 0, 0, stationMats.hazard);
  const craneCable = addBlk(craneCarriage, 0.1, 1.6, 0.1, 0, -0.9, 0, stationMats.truss);
  const cranePayload = addBlk(craneCarriage, 0.75, 0.75, 0.75, 0, -1.8, 0, stationMats.cyanGlow);
  hangar.add(craneCarriage);

  // --- 6D. Four Enormous Solar Array Wings (Starboard & Port Far Ends) ---
  const solarWings = [];
  function buildMegaSolarArray(xPos, zPos, scaleY = 1.0) {
    const array = new THREE.Group();
    array.position.set(xPos, -3.5, zPos);
    addBlk(array, 1.1, 1.3, 1.3, 0, 0, 0, stationMats.dark);

    [-1, 1].forEach((dirY) => {
      // Twin massive parallel solar paddles per side
      [-1.35, 1.35].forEach((offsetX) => {
        const blade = new THREE.Group();
        blade.position.set(offsetX, dirY * 4.9 * scaleY, 0);
        addBlk(blade, 2.1, 8.2 * scaleY, 0.12, 0, 0, 0, stationMats.solar);
        addBlk(blade, 0.22, 8.8 * scaleY, 0.24, 0, -dirY * 0.35, 0, stationMats.gold);
        addBlk(blade, 2.25, 0.2, 0.22, 0, 0, 0, stationMats.dark);
        array.add(blade);
      });
    });

    backbone.add(array);
    solarWings.push(array);
  }
  buildMegaSolarArray(11.6, 0, 1.05);
  buildMegaSolarArray(15.2, 0, 0.9);
  buildMegaSolarArray(-15.5, -1.2, 0.82);

  // --- 6E. Blinking Aviation Warning Beacons across the Megastructure ---
  const beacons = [];
  [
    [-0.8, 12.4, 0.5, stationMats.redBeacon],
    [0.8, 11.6, -0.5, stationMats.redBeacon],
    [16.5, 4.8, 0, stationMats.greenBeacon],
    [16.5, -11.6, 0, stationMats.redBeacon],
    [-15.0, 2.2, 4.6, stationMats.redBeacon],
    [-6.8, 2.2, 4.6, stationMats.greenBeacon],
    [0, -9.9, 0, stationMats.cyanGlow]
  ].forEach(([x, y, z, mat]) => {
    const b = addBlk(stationRoot, 0.32, 0.32, 0.32, x, y, z, mat.clone());
    beacons.push(b);
  });

  /* ==========================================================================
     7. Eight Authentic Minecraft Astronauts Working Across the Huge Station!
        (Small human scale ~1.4 units tall vs 38-unit station -> HUGE scale awe!)
     ========================================================================== */
  const MC_SCALE = 0.044; // 32px * 0.044 = ~1.41 units tall -> makes the station feel COLOSSAL!

  // 1 & 2: Two-Astronaut Welding Crew repairing the starboard solar truss junction (real pixel sparks!)
  const welder1 = createMinecraftAstronaut("#ff6b35", MC_SCALE);
  welder1.root.position.set(8.6, -2.05, 1.05);
  welder1.root.rotation.set(0.15, -0.55, -0.18);
  addBlk(welder1.rightArm, 0.14, 0.14, 0.55, 0, -0.45, 0.28, stationMats.dark);
  addBlk(welder1.rightArm, 0.12, 0.12, 0.14, 0, -0.45, 0.58, stationMats.warmGlow);
  stationRoot.add(welder1.root);

  const welder2 = createMinecraftAstronaut("#f59e0b", MC_SCALE);
  welder2.root.position.set(10.1, -1.85, 1.35);
  welder2.root.rotation.set(-0.1, -1.25, 0.16);
  // Holding a glowing diagnostic tablet
  addBlk(welder2.leftArm, 0.42, 0.3, 0.06, 0.06, -0.44, 0.25, stationMats.cyanGlow);
  stationRoot.add(welder2.root);

  // Curved safety tethers for welding crew
  [
    [new THREE.Vector3(7.6, -2.8, 0.7), new THREE.Vector3(8.0, -2.4, 1.4), new THREE.Vector3(8.5, -2.0, 0.95)],
    [new THREE.Vector3(10.8, -2.8, 0.7), new THREE.Vector3(10.6, -2.2, 1.6), new THREE.Vector3(10.1, -1.8, 1.25)]
  ].forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    stationRoot.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.032, 5, false), stationMats.tether));
  });

  // Bursting Minecraft pixel welding sparks!
  const sparkOrigin = new THREE.Vector3(9.1, -2.4, 0.75);
  const sparks = [];
  for (let i = 0; i < 20; i++) {
    const sp = new THREE.Mesh(UNIT_BOX, stationMats.spark.clone());
    sp.scale.setScalar(0.10);
    stationRoot.add(sp);
    sparks.push({ mesh: sp, vel: new THREE.Vector3(), life: Math.random(), maxLife: 0.4 + Math.random() * 0.5 });
  }
  function resetSpark(s) {
    s.mesh.position.copy(sparkOrigin);
    s.vel.set((Math.random() - 0.4) * 2.6, (Math.random() - 0.2) * 2.8, (Math.random() - 0.3) * 2.6);
    s.life = 0;
    s.maxLife = 0.38 + Math.random() * 0.5;
  }
  sparks.forEach(resetSpark);

  // 3: Hangar Deck Signal Marshall guiding the docked freighter with twin glowing signal wands!
  const marshall = createMinecraftAstronaut("#38bdf8", MC_SCALE);
  marshall.root.position.set(3.2, 0.28, 0.05);
  marshall.root.rotation.y = -Math.PI * 0.5;
  addBlk(marshall.leftArm, 0.10, 0.48, 0.10, 0, -0.68, 0.12, stationMats.warmGlow);
  addBlk(marshall.rightArm, 0.10, 0.48, 0.10, 0, -0.68, 0.12, stationMats.warmGlow);
  hangar.add(marshall.root);

  // 4: Cargo Hauler walking back & forth across the Hangar Deck carrying a glowing energy block!
  const hauler = createMinecraftAstronaut("#eab308", MC_SCALE);
  hauler.root.position.set(-1.5, 0.28, 1.15);
  hauler.leftArm.rotation.x = -1.25;
  hauler.rightArm.rotation.x = -1.25;
  addBlk(hauler.root, 0.46, 0.46, 0.46, 0, 0.26, 0.52, stationMats.cyanGlow);
  hangar.add(hauler.root);

  // 5: Spine Catwalk Engineer patrolling the long main truss between hangar and central core
  const patroller = createMinecraftAstronaut("#2dd4bf", MC_SCALE);
  patroller.root.position.set(2.5, -2.18, 0.45);
  stationRoot.add(patroller.root);

  // 6: Ring EVA Inspector floating freely outside the giant spinning habitation ring!
  const ringEva = createMinecraftAstronaut("#60a5fa", MC_SCALE);
  ringEva.root.position.set(6.2, 3.2, 6.4);
  ringEva.root.rotation.set(0.22, -0.7, 0.28);
  addBlk(ringEva.leftArm, 0.4, 0.28, 0.06, 0.05, -0.42, 0.24, stationMats.cyanGlow);
  stationRoot.add(ringEva.root);

  // Jetpack thruster pixel puffs for Ring EVA
  const puffs = [];
  for (let i = 0; i < 7; i++) {
    const pm = new THREE.Mesh(UNIT_BOX, stationMats.puff.clone());
    pm.scale.setScalar(0.14);
    stationRoot.add(pm);
    puffs.push({ mesh: pm, phase: i / 7 });
  }

  // 7: Upper Spire Horizon Observer standing on the observatory bridge watching the Black Hole!
  const spireWatcher = createMinecraftAstronaut("#f472b6", MC_SCALE);
  spireWatcher.root.position.set(1.65, 6.65, 1.55);
  spireWatcher.root.rotation.y = Math.PI * 0.82; // Facing out toward the looming Black Hole!
  stationRoot.add(spireWatcher.root);

  // 8: Foreground Zero-G Satellite Mechanic floating closer to camera inspecting a tiny voxel CubeSat!
  const satPod = new THREE.Group();
  satPod.position.set(4.5, -5.8, 5.2);
  stationRoot.add(satPod);

  const satMech = createMinecraftAstronaut("#34d399", MC_SCALE);
  satMech.root.position.set(-0.95, 0, 0.25);
  satMech.root.rotation.set(0.18, 0.9, -0.2);
  satPod.add(satMech.root);

  const cubeSat = new THREE.Group();
  cubeSat.position.set(0.85, 0.15, 0);
  addBlk(cubeSat, 0.75, 0.75, 0.75, 0, 0, 0, stationMats.gold);
  addBlk(cubeSat, 0.38, 0.38, 0.15, 0, 0, 0.4, stationMats.dark);
  addBlk(cubeSat, 0.15, 0.15, 0.15, 0, 0.48, 0, stationMats.greenBeacon);
  addBlk(cubeSat, 1.35, 0.55, 0.08, -1.08, 0, 0, stationMats.solar);
  addBlk(cubeSat, 1.35, 0.55, 0.08, 1.08, 0, 0, stationMats.solar);
  satPod.add(cubeSat);

  // --- 7B. Two Busy Patrol Drones + 1 Outbound Shuttle Pod orbiting the Megastructure ---
  function createVoxelDrone(accentMat) {
    const d = new THREE.Group();
    addBlk(d, 0.65, 0.55, 0.65, 0, 0, 0, stationMats.hull);
    addBlk(d, 0.42, 0.26, 0.12, 0, 0.04, 0.34, stationMats.dark);
    addBlk(d, 0.20, 0.16, 0.14, 0, 0.04, 0.37, stationMats.cyanGlow);
    addBlk(d, 0.95, 0.14, 0.26, 0, 0.05, -0.04, accentMat);
    addBlk(d, 0.1, 0.34, 0.1, 0, 0.42, -0.05, stationMats.truss);
    addBlk(d, 0.16, 0.16, 0.16, 0, 0.62, -0.05, stationMats.warmGlow);
    return d;
  }

  const drone1 = createVoxelDrone(stationMats.hazard);
  const drone2 = createVoxelDrone(stationMats.cyanGlow);
  stationRoot.add(drone1);
  stationRoot.add(drone2);

  /* ==========================================================================
     8. Smooth Interactive Orbit + Zoom Camera (Epic Wide Framing on First Load!)
     ========================================================================== */
  const camState = {
    yaw: -0.15,
    pitch: 0.12,
    distance: 53.5,
    targetYaw: -0.15,
    targetPitch: 0.12,
    targetDistance: 53.5,
    dragging: false,
    lastX: 0,
    lastY: 0,
    pointerNx: 0,
    pointerNy: 0
  };
  const camLookAt = new THREE.Vector3(-2.0, -1.1, -5.0);

  canvas.addEventListener("pointerdown", (e) => {
    camState.dragging = true;
    camState.lastX = e.clientX;
    camState.lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  window.addEventListener("pointermove", (e) => {
    camState.pointerNx = (e.clientX / window.innerWidth) * 2 - 1;
    camState.pointerNy = (e.clientY / window.innerHeight) * 2 - 1;
    if (!camState.dragging) return;
    const dx = e.clientX - camState.lastX;
    const dy = e.clientY - camState.lastY;
    camState.lastX = e.clientX;
    camState.lastY = e.clientY;
    camState.targetYaw = Math.max(-0.95, Math.min(0.95, camState.targetYaw - dx * 0.0045));
    camState.targetPitch = Math.max(-0.42, Math.min(0.55, camState.targetPitch + dy * 0.004));
  });

  window.addEventListener("pointerup", () => {
    camState.dragging = false;
  });

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      camState.targetDistance = Math.max(14.0, Math.min(64.0, camState.targetDistance + e.deltaY * 0.018));
    },
    { passive: false }
  );

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Cap DPR at 1.5 for guaranteed crispness AND locked 60 FPS on high-DPI laptops
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (w < 768 && camState.targetDistance < 52) {
      camState.targetDistance = 54;
    }
  }
  onResize();
  window.addEventListener("resize", onResize);

  /* ==========================================================================
     9. Main 60 FPS Animation Loop
     ========================================================================== */
  let simTime = 0;
  let lastTs = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    if (document.hidden) {
      lastTs = now;
      return;
    }

    const dt = Math.min((now - lastTs) * 0.001, 0.05);
    lastTs = now;
    simTime += dt;

    // 1) Update Black Hole shaders & keep gravitational lensing shell facing camera
    horizonMat.uniforms.uTime.value = simTime;
    lensingUniforms.uTime.value = simTime;
    lensingPlane.lookAt(camera.position);
    for (let i = 0; i < diskMats.length; i++) {
      diskMats[i].uniforms.uTime.value = simTime;
    }

    // 2) Update 3D Cosmic Dust (both Black Hole accretion stream & foreground ambient motes!)
    const posArr = dustGeo.attributes.position.array;
    const tiltCos = Math.cos(0.30), tiltSin = Math.sin(0.30);
    const pitchCos = Math.cos(0.24), pitchSin = Math.sin(0.24);
    for (let i = 0; i < dustCount; i++) {
      const d = dustData[i];
      if (d.fg) {
        d.x += d.vx * dt;
        if (d.x > -6) d.x = -28;
        posArr[i * 3] = d.x;
        posArr[i * 3 + 1] = d.y + Math.sin(simTime * 0.4 + d.phase) * 0.35;
        posArr[i * 3 + 2] = d.z;
      } else {
        d.angle -= d.speed * dt;
        const lx = Math.cos(d.angle) * d.r;
        const lz = Math.sin(d.angle) * d.r;
        const ly = d.yOff;
        // Rotate by disk pitch (X) then tilt (Z) to match diskTiltGroup exactly
        const y1 = ly * pitchCos - lz * pitchSin;
        const z1 = ly * pitchSin + lz * pitchCos;
        const x2 = lx * tiltCos - y1 * tiltSin;
        const y2 = lx * tiltSin + y1 * tiltCos;
        posArr[i * 3] = BH_POS.x + x2;
        posArr[i * 3 + 1] = BH_POS.y + y2;
        posArr[i * 3 + 2] = BH_POS.z + z1;
      }
    }
    dustGeo.attributes.position.needsUpdate = true;

    // 3) Monumental Space Station Mechanics (slow, weighty, alive!)
    habRing.rotation.y = simTime * 0.085;
    mainRadar.rotation.y = simTime * 0.55;
    stationRoot.position.y = -1.6 + Math.sin(simTime * 0.32) * 0.25;

    solarWings.forEach((w, idx) => {
      w.rotation.x = Math.sin(simTime * 0.22 + idx) * 0.16;
    });

    // Gantry crane gliding back & forth over the hangar freighter
    craneCarriage.position.x = Math.sin(simTime * 0.45) * 2.8;
    const hoist = 0.85 + Math.sin(simTime * 0.9) * 0.35;
    craneCable.scale.y = hoist * 1.6;
    craneCable.position.y = -hoist * 0.8;
    cranePayload.position.y = -hoist * 1.6 - 0.35;

    // Blinking aviation beacons
    beacons.forEach((b, i) => {
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(simTime * 3.1 + i * 1.4), 3.0);
      b.material.emissiveIntensity = 0.35 + pulse * 2.4;
    });

    // 4) Animate All 8 Minecraft Astronauts!
    // Welder 1 & 2 + live welding sparks
    welder1.rightArm.rotation.x = -1.05 + Math.sin(simTime * 8.5) * 0.16;
    welder1.leftArm.rotation.x = -0.5 + Math.cos(simTime * 2.6) * 0.12;
    welder1.head.rotation.y = Math.sin(simTime * 1.3) * 0.22;
    welder1.root.position.y = -2.05 + Math.sin(simTime * 1.6) * 0.08;

    welder2.leftArm.rotation.x = -0.88 + Math.sin(simTime * 2.0) * 0.08;
    welder2.head.rotation.y = -0.25 + Math.sin(simTime * 1.1) * 0.2;
    welder2.root.position.y = -1.85 + Math.cos(simTime * 1.4) * 0.09;

    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        resetSpark(s);
      } else {
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.scale.setScalar(0.11 * (1.0 - s.life / s.maxLife));
      }
    }

    // Hangar Deck Marshall waving glowing signal wands
    marshall.leftArm.rotation.z = 2.4 + Math.sin(simTime * 4.2) * 0.45;
    marshall.rightArm.rotation.z = -2.4 - Math.sin(simTime * 4.2) * 0.45;

    // Cargo Hauler walking back & forth on hangar deck
    const hT = Math.sin(simTime * 0.55);
    hauler.root.position.x = -0.8 + hT * 2.1;
    hauler.root.rotation.y = Math.cos(simTime * 0.55) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    hauler.leftLeg.rotation.x = Math.sin(simTime * 5.6) * 0.55;
    hauler.rightLeg.rotation.x = -Math.sin(simTime * 5.6) * 0.55;

    // Main Spine Catwalk Patroller
    const pT = Math.sin(simTime * 0.36);
    patroller.root.position.x = 1.6 + pT * 4.2;
    patroller.root.rotation.y = Math.cos(simTime * 0.36) >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    patroller.leftLeg.rotation.x = Math.sin(simTime * 4.8) * 0.5;
    patroller.rightLeg.rotation.x = -Math.sin(simTime * 4.8) * 0.5;
    patroller.leftArm.rotation.x = -Math.sin(simTime * 4.8) * 0.4;
    patroller.rightArm.rotation.x = Math.sin(simTime * 4.8) * 0.4;

    // Ring EVA Inspector floating with jetpack puffs
    ringEva.root.position.y = 3.2 + Math.sin(simTime * 1.1) * 0.32;
    ringEva.leftLeg.rotation.x = Math.sin(simTime * 2.1) * 0.28;
    ringEva.rightLeg.rotation.x = -Math.sin(simTime * 2.1) * 0.28;
    ringEva.rightArm.rotation.z = -0.35 + Math.sin(simTime * 1.8) * 0.2;
    for (let i = 0; i < puffs.length; i++) {
      const pf = puffs[i];
      const age = (simTime * 0.85 + pf.phase) % 1.0;
      pf.mesh.position.set(
        ringEva.root.position.x + 0.32 + age * 0.65,
        ringEva.root.position.y - 0.1 - age * 0.42,
        ringEva.root.position.z - 0.28 - age * 0.45
      );
      pf.mesh.scale.setScalar(Math.max(0.01, 0.16 * (1.0 - age)));
      pf.mesh.material.opacity = 0.62 * (1.0 - age);
    }

    // Spire Observer subtly looking around at the black hole
    spireWatcher.head.rotation.y = Math.sin(simTime * 0.6) * 0.32;
    spireWatcher.rightArm.rotation.x = -0.25 + Math.sin(simTime * 1.2) * 0.08;

    // Foreground CubeSat Mechanic
    satPod.position.y = -5.8 + Math.sin(simTime * 0.95 + 1.0) * 0.28;
    cubeSat.rotation.y = simTime * 0.52;
    cubeSat.rotation.x = Math.sin(simTime * 0.38) * 0.22;
    satMech.rightArm.rotation.x = -0.95 + Math.sin(simTime * 2.6) * 0.24;
    satMech.leftLeg.rotation.x = Math.sin(simTime * 1.6) * 0.22;
    satMech.rightLeg.rotation.x = -Math.sin(simTime * 1.6) * 0.22;

    // Patrol Drones orbiting the megastructure
    const d1a = simTime * 0.42;
    drone1.position.set(Math.cos(d1a) * 10.6, 2.8 + Math.sin(d1a * 2.0) * 1.4, Math.sin(d1a) * 8.4);
    drone1.rotation.y = -d1a + Math.PI * 0.5;

    const d2a = -simTime * 0.34 + 2.2;
    drone2.position.set(-10.5 + Math.cos(d2a) * 5.8, -0.2 + Math.sin(d2a * 2.0) * 1.1, 2.0 + Math.sin(d2a) * 4.8);
    drone2.rotation.y = -d2a - Math.PI * 0.5;

    // 5) Smooth Camera Orbit + Subtle Idle Parallax
    const idleYaw = camState.dragging ? 0 : camState.pointerNx * 0.08 + Math.sin(simTime * 0.12) * 0.035;
    const idlePitch = camState.dragging ? 0 : -camState.pointerNy * 0.05;
    camState.yaw += (camState.targetYaw + idleYaw - camState.yaw) * 0.06;
    camState.pitch += (camState.targetPitch + idlePitch - camState.pitch) * 0.06;
    camState.distance += (camState.targetDistance - camState.distance) * 0.08;

    camera.position.x = camLookAt.x + Math.sin(camState.yaw) * Math.cos(camState.pitch) * camState.distance;
    camera.position.y = camLookAt.y + Math.sin(camState.pitch) * camState.distance + 1.8;
    camera.position.z = camLookAt.z + Math.cos(camState.yaw) * Math.cos(camState.pitch) * camState.distance;
    camera.lookAt(camLookAt);

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
