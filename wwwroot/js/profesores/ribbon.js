import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js';

const CAMERA_FOV_DEG = 45;
const CAMERA_Z = 10;

const vertexShader = `
  uniform float uTime;
  uniform float uWidth;
  uniform float uHeight;
  uniform float uCenterY;
  uniform float uWaveAmp;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  vec3 getRibbonPos(vec2 uv) {
    float x = (uv.x - 0.5) * uWidth;
    float v = uv.y - 0.5;
    float yLocal = v * uHeight;

    // Cupping sutil en el perfil de la cinta para dar curvatura 3D en los bordes
    float cup = (v * v - 0.08) * uHeight * 0.45;

    // Torsión viajera (twist) más suave para lucir el grosor de la cinta
    float twist = sin(x * 0.36 - uTime * 0.85) * 0.65
                + cos(x * 0.20 - uTime * 0.52) * 0.30;

    float ct = cos(twist);
    float st = sin(twist);

    float ry = yLocal * ct - cup * st;
    float rz = yLocal * st + cup * ct;

    // Ondas acotadas para flamear únicamente dentro de la 3ra fila
    float waveRaw = sin(x * 0.48 - uTime * 1.45) * 0.62
                  + sin(x * 0.96 - uTime * 2.25 + 1.1) * 0.24
                  + cos(x * 0.24 - uTime * 0.75) * 0.14;
    float waveY = waveRaw * uWaveAmp;

    float waveZ = cos(x * 0.40 - uTime * 1.25) * 0.65
                + sin(x * 0.85 - uTime * 1.95 + 0.5) * 0.25;

    // Micro ondulación textil transversal (borde flameante suave)
    float flutter = sin(x * 2.1 - uTime * 3.2 + v * 3.0) * (uWaveAmp * 0.14) * (0.35 + abs(v));

    return vec3(
      x,
      uCenterY + ry + waveY + flutter,
      rz + waveZ + flutter * 1.1
    );
  }

  void main() {
    vUv = uv;

    vec3 pos = getRibbonPos(uv);

    // Normales analíticas por diferencias finitas para iluminación 3D suave
    float epsU = 0.0025;
    float epsV = 0.01;
    vec3 posU = getRibbonPos(uv + vec2(epsU, 0.0));
    vec3 posV = getRibbonPos(uv + vec2(0.0, epsV));

    vec3 tangent = normalize(posU - pos);
    vec3 bitangent = normalize(posV - pos);
    vec3 displacedNormal = normalize(cross(tangent, bitangent));

    vNormal = normalize((modelMatrix * vec4(displacedNormal, 0.0)).xyz);
    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const fragmentShader = `
  precision highp float;

  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    // Orientamos la normal según la cara visible para que ambos lados reflejen luz 3D
    vec3 normal = normalize(vNormal);
    if (!gl_FrontFacing) {
      normal = -normal;
    }

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(dot(viewDir, normal), 0.0, 1.0);

    float fresnel = pow(1.0 - ndotv, 2.8);
    float rim = pow(1.0 - ndotv, 5.5);

    // =====================================================================
    // FLOW FIELD COLOR SYSTEM (Misma paleta que Blob.jsx, viajando hacia +X)
    // =====================================================================
    float colorTravel = uTime * 0.70;
    float timeFlow = uTime * 0.22;

    vec3 p0 = vec3(
      vUv.x * 7.5 - colorTravel,
      (vUv.y - 0.5) * 2.4,
      normal.z * 1.3 + normal.y * 0.5
    );

    vec3 flow1 = vec3(
      sin(p0.y * 1.8 + timeFlow) * cos(p0.z * 1.9 - timeFlow),
      cos(p0.x * 1.6 - timeFlow) * sin(p0.z * 1.7 + timeFlow),
      sin(p0.x * 1.4 + timeFlow) * cos(p0.y * 2.2 - timeFlow)
    );

    vec3 p1 = p0 + flow1 * 1.15;
    vec3 flow2 = vec3(
      cos(p1.z * 2.6 - timeFlow * 1.2) * sin(p1.y * 2.4 + timeFlow * 1.1),
      sin(p1.x * 2.5 + timeFlow * 1.3) * cos(p1.z * 2.5 - timeFlow),
      cos(p1.y * 2.6 - timeFlow * 1.1) * sin(p1.x * 2.7 + timeFlow * 1.2)
    );

    vec3 q_vol = p0 + (flow1 + flow2 * 0.6) * 0.85;

    float m1 = sin(q_vol.x * 1.3 + q_vol.y * 1.1) * 0.5 + 0.5;
    float m2 = cos(q_vol.y * 1.5 - q_vol.z * 1.4) * 0.5 + 0.5;
    float m3 = sin(q_vol.z * 1.8 + q_vol.x * 1.6) * 0.5 + 0.5;
    float m4 = cos(q_vol.x * 2.2 + q_vol.y * 1.9 + q_vol.z * 1.7) * 0.5 + 0.5;

    // PALETA DICROICA (misma gama de las burbujas)
    vec3 colDeepBlue = vec3(0.02, 0.05, 0.4);
    vec3 colBlue     = vec3(0.0, 0.2, 0.9);
    vec3 colCyan     = vec3(0.0, 0.9, 1.0);
    vec3 colViolet   = vec3(0.5, 0.0, 1.0);
    vec3 colMagenta  = vec3(0.9, 0.0, 0.6);
    vec3 colPink     = vec3(1.0, 0.4, 0.7);
    vec3 colPearl    = vec3(1.0, 0.75, 0.82);

    vec3 inkColor = colDeepBlue;
    inkColor = mix(inkColor, colBlue, smoothstep(0.2, 0.8, m1));
    inkColor = mix(inkColor, colCyan, smoothstep(0.45, 0.98, m1 * m2));
    inkColor = mix(inkColor, colViolet, smoothstep(0.3, 0.9, m2));
    inkColor = mix(inkColor, colMagenta, smoothstep(0.4, 0.95, m2 * m3));
    inkColor = mix(inkColor, colPink, smoothstep(0.58, 1.0, m3 * m4));
    inkColor = mix(inkColor, colPearl, smoothstep(0.75, 1.0, m1 * m4) * 0.65);

    // Efecto Dicroico Superficial
    inkColor = mix(inkColor, colCyan, smoothstep(0.6, 1.0, m4) * (1.0 - ndotv));
    inkColor = mix(inkColor, colMagenta, smoothstep(0.65, 1.0, m1) * ndotv * 0.6);

    vec3 finalColor = inkColor;

    // =====================================================================
    // LUCES, REFLEJOS LÍQUIDOS Y BORDE BRILLANTE
    // =====================================================================
    vec3 lightDir1 = normalize(vec3(0.4, 0.7, 0.8));
    vec3 lightDir2 = normalize(vec3(-0.5, -0.5, 0.6));
    vec3 lightDir3 = normalize(vec3(0.8, -0.3, 0.3));

    float spec1 = pow(max(dot(normal, normalize(lightDir1 + viewDir)), 0.0), 180.0) * 1.45;
    float spec2 = pow(max(dot(normal, normalize(lightDir2 + viewDir)), 0.0), 120.0) * 1.0;
    float sheen = pow(max(dot(normal, normalize(lightDir1 + viewDir)), 0.0), 24.0) * 0.25;

    finalColor += vec3(1.0) * (spec1 + spec2);
    finalColor += mix(colCyan, colPearl, m2) * sheen;

    float edgeLight = pow(max(dot(normal, lightDir3), 0.0), 2.0) * 1.3;
    finalColor += mix(colCyan, colMagenta, m3) * rim * 1.35;
    finalColor += colViolet * edgeLight * fresnel;

    // Realce en los filos superior e inferior de la cinta
    float edgeDist = abs(vUv.y - 0.5) * 2.0;
    float ribbonBorder = smoothstep(0.86, 0.99, edgeDist);
    finalColor += mix(colCyan, colPink, m1) * ribbonBorder * 0.55;

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

