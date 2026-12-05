/**
 * 陌上 · MOSHANG — Real-Time 3D Event Horizon + Voxel Space Station Engine
 * --------------------------------------------------------------------------
 * Pass 1: Geodesic Ray-Marched Relativistic Black Hole (GLSL ES 1.00)
 *         - Multi-layer Keplerian striated accretion disk & dark dust lanes
 *         - Exact equatorial plane crossing interpolation for crisp rings
 *         - Razor-sharp inner photon ring + upper/lower gravitational lensing arches
 *         - Left-throat relativistic Doppler beaming & soft warm-ivory halation
 * Pass 2: Busy Blocky-Cartoon (Voxel) 3D Space Station & 4 Working Astronauts
 *         - Modular habitat core, glowing windows, rotating radar, twin solar wings
 *         - Docking pod, moving crane arm, patrolling cube drone, CubeSat
 *         - 4 animated chibi-voxel astronauts (welding sparks, holo-scanner, cargo hauler, EVA mechanic)
 *         - Interactive raycast click feedback & orbit-stage speed coupling
 */
(function () {
  "use strict";

  const VERTEX_SHADER = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const BLACKHOLE_FRAGMENT_SHADER = `
    precision highp float;

    varying vec2 vUv;

    uniform vec2 uResolution;
    uniform float uTime;
    uniform vec2 uPointer;
    uniform float uSpeed;
    uniform float uGlow;
    uniform float uMobile;

    const float PI = 3.14159265359;
    const float RS = 1.0;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    float hash13(vec3 p3) {
      p3 = fract(p3 * 0.1031);
      p3 += dot(p3, p3.zyx + 31.32);
      return fract((p3.x + p3.y) * p3.z);
    }

    float noise2D(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      float a = hash12(i);
      float b = hash12(i + vec2(1.0, 0.0));
      float c = hash12(i + vec2(0.0, 1.0));
      float d = hash12(i + vec2(1.0, 1.0));
      return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float amp = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += amp * noise2D(p);
        p = rot * p * 2.04 + vec2(17.1, 31.7);
        amp *= 0.5;
      }
      return v;
    }

    // Samples layered accretion disk color & optical opacity at equatorial crossing point
    vec4 sampleAccretionDisk(vec3 pos, vec3 rayDir, float t, float speed, int passIdx) {
      float r = length(pos.xz);
      float rInner = 1.62;
      float rOuter = 9.8;
      if (r < rInner || r > rOuter) return vec4(0.0);

      float radialNorm = (r - rInner) / (rOuter - rInner);
      float innerEdge = smoothstep(rInner, rInner + 0.34, r);
      float outerFade = pow(clamp(1.0 - radialNorm, 0.0, 1.0), 1.38);

      // Keplerian differential angular shear (inner plasma moves dramatically faster)
      float phi = atan(pos.z, pos.x);
      float omega = (1.55 / pow(r * 0.52, 1.28)) * speed;
      float flowPhi = phi - t * omega;

      // Seamless periodic polar coordinates (avoid atan seam at +-PI)
      vec2 ringDir1 = vec2(cos(flowPhi), sin(flowPhi));
      vec2 ringDir2 = vec2(cos(flowPhi * 2.0 + r * 0.85), sin(flowPhi * 2.0 + r * 0.85));
      vec2 ringDir3 = vec2(cos(flowPhi * 3.0 - r * 1.45), sin(flowPhi * 3.0 - r * 1.45));

      // Layer 1: High-frequency vinyl-groove concentric plasma striations
      float warp = fbm(vec2(r * 1.35, 0.0) + ringDir1 * 1.65);
      float fineRings = 0.5 + 0.5 * sin(r * 24.0 + warp * 5.2 - t * 0.65 * speed);
      float midRings = 0.5 + 0.5 * sin(r * 11.5 - warp * 3.6 + flowPhi * 1.0);
      float striations = mix(0.28, 1.0, pow(fineRings, 1.85) * 0.65 + pow(midRings, 1.4) * 0.45);

      // Layer 2: Sheared turbulent plasma filaments & dark dust lanes
      float clouds = fbm(vec2(r * 2.45, warp * 1.6) + ringDir2 * 2.35);
      float dustLanes = smoothstep(0.22, 0.78, fbm(vec2(r * 3.9, 1.2) + ringDir3 * 1.9));
      float filaments = smoothstep(0.18, 0.86, clouds * 0.75 + striations * 0.48);

      // Layer 3: Sparkling caustic micro-streaks streaming along the front disk
      float causticNoise = noise2D(vec2(r * 9.5, 4.0) + ringDir2 * 8.5 + vec2(t * 0.4, -t * 0.25));
      float caustics = pow(smoothstep(0.68, 0.98, causticNoise), 3.0) * (1.0 - radialNorm * 0.55);

      // Inner hot incandescent throat near ISCO
      float innerHeat = exp(-(r - rInner) * 1.15);

      // Relativistic Doppler beaming:
      // Tangent velocity points left-to-right across the front (z < 0)
      // and TOWARD camera on the left throat (x < 0) -> intense bright left bend!
      vec3 velDir = normalize(vec3(-pos.z, 0.0, pos.x));
      float vDot = dot(velDir, -rayDir);
      float doppler = pow(clamp(1.0 + 0.56 * vDot, 0.36, 2.05), 2.15);

      // Combine luminance layers
      float intensity = (0.34 + 0.92 * filaments) * striations * (0.42 + 0.72 * dustLanes);
      intensity = (intensity * 1.05 + innerHeat * 1.35 + caustics * 0.85) * innerEdge * outerFade * doppler;

      // Secondary lensed crossings stay crisp and slightly softer
      if (passIdx > 0) {
        intensity *= (passIdx == 1 ? 0.92 : 0.68);
      }

      // Filmic desaturated warm platinum-ivory palette (matching Douyin reference)
      vec3 darkDust = vec3(0.16, 0.155, 0.148);
      vec3 midSilver = vec3(0.76, 0.735, 0.695);
      vec3 hotIvory = vec3(1.0, 0.985, 0.945);

      float temp = clamp(intensity * 0.62 + innerHeat * 0.45, 0.0, 1.0);
      vec3 col = mix(darkDust, midSilver, smoothstep(0.05, 0.55, temp));
      col = mix(col, hotIvory, smoothstep(0.45, 1.0, temp));
      col *= intensity * 1.48 * uGlow;

      // Partial foreground translucency so dark dust lanes reveal the lower lensed arch behind them
      float alpha = clamp(innerEdge * outerFade * (0.28 + 0.68 * filaments * dustLanes + innerHeat * 0.45), 0.0, 0.89);
      return vec4(col, alpha);
    }

    // Sparse, crisp background starfield (warped automatically by gravitational lensing)
    vec3 sampleStarfield(vec3 dir) {
      vec3 p = dir * 135.0;
      vec3 cell = floor(p);
      vec3 f = fract(p) - 0.5;
      float rnd = hash13(cell);
      vec3 col = vec3(0.0);
      if (rnd > 0.986) {
        vec3 offset = (vec3(hash13(cell + 1.7), hash13(cell + 5.3), hash13(cell + 9.1)) - 0.5) * 0.65;
        float d = length(f - offset);
        float star = smoothstep(0.14, 0.01, d) * smoothstep(0.986, 0.999, rnd);
        float twinkle = 0.82 + 0.18 * sin(uTime * 1.6 + rnd * 120.0);
        vec3 tint = mix(vec3(0.84, 0.87, 0.94), vec3(1.0, 0.97, 0.91), fract(rnd * 43.1));
        col = tint * star * twinkle * 0.72;
      }
      return col;
    }

    vec3 acesToneMap(vec3 x) {
      const float a = 2.51;
      const float b = 0.03;
      const float c = 2.43;
      const float d = 0.59;
      const float e = 0.14;
      return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
    }

    void main() {
      vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution.xy) / uResolution.y;

      // Off-center right framing (~64% X, ~46% Y on 16:9) + gentle mouse parallax shift
      vec2 centerShift = uMobile > 0.5
        ? vec2(0.08, 0.14)
        : vec2(0.22, 0.04);
      vec2 p = uv - centerShift + uPointer * 0.016;

      // Counter-clockwise ~19.5deg roll so disk sweeps from bottom-left up toward mid-right
      float tilt = 0.345;
      float ct = cos(tilt);
      float st = sin(tilt);
      vec2 rp = vec2(p.x * ct + p.y * st, -p.x * st + p.y * ct);

      // Grazing low-angle camera (~9.8deg elevation above equatorial plane)
      vec3 camPos = vec3(
        uPointer.x * 0.55,
        2.32 - uPointer.y * 0.38,
        -13.6
      );
      vec3 camTarget = vec3(0.0, -0.08, 0.0);
      vec3 forward = normalize(camTarget - camPos);
      vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), forward));
      vec3 up = cross(forward, right);

      float fov = uMobile > 0.5 ? 1.08 : 1.16;
      vec3 rd = normalize(forward * fov + right * rp.x + up * rp.y);
      vec3 pos = camPos;

      // Angular momentum & analytical impact parameter b for Schwarzschild photon geodesic
      // Exact critical shadow boundary is b_crit = 3*sqrt(3)/2 * RS = 2.598076
      vec3 L = cross(pos, rd);
      float h2 = dot(L, L);
      float b = sqrt(h2);
      const float B_CRIT = 2.598076;

      vec3 accum = vec3(0.0);
      float transmittance = 1.0;
      bool captured = false;
      int crossings = 0;

      // Adaptive raymarching along curved spacetime geodesic
      for (int i = 0; i < 96; i++) {
        if (uMobile > 0.5 && i >= 66) break;

        float r = length(pos);
        if (r < RS * 1.015) {
          captured = true;
          break;
        }
        if (r > 24.0 && dot(pos, rd) > 0.0) {
          break;
        }

        // Smaller steps near photon sphere & equatorial plane for razor-sharp layered rings
        float planeProximity = clamp(abs(pos.y) * 0.65, 0.07, 1.0);
        float dt = clamp(r * 0.078 * mix(0.52, 1.0, planeProximity), 0.038, 0.56);

        vec3 prevPos = pos;
        float r2 = r * r;
        float r5 = r2 * r2 * r;
        vec3 acc = -1.5 * h2 * pos / max(r5, 0.0008);

        // Velocity-Verlet midpoint integration for crisp circular lensing accuracy
        vec3 midRd = normalize(rd + acc * (0.5 * dt));
        pos += midRd * dt;
        float rNew = length(pos);
        float rNew2 = rNew * rNew;
        vec3 accNew = -1.5 * h2 * pos / max(rNew2 * rNew2 * rNew, 0.0008);
        rd = normalize(rd + 0.5 * (acc + accNew) * dt);

        // Exact equatorial plane crossing detection (gives razor-sharp layered rings & lower arch!)
        if (prevPos.y * pos.y <= 0.0 && crossings < 3) {
          float frac = abs(prevPos.y) / (abs(prevPos.y) + abs(pos.y) + 1e-5);
          vec3 hitPos = mix(prevPos, pos, frac);
          vec4 diskSample = sampleAccretionDisk(hitPos, rd, uTime, uSpeed, crossings);
          if (diskSample.a > 0.001) {
            accum += transmittance * diskSample.rgb;
            transmittance *= (1.0 - diskSample.a);
            crossings++;
            if (transmittance < 0.025) break;
          }
        }
      }

      // Analytical razor-sharp inner photon ring (zero step-ring banding, pure pitch-black shadow core!)
      float leftRimBias = 0.72 + 0.62 * smoothstep(-0.30, 0.25, -rp.x);
      float primaryRing = exp(-pow((b - (B_CRIT + 0.025)) * 22.0, 2.0));
      float secondaryRing = exp(-pow((b - (B_CRIT + 0.19)) * 28.0, 2.0)) * 0.34;
      float outerShadowMask = smoothstep(B_CRIT - 0.06, B_CRIT + 0.02, b);

      // Keep shadow core pitch-black; razor-sharp photon ring glows right on the critical curve
      // (remains faintly visible even behind the semi-translucent foreground accretion disk!)
      float ringStrength = (primaryRing * 1.48 + secondaryRing) * leftRimBias * uGlow;
      accum += vec3(1.0, 0.985, 0.95) * ringStrength * max(transmittance, 0.34);

      if (!captured) {
        accum += transmittance * sampleStarfield(rd);
      }

      // Soft atmospheric halation strictly OUTSIDE the shadow core around the left Doppler throat & upper arch
      float throatDist = length(rp - vec2(-0.15, 0.04));
      float upperDist = length(rp - vec2(-0.04, 0.17));
      float halation = (exp(-throatDist * 3.1) * 0.18 + exp(-upperDist * 3.6) * 0.14) * outerShadowMask * uGlow;
      accum += vec3(0.98, 0.955, 0.90) * halation;

      // Filmic tone mapping + deep true-black shadow preservation + subtle anti-banding dither
      vec3 finalCol = acesToneMap(accum);
      finalCol = pow(finalCol, vec3(0.96));
      float dither = (hash12(gl_FragCoord.xy + fract(uTime) * 73.1) - 0.5) * 0.011;
      finalCol = max(finalCol + dither, vec3(0.010, 0.010, 0.015));

      gl_FragColor = vec4(finalCol, 1.0);
    }
  `;

  function createScene3D(options) {
    const canvas = options.canvas;
    const onInteract = options.onInteract || function () {};
    const reducedMotion = Boolean(options.reducedMotion);

    if (!canvas || typeof window.THREE === "undefined") {
      return null;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance"
      });
    } catch (_) {
      return null;
    }

    renderer.autoClear = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputEncoding = THREE.sRGBEncoding;

    /* ----------------------------------------------------------------------
       Pass 1: Full-screen Relativistic Black Hole Shader
       ---------------------------------------------------------------------- */
    const bgScene = new THREE.Scene();
    const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const bhUniforms = {
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uSpeed: { value: 1.5 },
      uGlow: { value: 1.1 },
      uMobile: { value: window.innerWidth < 860 ? 1.0 : 0.0 }
    };

    const bhMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: BLACKHOLE_FRAGMENT_SHADER,
      uniforms: bhUniforms,
      depthWrite: false,
      depthTest: false
    });
    bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bhMat));

    /* ----------------------------------------------------------------------
       Pass 2: Busy Blocky-Cartoon (Voxel) 3D Space Station & Astronauts
       ---------------------------------------------------------------------- */
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 0.35, 15.2);

    // Three-point space lighting: warm ivory key light from the black hole behind/above + cool rim fill
    const ambient = new THREE.HemisphereLight(0xdce6f7, 0x1b2030, 0.72);
    scene.add(ambient);

    const bhKeyLight = new THREE.DirectionalLight(0xfff5e0, 1.85);
    bhKeyLight.position.set(5.5, 4.2, -3.2);
    scene.add(bhKeyLight);

    const frontFillLight = new THREE.DirectionalLight(0xc2dcff, 0.95);
    frontFillLight.position.set(-5.0, 2.2, 8.5);
    scene.add(frontFillLight);

    const rimLight = new THREE.PointLight(0xffe7b8, 2.2, 16);
    rimLight.position.set(2.8, 1.4, -2.0);
    scene.add(rimLight);

    // Shared crisp blocky-cartoon materials
    const mats = {
      hullWhite: new THREE.MeshStandardMaterial({ color: 0xf1f4f9, roughness: 0.38, metalness: 0.08 }),
      hullLight: new THREE.MeshStandardMaterial({ color: 0xd4dbe6, roughness: 0.45, metalness: 0.15 }),
      hullGray: new THREE.MeshStandardMaterial({ color: 0x6e7787, roughness: 0.52, metalness: 0.25 }),
      hullDark: new THREE.MeshStandardMaterial({ color: 0x262c38, roughness: 0.58, metalness: 0.32 }),
      goldFoil: new THREE.MeshStandardMaterial({ color: 0xf0b849, roughness: 0.28, metalness: 0.55 }),
      hazardYellow: new THREE.MeshStandardMaterial({ color: 0xf7b731, roughness: 0.42, metalness: 0.08 }),
      solarBlue: new THREE.MeshStandardMaterial({ color: 0x1d4e89, roughness: 0.24, metalness: 0.42 }),
      solarCell: new THREE.MeshStandardMaterial({
        color: 0x2f74c0,
        emissive: 0x0b2545,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.45
      }),
      windowGlow: new THREE.MeshStandardMaterial({
        color: 0xffe8a3,
        emissive: 0xffc857,
        emissiveIntensity: 1.55,
        roughness: 0.2
      }),
      cyanGlow: new THREE.MeshStandardMaterial({
        color: 0x8ef6ff,
        emissive: 0x35d6f5,
        emissiveIntensity: 1.75,
        roughness: 0.18
      }),
      redBeacon: new THREE.MeshStandardMaterial({
        color: 0xff6b6b,
        emissive: 0xff3b3b,
        emissiveIntensity: 1.8,
        roughness: 0.2
      }),
      greenBeacon: new THREE.MeshStandardMaterial({
        color: 0x7effb2,
        emissive: 0x28e07c,
        emissiveIntensity: 1.6,
        roughness: 0.2
      }),
      suitWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.34, metalness: 0.05 }),
      visorDark: new THREE.MeshStandardMaterial({
        color: 0x141a26,
        emissive: 0x1f2b42,
        emissiveIntensity: 0.38,
        roughness: 0.12,
        metalness: 0.78
      }),
      visorGlint: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      accentOrange: new THREE.MeshStandardMaterial({ color: 0xff6b35, roughness: 0.38, metalness: 0.06 }),
      accentBlue: new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.38, metalness: 0.06 }),
      accentGold: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.36, metalness: 0.12 }),
      accentMint: new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.36, metalness: 0.06 }),
      tetherMat: new THREE.MeshStandardMaterial({
        color: 0xebe6dc,
        emissive: 0x7d776e,
        emissiveIntensity: 0.4,
        roughness: 0.5
      }),
      sparkMat: new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
      puffMat: new THREE.MeshBasicMaterial({ color: 0xe6f4ff, transparent: true, opacity: 0.78 })
    };

    const unitBox = new THREE.BoxGeometry(1, 1, 1);

    function addBlock(parent, w, h, d, x, y, z, mat, metaName) {
      const m = new THREE.Mesh(unitBox, mat);
      m.scale.set(w, h, d);
      m.position.set(x, y, z);
      if (metaName) m.userData.interactTag = metaName;
      parent.add(m);
      return m;
    }

    // Tag all descendants of an interactive group for easy click raycasting
    function tagInteractive(group, tag, message) {
      group.traverse((obj) => {
        if (obj.isMesh) {
          obj.userData.interactTag = tag;
          obj.userData.interactMessage = message;
        }
      });
    }

    /* ----------------------------------------------------------------------
       Chibi Voxel Cartoon Astronaut Builder ("方块卡通" 3D宇航员)
       ---------------------------------------------------------------------- */
    function createVoxelAstronaut(accentMat, idTag, statusMsg) {
      const root = new THREE.Group();

      // Head group (oversized cute blocky helmet)
      const head = new THREE.Group();
      head.position.set(0, 0.56, 0);
      addBlock(head, 0.56, 0.50, 0.52, 0, 0, 0, mats.suitWhite);
      // Helmet brim / cheek pods
      addBlock(head, 0.62, 0.16, 0.20, 0, -0.02, 0.02, accentMat);
      // Glossy dark visor recessed slightly on front (+Z)
      addBlock(head, 0.42, 0.28, 0.08, 0, 0.01, 0.24, mats.visorDark);
      // Cute specular highlight blocks on visor (instant cartoon personality!)
      addBlock(head, 0.09, 0.06, 0.03, -0.11, 0.08, 0.285, mats.visorGlint);
      addBlock(head, 0.04, 0.04, 0.03, -0.03, 0.09, 0.285, mats.visorGlint);
      // Tiny helmet antenna
      addBlock(head, 0.04, 0.16, 0.04, 0.22, 0.30, -0.06, mats.hullGray);
      addBlock(head, 0.07, 0.07, 0.07, 0.22, 0.40, -0.06, mats.cyanGlow);
      root.add(head);

      // Torso (chunky white EVA suit + colored chest pack & belt)
      addBlock(root, 0.44, 0.44, 0.30, 0, 0.10, 0, mats.suitWhite);
      addBlock(root, 0.46, 0.09, 0.32, 0, -0.08, 0, accentMat);
      // Chest telemetry control module
      addBlock(root, 0.22, 0.16, 0.08, 0, 0.14, 0.16, mats.hullLight);
      addBlock(root, 0.05, 0.05, 0.03, -0.05, 0.16, 0.205, mats.cyanGlow);
      addBlock(root, 0.05, 0.05, 0.03, 0.04, 0.16, 0.205, mats.redBeacon);

      // Bulky EVA Life-Support Backpack + twin thruster nozzles
      addBlock(root, 0.38, 0.42, 0.22, 0, 0.14, -0.24, mats.hullLight);
      addBlock(root, 0.30, 0.08, 0.24, 0, 0.26, -0.24, accentMat);
      addBlock(root, 0.10, 0.12, 0.10, -0.11, -0.08, -0.26, mats.hullDark);
      addBlock(root, 0.10, 0.12, 0.10, 0.11, -0.08, -0.26, mats.hullDark);

      // Articulated Arms (pivoting at shoulders)
      const leftArm = new THREE.Group();
      leftArm.position.set(-0.29, 0.24, 0);
      addBlock(leftArm, 0.16, 0.32, 0.16, 0, -0.12, 0, mats.suitWhite);
      addBlock(leftArm, 0.17, 0.11, 0.17, 0, -0.27, 0, accentMat);
      root.add(leftArm);

      const rightArm = new THREE.Group();
      rightArm.position.set(0.29, 0.24, 0);
      addBlock(rightArm, 0.16, 0.32, 0.16, 0, -0.12, 0, mats.suitWhite);
      addBlock(rightArm, 0.17, 0.11, 0.17, 0, -0.27, 0, accentMat);
      root.add(rightArm);

      // Articulated Legs (pivoting at hips)
      const leftLeg = new THREE.Group();
      leftLeg.position.set(-0.12, -0.14, 0);
      addBlock(leftLeg, 0.17, 0.28, 0.18, 0, -0.13, 0, mats.suitWhite);
      addBlock(leftLeg, 0.19, 0.11, 0.23, 0, -0.27, 0.02, mats.hullDark);
      root.add(leftLeg);

      const rightLeg = new THREE.Group();
      rightLeg.position.set(0.12, -0.14, 0);
      addBlock(rightLeg, 0.17, 0.28, 0.18, 0, -0.13, 0, mats.suitWhite);
      addBlock(rightLeg, 0.19, 0.11, 0.23, 0, -0.27, 0.02, mats.hullDark);
      root.add(rightLeg);

      tagInteractive(root, idTag, statusMsg);

      return { root, head, leftArm, rightArm, leftLeg, rightLeg };
    }

    /* ----------------------------------------------------------------------
       Main Orbital Diorama Root (Positioned in right-lower foreground)
       ---------------------------------------------------------------------- */
    const dioramaRoot = new THREE.Group();
    scene.add(dioramaRoot);

    const stationGroup = new THREE.Group();
    dioramaRoot.add(stationGroup);

    // 1) Central Modular Habitat Core (voxel tower + glowing amber windows)
    const coreGroup = new THREE.Group();
    addBlock(coreGroup, 1.35, 1.55, 1.35, 0, 0, 0, mats.hullWhite);
    addBlock(coreGroup, 1.48, 0.22, 1.48, 0, 0.72, 0, mats.hullGray);
    addBlock(coreGroup, 1.48, 0.22, 1.48, 0, -0.72, 0, mats.hullGray);
    addBlock(coreGroup, 1.15, 0.34, 1.15, 0, 0.96, 0, mats.hullLight);
    // Observation Cupola Dome (stepped voxel roof + warm wrap windows)
    addBlock(coreGroup, 0.86, 0.32, 0.86, 0, 1.24, 0, mats.hullDark);
    addBlock(coreGroup, 0.90, 0.18, 0.64, 0, 1.24, 0, mats.windowGlow);
    addBlock(coreGroup, 0.64, 0.18, 0.90, 0, 1.24, 0, mats.windowGlow);
    addBlock(coreGroup, 0.56, 0.16, 0.56, 0, 1.46, 0, mats.hullWhite);

    // Glowing habitat porthole windows on all 4 sides
    [-0.36, 0.36].forEach((wx) => {
      [0.24, -0.22].forEach((wy) => {
        addBlock(coreGroup, 0.24, 0.20, 0.08, wx, wy, 0.67, mats.windowGlow);
        addBlock(coreGroup, 0.24, 0.20, 0.08, wx, wy, -0.67, mats.windowGlow);
        addBlock(coreGroup, 0.08, 0.20, 0.24, 0.67, wy, wx, mats.windowGlow);
        addBlock(coreGroup, 0.08, 0.20, 0.24, -0.67, wy, wx, mats.windowGlow);
      });
    });

    // Lower reactor core ring with subtle cyan glow
    addBlock(coreGroup, 0.92, 0.42, 0.92, 0, -1.02, 0, mats.hullDark);
    addBlock(coreGroup, 0.98, 0.14, 0.98, 0, -1.04, 0, mats.cyanGlow);
    addBlock(coreGroup, 0.54, 0.26, 0.54, 0, -1.32, 0, mats.hullGray);

    tagInteractive(coreGroup, "station", "ORBITAL LAB // 陌上深空工作站核心舱运转正常");
    stationGroup.add(coreGroup);

    // 2) Rotating Voxel Communications Dish on top of Cupola
    const radarGroup = new THREE.Group();
    radarGroup.position.set(0, 1.62, 0);
    addBlock(radarGroup, 0.12, 0.32, 0.12, 0, 0.12, 0, mats.hullGray);
    addBlock(radarGroup, 0.62, 0.40, 0.10, 0, 0.36, 0.08, mats.hullWhite);
    addBlock(radarGroup, 0.44, 0.26, 0.12, 0, 0.36, 0.12, mats.goldFoil);
    addBlock(radarGroup, 0.08, 0.08, 0.26, 0, 0.36, 0.24, mats.cyanGlow);
    tagInteractive(radarGroup, "radar", "COMMS ARRAY // 正在监听事件视界低频引力波");
    stationGroup.add(radarGroup);

    // 3) Main Horizontal Structural Truss Spine & Cargo Walkway
    const trussGroup = new THREE.Group();
    addBlock(trussGroup, 5.4, 0.22, 0.42, 0, -0.04, 0, mats.hullDark);
    addBlock(trussGroup, 5.4, 0.08, 0.54, 0, 0.10, 0, mats.hullLight);
    // Hazard stripes & cargo crates along the walkway
    [-1.75, -1.35, 1.35, 1.75].forEach((tx) => {
      addBlock(trussGroup, 0.16, 0.34, 0.52, tx, -0.02, 0, mats.hazardYellow);
    });
    // Cargo deck side wing (left-front platform)
    addBlock(trussGroup, 1.25, 0.14, 0.92, -1.65, -0.10, 0.42, mats.hullGray);
    addBlock(trussGroup, 0.34, 0.28, 0.30, -2.02, 0.10, 0.62, mats.accentOrange);
    addBlock(trussGroup, 0.28, 0.22, 0.26, -1.66, 0.07, 0.70, mats.goldFoil);
    tagInteractive(trussGroup, "truss", "MAIN TRUSS // 空间站主桁架与物资转运走廊");
    stationGroup.add(trussGroup);

    // 4) Port-side Docking Airlock & Docked Boxy Mini Shuttle Pod
    const dockGroup = new THREE.Group();
    dockGroup.position.set(-2.55, 0.02, 0);
    addBlock(dockGroup, 0.65, 0.76, 0.76, 0, 0, 0, mats.hullLight);
    addBlock(dockGroup, 0.12, 0.84, 0.84, -0.34, 0, 0, mats.cyanGlow);
    // Cute docked blocky shuttle pod
    addBlock(dockGroup, 0.72, 0.52, 0.56, -0.82, 0, 0, mats.hullWhite);
    addBlock(dockGroup, 0.28, 0.24, 0.36, -1.24, 0.02, 0, mats.visorDark);
    addBlock(dockGroup, 0.26, 0.10, 0.86, -0.78, -0.10, 0, mats.accentOrange);
    addBlock(dockGroup, 0.12, 0.26, 0.12, -0.68, 0.34, 0, mats.accentOrange);
    tagInteractive(dockGroup, "shuttle", "DOCKING BAY // 穿梭驳船已对接，准备补给");
    stationGroup.add(dockGroup);

    // 5) Twin Articulated Voxel Solar Wing Arrays (Right & Upper-Right)
    function createSolarWing(sideSign) {
      const wing = new THREE.Group();
      wing.position.set(sideSign * 2.55, 0.04, 0);
      addBlock(wing, 0.34, 0.36, 0.36, 0, 0, 0, mats.hullGray);

      // Upper and lower solar blades built from crisp voxel panel grids
      [-1, 1].forEach((dirY) => {
        const blade = new THREE.Group();
        blade.position.set(sideSign * 0.45, dirY * 1.18, 0);
        addBlock(blade, 0.88, 1.85, 0.06, 0, 0, 0, mats.hullLight);
        // 2x4 voxel solar cells
        for (let cx = -1; cx <= 1; cx += 2) {
          for (let cy = -1.5; cy <= 1.5; cy += 1.0) {
            addBlock(blade, 0.35, 0.38, 0.09, cx * 0.20, cy * 0.44, 0, mats.solarCell);
          }
        }
        addBlock(blade, 0.08, 2.05, 0.10, 0, -dirY * 0.12, 0, mats.goldFoil);
        wing.add(blade);
      });

      tagInteractive(wing, "solar", "SOLAR ARRAY // 正在收集黑洞吸积盘辐射能");
      return wing;
    }

    const solarRight = createSolarWing(1);
    const solarRear = createSolarWing(1);
    solarRear.position.set(1.45, 0.04, -1.55);
    solarRear.rotation.y = Math.PI * 0.5;
    solarRear.scale.setScalar(0.76);
    stationGroup.add(solarRight);
    stationGroup.add(solarRear);

    // 6) Blinking Navigation Beacons
    const beacons = [];
    [
      [2.95, 2.18, 0, mats.redBeacon],
      [2.95, -2.10, 0, mats.greenBeacon],
      [-2.55, 0.52, 0.38, mats.cyanGlow],
      [0.65, 1.48, 0.45, mats.redBeacon]
    ].forEach(([bx, by, bz, bmat]) => {
      const m = addBlock(stationGroup, 0.11, 0.11, 0.11, bx, by, bz, bmat.clone());
      beacons.push(m);
    });

    // 7) Articulated Robotic Crane Arm moving a glowing crate on the upper-left truss
    const craneBase = new THREE.Group();
    craneBase.position.set(-1.35, 0.24, -0.18);
    addBlock(craneBase, 0.28, 0.22, 0.28, 0, 0, 0, mats.hazardYellow);
    const craneArm1 = new THREE.Group();
    craneArm1.position.set(0, 0.12, 0);
    addBlock(craneArm1, 0.11, 0.72, 0.11, 0, 0.36, 0, mats.hullWhite);
    const craneArm2 = new THREE.Group();
    craneArm2.position.set(0, 0.72, 0);
    addBlock(craneArm2, 0.10, 0.58, 0.10, 0, 0.28, 0, mats.hullLight);
    // Glowing cargo cube gripped by the robotic arm
    addBlock(craneArm2, 0.26, 0.26, 0.26, 0, 0.66, 0, mats.cyanGlow);
    craneArm1.add(craneArm2);
    craneBase.add(craneArm1);
    tagInteractive(craneBase, "crane", "MECH ARM // 机械臂正在吊装算力模块");
    stationGroup.add(craneBase);

    /* ----------------------------------------------------------------------
       Four Busy Blocky-Cartoon Astronauts ("正在工作的宇航员")
       ---------------------------------------------------------------------- */
    // Astronaut 1: Orange EVA Welder on the right solar truss with live sparks!
    const astroWelder = createVoxelAstronaut(
      mats.accentOrange,
      "eva-01",
      "EVA-01 维修师 // 正在焊接校准主太阳能板接头"
    );
    astroWelder.root.scale.setScalar(0.68);
    astroWelder.root.position.set(2.05, 0.58, 0.58);
    astroWelder.root.rotation.set(0.12, 0.65, -0.18);
    // Plasma welding torch held in right hand
    addBlock(astroWelder.rightArm, 0.09, 0.09, 0.32, 0, -0.26, 0.18, mats.hullDark);
    addBlock(astroWelder.rightArm, 0.08, 0.08, 0.10, 0, -0.26, 0.36, mats.windowGlow);
    stationGroup.add(astroWelder.root);

    // Safety tether for EVA-01
    const tether1Curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.55, 0.14, 0.18),
      new THREE.Vector3(1.75, 0.35, 0.65),
      new THREE.Vector3(1.98, 0.55, 0.42)
    ]);
    stationGroup.add(new THREE.Mesh(new THREE.TubeGeometry(tether1Curve, 14, 0.018, 6, false), mats.tetherMat));

    // Real-time welding sparks pool around EVA-01's torch junction
    const sparkOrigin = new THREE.Vector3(2.38, 0.42, 0.32);
    const weldSparks = [];
    for (let i = 0; i < 16; i++) {
      const sp = new THREE.Mesh(unitBox, mats.sparkMat.clone());
      sp.scale.setScalar(0.055);
      stationGroup.add(sp);
      weldSparks.push({
        mesh: sp,
        vel: new THREE.Vector3(),
        life: Math.random(),
        maxLife: 0.45 + Math.random() * 0.45
      });
    }
    function resetSpark(s, burst) {
      s.mesh.position.copy(sparkOrigin);
      const spread = burst ? 1.8 : 1.0;
      s.vel.set(
        (Math.random() - 0.35) * 1.4 * spread,
        (Math.random() - 0.25) * 1.5 * spread,
        (Math.random() - 0.35) * 1.4 * spread
      );
      s.life = 0;
      s.maxLife = 0.38 + Math.random() * 0.45;
    }
    weldSparks.forEach((s) => resetSpark(s, false));

    // Astronaut 2: Cobalt Blue Horizon Observer floating near cupola with glowing holo-pad
    const astroObserver = createVoxelAstronaut(
      mats.accentBlue,
      "eva-02",
      "EVA-02 观测员 // 正在用全息终端记录吸积盘光谱"
    );
    astroObserver.root.scale.setScalar(0.68);
    astroObserver.root.position.set(1.18, 1.48, 0.78);
    astroObserver.root.rotation.set(-0.14, -0.58, 0.16);
    // Glowing cyan holo-tablet held in left hand
    addBlock(astroObserver.leftArm, 0.28, 0.20, 0.04, 0.05, -0.26, 0.22, mats.cyanGlow);
    stationGroup.add(astroObserver.root);

    // Thruster puff cubes for EVA-02
    const puffs = [];
    for (let i = 0; i < 6; i++) {
      const pm = new THREE.Mesh(unitBox, mats.puffMat.clone());
      pm.scale.setScalar(0.08);
      stationGroup.add(pm);
      puffs.push({ mesh: pm, phase: i / 6 });
    }

    // Astronaut 3: Amber Gold Cargo Hauler moving back & forth on the cargo walkway carrying energy cube
    const astroHauler = createVoxelAstronaut(
      mats.accentGold,
      "eva-03",
      "EVA-03 搬运员 // 正在将高能计算核心运往主舱"
    );
    astroHauler.root.scale.setScalar(0.64);
    astroHauler.root.position.set(-1.35, 0.36, 0.46);
    astroHauler.leftArm.rotation.x = -1.15;
    astroHauler.rightArm.rotation.x = -1.15;
    // Glowing energy core carried in front of chest
    addBlock(astroHauler.root, 0.28, 0.28, 0.28, 0, 0.16, 0.36, mats.cyanGlow);
    stationGroup.add(astroHauler.root);

    // Astronaut 4: Mint-Cyan EVA Mechanic floating in lower-right foreground servicing a mini CubeSat
    const evaPodGroup = new THREE.Group();
    evaPodGroup.position.set(-0.25, -1.68, 1.42);
    const astroSat = createVoxelAstronaut(
      mats.accentMint,
      "eva-04",
      "EVA-04 卫星工程师 // 正在零重力调试立方星姿态"
    );
    astroSat.root.scale.setScalar(0.66);
    astroSat.root.position.set(-0.42, 0.0, 0.10);
    astroSat.root.rotation.set(0.18, 0.72, -0.22);
    evaPodGroup.add(astroSat.root);

    // Cute rotating Voxel CubeSat beside EVA-04
    const cubeSat = new THREE.Group();
    cubeSat.position.set(0.42, 0.08, 0.0);
    addBlock(cubeSat, 0.34, 0.34, 0.34, 0, 0, 0, mats.goldFoil);
    addBlock(cubeSat, 0.18, 0.18, 0.08, 0, 0, 0.19, mats.visorDark);
    addBlock(cubeSat, 0.07, 0.07, 0.07, 0, 0.22, 0, mats.greenBeacon);
    addBlock(cubeSat, 0.56, 0.24, 0.04, -0.46, 0, 0, mats.solarCell);
    addBlock(cubeSat, 0.56, 0.24, 0.04, 0.46, 0, 0, mats.solarCell);
    tagInteractive(cubeSat, "cubesat", "CUBESAT-M1 // 陌上号微纳实验卫星信号正常");
    evaPodGroup.add(cubeSat);
    stationGroup.add(evaPodGroup);

    // 8) Cute Patrolling Boxy Work Drone orbiting around the station
    const drone = new THREE.Group();
    addBlock(drone, 0.32, 0.28, 0.32, 0, 0, 0, mats.suitWhite);
    addBlock(drone, 0.20, 0.14, 0.06, 0, 0.02, 0.16, mats.visorDark);
    addBlock(drone, 0.10, 0.08, 0.07, 0, 0.02, 0.18, mats.cyanGlow);
    addBlock(drone, 0.48, 0.07, 0.14, 0, 0.04, -0.02, mats.accentOrange);
    addBlock(drone, 0.05, 0.16, 0.05, 0, 0.20, -0.04, mats.hullGray);
    addBlock(drone, 0.08, 0.08, 0.08, 0, 0.29, -0.04, mats.cyanGlow);
    tagInteractive(drone, "drone", "DRONE-09 // 巡检无人机正在扫描空间站外壳");
    stationGroup.add(drone);

    /* ----------------------------------------------------------------------
       Layout Placement (Keeps left typography & bottom dock 100% clear)
       ---------------------------------------------------------------------- */
    function updateLayout() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isMobile = w < 860;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);

      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);

      bhUniforms.uResolution.value.set(w * dpr, h * dpr);
      bhUniforms.uMobile.value = isMobile ? 1.0 : 0.0;

      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      if (isMobile) {
        dioramaRoot.position.set(0.85, -1.35, 0);
        dioramaRoot.scale.setScalar(0.50);
      } else {
        // Open upper-right orbital shelf: 100% clear of left Trajectory card,
        // clear ABOVE all 3 bottom dock cards, and safe inside right viewport edge
        const aspect = w / h;
        const xPos = Math.min(Math.max(aspect * 2.32, 2.9), 4.15);
        dioramaRoot.position.set(xPos, 0.65, 0.2);
        dioramaRoot.scale.setScalar(0.60);
      }
    }

    /* ----------------------------------------------------------------------
       Pointer Tracking & Interactive Raycast Click Feedback
       ---------------------------------------------------------------------- */
    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerCurrent = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    let speedTarget = 1.5;
    let speedCurrent = 1.5;
    let glowTarget = 1.1;
    let glowCurrent = 1.1;
    let drawerOpen = false;
    let pulseBoost = 0;

    window.addEventListener(
      "pointermove",
      (e) => {
        pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointerTarget.y = -((e.clientY / window.innerHeight) * 2 - 1);
      },
      { passive: true }
    );

    window.addEventListener("pointerleave", () => {
      pointerTarget.set(0, 0);
    });

    // Click on the 3D station/astronauts when not clicking UI buttons or drawers
    document.addEventListener("click", (e) => {
      if (drawerOpen) return;
      if (e.target.closest("button, a, .optic-drawer, .orbit-module, .drawer-dock, .brand-lockup, header")) {
        return;
      }
      ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
      ndc.y = -((e.clientY / window.innerHeight) * 2 - 1);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(stationGroup.children, true);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const msg = hitObj.userData.interactMessage || "ORBITAL LAB // 陌上空间站状态正常";
        pulseBoost = 1.0;
        weldSparks.forEach((s) => resetSpark(s, true));
        onInteract(msg, hitObj.userData.interactTag || "station");
      }
    });

    /* ----------------------------------------------------------------------
       Animation Loop
       ---------------------------------------------------------------------- */
    let rafId = null;
    let simTime = 0;
    let lastTs = performance.now();

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) {
        lastTs = now;
        return;
      }

      const dt = Math.min((now - lastTs) * 0.001, 0.05);
      lastTs = now;

      speedCurrent += (speedTarget - speedCurrent) * 0.04;
      glowCurrent += (glowTarget - glowCurrent) * 0.04;
      pulseBoost = Math.max(0, pulseBoost - dt * 1.4);

      const effectiveSpeed = reducedMotion ? 0.12 : speedCurrent + pulseBoost * 1.1;
      simTime += dt;

      // Smooth pointer parallax for both black hole shader and 3D station camera
      pointerCurrent.lerp(pointerTarget, 0.055);
      bhUniforms.uTime.value = simTime;
      bhUniforms.uPointer.value.copy(pointerCurrent);
      bhUniforms.uSpeed.value = effectiveSpeed;
      bhUniforms.uGlow.value = glowCurrent + pulseBoost * 0.22;

      camera.position.x = pointerCurrent.x * 0.26;
      camera.position.y = 0.35 + pointerCurrent.y * 0.24;
      camera.lookAt(0, 0, 0);

      // Station gentle zero-G orbital sway
      stationGroup.rotation.y = -0.38 + Math.sin(simTime * 0.28) * 0.11 + pointerCurrent.x * 0.12;
      stationGroup.rotation.x = 0.16 + Math.cos(simTime * 0.22) * 0.05 - pointerCurrent.y * 0.08;
      stationGroup.rotation.z = -0.14 + Math.sin(simTime * 0.19) * 0.03;
      stationGroup.position.y = Math.sin(simTime * 0.72) * 0.11;

      // Rotating radar dish & tracking solar wings
      radarGroup.rotation.y = simTime * (0.95 + effectiveSpeed * 0.25);
      solarRight.rotation.x = Math.sin(simTime * 0.45) * 0.24;
      solarRear.rotation.z = Math.cos(simTime * 0.42) * 0.18;

      // Robotic crane smoothly articulating
      craneBase.rotation.y = Math.sin(simTime * 0.62) * 0.55;
      craneArm1.rotation.z = 0.35 + Math.sin(simTime * 0.85) * 0.28;
      craneArm2.rotation.z = -0.65 + Math.cos(simTime * 0.85) * 0.35;

      // Blinking navigation beacons
      beacons.forEach((b, i) => {
        const blink = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(simTime * 3.4 + i * 1.7), 3.0);
        b.material.emissiveIntensity = 0.4 + blink * 2.2;
      });

      // Astronaut 1 (Welder): lively torch swing + real-time burst sparks
      astroWelder.rightArm.rotation.x = -0.95 + Math.sin(simTime * 7.5) * 0.18;
      astroWelder.leftArm.rotation.x = -0.45 + Math.cos(simTime * 3.2) * 0.12;
      astroWelder.head.rotation.y = Math.sin(simTime * 1.6) * 0.18;
      astroWelder.root.position.y = 0.58 + Math.sin(simTime * 1.8) * 0.04;

      for (let i = 0; i < weldSparks.length; i++) {
        const s = weldSparks[i];
        s.life += dt * (1.0 + effectiveSpeed * 0.35);
        if (s.life >= s.maxLife) {
          resetSpark(s, pulseBoost > 0.2);
        } else {
          s.mesh.position.addScaledVector(s.vel, dt);
          const frac = 1.0 - s.life / s.maxLife;
          s.mesh.scale.setScalar(0.06 * frac);
        }
      }

      // Astronaut 2 (Observer): zero-G bobbing + kicking feet + thruster puffs
      astroObserver.root.position.y = 1.48 + Math.sin(simTime * 1.35) * 0.12;
      astroObserver.root.rotation.z = 0.16 + Math.sin(simTime * 0.9) * 0.08;
      astroObserver.leftArm.rotation.x = -0.92 + Math.sin(simTime * 1.9) * 0.08;
      astroObserver.rightArm.rotation.z = -0.25 + Math.sin(simTime * 2.1) * 0.14;
      astroObserver.leftLeg.rotation.x = Math.sin(simTime * 2.4) * 0.26;
      astroObserver.rightLeg.rotation.x = -Math.sin(simTime * 2.4) * 0.26;

      for (let i = 0; i < puffs.length; i++) {
        const pf = puffs[i];
        const age = (simTime * 0.95 + pf.phase) % 1.0;
        pf.mesh.position.set(
          astroObserver.root.position.x + 0.18 + age * 0.32,
          astroObserver.root.position.y - 0.12 - age * 0.24,
          astroObserver.root.position.z - 0.22 - age * 0.18
        );
        const sc = 0.09 * (1.0 - age);
        pf.mesh.scale.setScalar(Math.max(0.001, sc));
        pf.mesh.material.opacity = 0.65 * (1.0 - age);
      }

      // Astronaut 3 (Cargo Hauler): patrolling back & forth on the cargo walkway
      const patrol = Math.sin(simTime * (0.68 + effectiveSpeed * 0.12));
      astroHauler.root.position.x = -1.35 + patrol * 0.56;
      astroHauler.root.position.y = 0.36 + Math.abs(Math.sin(simTime * 5.2)) * 0.05;
      astroHauler.root.rotation.y = Math.cos(simTime * (0.68 + effectiveSpeed * 0.12)) >= 0 ? Math.PI * 0.48 : -Math.PI * 0.48;
      astroHauler.leftLeg.rotation.x = Math.sin(simTime * 5.2) * 0.42;
      astroHauler.rightLeg.rotation.x = -Math.sin(simTime * 5.2) * 0.42;

      // Astronaut 4 & CubeSat: floating inspection & gentle spin
      evaPodGroup.position.y = -1.68 + Math.sin(simTime * 1.15 + 1.2) * 0.10;
      cubeSat.rotation.y = simTime * 0.72;
      cubeSat.rotation.x = Math.sin(simTime * 0.5) * 0.25;
      astroSat.rightArm.rotation.x = -0.85 + Math.sin(simTime * 2.8) * 0.24;
      astroSat.leftLeg.rotation.x = Math.sin(simTime * 1.7) * 0.20;
      astroSat.rightLeg.rotation.x = -Math.sin(simTime * 1.7) * 0.20;

      // Patrolling Boxy Work Drone orbiting around the station
      const dAngle = simTime * (0.62 + effectiveSpeed * 0.2 + pulseBoost * 1.4);
      const dx = Math.cos(dAngle) * 2.45;
      const dz = Math.sin(dAngle) * 1.85;
      const dy = 0.78 + Math.sin(dAngle * 2.0) * 0.38;
      drone.position.set(dx, dy, dz);
      drone.rotation.y = -dAngle + Math.PI * 0.5;
      drone.rotation.z = Math.sin(dAngle * 2.0) * 0.14;

      // Render Pass 1 (Black Hole) then Pass 2 (3D Voxel Station & Astronauts)
      renderer.clear();
      renderer.render(bgScene, bgCamera);
      renderer.clearDepth();
      renderer.render(scene, camera);
    }

    updateLayout();
    window.addEventListener("resize", updateLayout);
    rafId = requestAnimationFrame(animate);

    window.addEventListener("beforeunload", () => {
      cancelAnimationFrame(rafId);
      renderer.dispose();
    });

    return {
      setOrbitSpeed(speed, glow) {
        speedTarget = typeof speed === "number" ? speed : 1.5;
        glowTarget = typeof glow === "number" ? glow : 1.1;
      },
      setDrawerOpen(isOpen) {
        drawerOpen = Boolean(isOpen);
      },
      triggerPulse() {
        pulseBoost = 0.85;
      }
    };
  }

  window.HorizonScene3D = { init: createScene3D };
})();