/**
 * Inicializa la cinta 3D WebGL y recorta el elemento objetivo siguiendo su línea central.
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement | null} clipTargetEl
 * @param {{ reducedMotion?: boolean }} [options]
 * @returns {() => void} Función de limpieza para cancelar animación, listeners y recursos Three.js.
 */
export function initRibbon(canvas, clipTargetEl, options = {}) {
  if (!canvas) {
    return () => {};
  }

  const reducedMotion = Boolean(
    options.reducedMotion ??
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    depth: true,
    stencil: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);

  const getSize = () => {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || canvas.clientWidth || window.innerWidth));
    const height = Math.max(1, Math.round(rect.height || canvas.clientHeight || window.innerHeight));
    return {
      width,
      height,
      left: rect.width ? rect.left : 0,
      top: rect.height ? rect.top : 0,
    };
  };

  let size = getSize();
  const vFov = THREE.MathUtils.degToRad(CAMERA_FOV_DEG);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEG, size.width / size.height, 0.1, 100);
  camera.position.set(0, 0, CAMERA_Z);

  const uniforms = {
    uTime: { value: 0 },
    uWidth: { value: 20 },
    uHeight: { value: 1.5 },
    uCenterY: { value: -1.65 },
    uWaveAmp: { value: 0.45 },
  };

  const geometry = new THREE.PlaneGeometry(1, 1, 220, 32);
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    side: THREE.DoubleSide,
    transparent: false,
    depthTest: true,
    depthWrite: true,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const updateFrame = (elapsed) => {
    const canvasRect = canvas.getBoundingClientRect();
    const widthPx = canvasRect.width || size.width;
    const heightPx = canvasRect.height || size.height;
    const canvasLeft = canvasRect.width ? canvasRect.left : size.left;
    const canvasTop = canvasRect.height ? canvasRect.top : size.top;

    const aspect = widthPx / heightPx;
    const vpHeight = 2 * Math.tan(vFov / 2) * CAMERA_Z;
    const vpWidth = vpHeight * aspect;

    // Dividimos la pantalla en 4 filas: ubicamos la cinta bien abajo (4ta fila, ~84% desde arriba)
    const rowHeight = vpHeight * 0.25;
    const width = Math.max(vpWidth * 1.35, 18);
    const height = rowHeight * 0.66;
    const centerY = -vpHeight * 0.34;
    const waveAmp = rowHeight * 0.20;

    uniforms.uTime.value = elapsed;
    uniforms.uWidth.value = width;
    uniforms.uHeight.value = height;
    uniforms.uCenterY.value = centerY;
    uniforms.uWaveAmp.value = waveAmp;

    // Recorta la foto de los profes exactamente por la línea central de la cinta
    if (clipTargetEl) {
      const rect = clipTargetEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const halfW = vpWidth * 0.5;
        const halfH = vpHeight * 0.5;
        const cup = -0.08 * height * 0.45;
        const samples = 28;
        const pts = [];

        for (let i = samples; i >= 0; i--) {
          const x = (i / samples - 0.5) * width;
          const twist =
            Math.sin(x * 0.36 - elapsed * 0.85) * 0.65 +
            Math.cos(x * 0.2 - elapsed * 0.52) * 0.3;
          const ry = -cup * Math.sin(twist);
          const rz = cup * Math.cos(twist);

          const waveRaw =
            Math.sin(x * 0.48 - elapsed * 1.45) * 0.62 +
            Math.sin(x * 0.96 - elapsed * 2.25 + 1.1) * 0.24 +
            Math.cos(x * 0.24 - elapsed * 0.75) * 0.14;
          const waveY = waveRaw * waveAmp;
          const waveZ =
            Math.cos(x * 0.4 - elapsed * 1.25) * 0.65 +
            Math.sin(x * 0.85 - elapsed * 1.95 + 0.5) * 0.25;
          const flutter =
            Math.sin(x * 2.1 - elapsed * 3.2) * (waveAmp * 0.14) * 0.35;

          const y = centerY + ry + waveY + flutter;
          const z = rz + waveZ + flutter * 1.1;
          const persp = CAMERA_Z / Math.max(0.5, CAMERA_Z - z);

          const screenX = canvasLeft + (0.5 + (x * persp) / (halfW * 2.0)) * widthPx;
          const screenY = canvasTop + (0.5 - (y * persp) / (halfH * 2.0)) * heightPx;

          const lx = (screenX - rect.left).toFixed(1);
          const ly = (screenY - rect.top).toFixed(1);
          pts.push(`${lx}px ${ly}px`);
        }

        const rightEdge = (rect.width + 200).toFixed(1);
        clipTargetEl.style.clipPath = `polygon(-200px -260px, ${rightEdge}px -260px, ${pts.join(', ')}, -200px -260px)`;
      }
    }
  };

  let lastElapsed = 0;

  const handleResize = () => {
    size = getSize();
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(size.width, size.height, false);

    if (reducedMotion) {
      updateFrame(lastElapsed);
      renderer.render(scene, camera);
    }
  };

  handleResize();

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);
    if (clipTargetEl) {
      resizeObserver.observe(clipTargetEl);
    }
  }
  window.addEventListener('resize', handleResize, { passive: true });

  let rafId = null;
  let disposed = false;

  if (reducedMotion) {
    lastElapsed = 0;
    updateFrame(lastElapsed);
    renderer.render(scene, camera);
  } else {
    const startTime = performance.now();

    const tick = (now) => {
      if (disposed) return;

      lastElapsed = (now - startTime) * 0.001;
      updateFrame(lastElapsed);
      renderer.render(scene, camera);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  }

  return () => {
    disposed = true;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener('resize', handleResize);
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (clipTargetEl) {
      clipTargetEl.style.clipPath = '';
    }
    scene.remove(mesh);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
