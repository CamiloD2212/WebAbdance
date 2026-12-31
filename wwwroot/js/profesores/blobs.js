import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.186.1/build/three.module.js';

const MAX_BLOBS = 8;
const INITIAL_BLOBS = 8;
const WORLD_HALF_EXTENT = 4.1421356;

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = `
  precision mediump float;

  uniform float uTime;
  uniform float uAspect;
  uniform int uBlobCount;
  uniform vec4 uBlobs[${MAX_BLOBS}];
  uniform vec4 uShape[${MAX_BLOBS}];
  uniform vec4 uBlade;
  uniform float uBladeStrength;

  varying vec2 vUv;

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float smax(float a, float b, float k) {
    return -smin(-a, -b, k);
  }

  float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    return length(pa - ba * h);
  }

  float map2D(vec2 p) {
    float d = 100.0;
    float t = uTime * 0.2; // Movimiento celular súper lento y fluido

    for (int i = 0; i < ${MAX_BLOBS}; i++) {
      if (i >= uBlobCount) break;

      vec2 center = uBlobs[i].xy;
      float r = uBlobs[i].z;
      float seed = uBlobs[i].w;
      vec2 lobeOffset = uShape[i].xy;
      float stretch = uShape[i].z;
      float angle = uShape[i].w;

      vec2 q = p - center;

      float ca = cos(angle), sa = sin(angle);
      vec2 rq = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y);

      vec2 eq = vec2(rq.x / stretch, rq.y * mix(1.0, 1.3, sin(seed) * 0.5 + 0.5));

      // Deformación mucho más lenta y suave
      float morph = sin(rq.x * 1.5 + t + seed) * cos(rq.y * 1.5 - t * 0.8 + seed) * 0.15;
      morph += sin((rq.x - rq.y) * 1.8 - t * 0.5 + seed * 2.0) * 0.10;

      float d1 = length(eq) * mix(1.0, stretch, 0.4) - r + morph;
      float d2 = length(q - lobeOffset) - r * 0.6 + morph * 0.7;

      float blobDist = smin(d1, d2, 0.6);

      // Desvanecemos físicamente la burbuja al salir de la pantalla
      float fadeX = smoothstep(uAspect * 4.1421356 + 2.0, uAspect * 4.1421356 + 0.5, abs(center.x));
      float fadeY = smoothstep(4.1421356 + 2.0, 4.1421356 + 0.5, abs(center.y));
      float blobAlpha = fadeX * fadeY;

      blobDist = mix(10.0, blobDist, blobAlpha);

      d = smin(d, blobDist, 0.9); // Fusión más amplia para interacción de fluidos y contaminación de color
    }

    if (uBladeStrength > 0.01) {
      float cut = sdSegment(p, uBlade.xy, uBlade.zw) - 0.16 * uBladeStrength;
      d = smax(d, -cut, 0.24);
    }

    return d;
  }

  void main() {
    vec2 p2D = (vUv - 0.5) * 2.0 * 4.1421356;
    p2D.x *= uAspect;

    float d = map2D(p2D);

    if (d > 0.0) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float depth = clamp(-d / 0.7, 0.0, 1.0);

    // Gradiente para normales (Da el volumen 3D)
    float eps = 0.1;
    float dx = map2D(p2D + vec2(eps, 0.0)) - d;
    float dy = map2D(p2D + vec2(0.0, eps)) - d;
    vec2 grad = normalize(vec2(dx, dy) + 0.0001);

    // Perfil curvo de cristal
    float edgeFactor = pow(1.0 - depth, 1.5);
    float nz = sqrt(max(0.05, 1.0 - edgeFactor * edgeFactor));
    vec3 normal = normalize(vec3(grad * edgeFactor * 1.2, nz));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);

    vec2 localXY = vec2(0.0);
    float uOffset = 0.0;
    float totalW = 0.0001;

    for (int i = 0; i < ${MAX_BLOBS}; i++) {
      if (i >= uBlobCount) break;

      float fadeX = smoothstep(uAspect * 4.1421356 + 2.0, uAspect * 4.1421356 + 0.5, abs(uBlobs[i].x));
      float fadeY = smoothstep(4.1421356 + 2.0, 4.1421356 + 0.5, abs(uBlobs[i].y));
      float blobAlpha = fadeX * fadeY;

      vec2 q = p2D - uBlobs[i].xy;
      // Multiplicamos el peso por blobAlpha para que no afecte el color al teletransportarse
      float w = (1.0 / (1.0 + dot(q, q) * 1.5)) * blobAlpha;
      localXY += (q / max(uBlobs[i].z, 0.5)) * w;
      uOffset += uBlobs[i].w * w;
      totalW += w;
    }
    localXY /= totalW;
    uOffset /= totalW;

    // =====================================================================
    // FLOW FIELD COLOR SYSTEM (TINTA IRIDISCENTE EN FLUIDO)
    // =====================================================================
    float ndotv = clamp(dot(viewDir, normal), 0.0, 1.0);

    // Fresnel para el borde exterior
    float fresnel = pow(1.0 - ndotv, 3.0);
    float rim = pow(1.0 - ndotv, 6.0);

    // Coordenadas volumétricas base
    vec3 p0 = vec3(localXY * 2.0, nz);
    float timeFlow = uTime * 0.05 + uOffset * 0.2;

    // -----------------------------------------------------------
    // MÚLTIPLES VÓRTICES Y CAMPO DE FLUJO TURBULENTO (DOMAIN WARPING)
    // Simulamos corrientes de viento/fluido chocando entre sí
    // -----------------------------------------------------------

    // Capa 1: Corrientes amplias (Vórtices grandes)
    vec3 flow1 = vec3(
        sin(p0.y * 1.8 + timeFlow) * cos(p0.z * 1.9 - timeFlow),
        cos(p0.x * 2.1 - timeFlow) * sin(p0.z * 1.7 + timeFlow),
        sin(p0.x * 1.6 + timeFlow) * cos(p0.y * 2.2 - timeFlow)
    );

    // Capa 2: Turbulencia media
    vec3 p1 = p0 + flow1 * 1.2;
    vec3 flow2 = vec3(
        cos(p1.z * 2.8 - timeFlow * 1.2) * sin(p1.y * 2.5 + timeFlow * 1.1),
        sin(p1.x * 2.9 + timeFlow * 1.3) * cos(p1.z * 2.6 - timeFlow * 1.0),
        cos(p1.y * 2.7 - timeFlow * 1.1) * sin(p1.x * 3.0 + timeFlow * 1.2)
    );

    // Simplificamos quitando flow3 para ahorrar cálculo en celulares
    vec3 totalFlow = flow1 + flow2 * 0.6;

    // Posición final altamente distorsionada por las corrientes
    vec3 q_vol = p0 + totalFlow * 0.85;

    // -----------------------------------------------------------
    // MEZCLA DE TINTAS IRIDISCENTES
    // -----------------------------------------------------------
    // Creamos "corrientes de pigmento" basadas en el espacio deformado
    float m1 = sin(q_vol.x * 1.3 + q_vol.y * 1.1) * 0.5 + 0.5;
    float m2 = cos(q_vol.y * 1.5 - q_vol.z * 1.4) * 0.5 + 0.5;
    float m3 = sin(q_vol.z * 1.8 + q_vol.x * 1.6) * 0.5 + 0.5;
    float m4 = cos(q_vol.x * 2.2 + q_vol.y * 1.9 + q_vol.z * 1.7) * 0.5 + 0.5;

    // PALETA DICROICA
    vec3 colDeepBlue = vec3(0.02, 0.05, 0.4);
    vec3 colBlue     = vec3(0.0, 0.2, 0.9);
    vec3 colCyan     = vec3(0.0, 0.9, 1.0);
    vec3 colViolet   = vec3(0.5, 0.0, 1.0);
    vec3 colMagenta  = vec3(0.9, 0.0, 0.6);
    vec3 colPink     = vec3(1.0, 0.4, 0.7);

    // Inyectamos las tintas en el flujo
    vec3 inkColor = colDeepBlue; // Fondo líquido oscuro

    // Veta 1: Azul fluyendo hacia Cyan
    inkColor = mix(inkColor, colBlue, smoothstep(0.2, 0.8, m1));
    inkColor = mix(inkColor, colCyan, smoothstep(0.5, 1.0, m1 * m2));

    // Veta 2: Choques de Violeta y Magenta
    inkColor = mix(inkColor, colViolet, smoothstep(0.3, 0.9, m2));
    inkColor = mix(inkColor, colMagenta, smoothstep(0.4, 0.95, m2 * m3));

    // Veta 3: Destellos de Rosa en los cruces de corrientes
    inkColor = mix(inkColor, colPink, smoothstep(0.6, 1.0, m3 * m4));

    // Efecto Dicroico Superficial: la curva de la célula afecta sutilmente el color en los bordes
    inkColor = mix(inkColor, colCyan, smoothstep(0.7, 1.0, m4) * (1.0 - ndotv));
    inkColor = mix(inkColor, colMagenta, smoothstep(0.7, 1.0, m1) * ndotv);

    vec3 finalColor = inkColor;

    // -----------------------------------------------------------
    // LUCES, REFLEJOS Y OPACIDAD
    // -----------------------------------------------------------
    vec3 lightDir1 = normalize(vec3(0.4, 0.7, 0.8));
    vec3 lightDir2 = normalize(vec3(-0.5, -0.5, 0.6));
    vec3 lightDir3 = normalize(vec3(0.8, -0.3, 0.2));

    // Reflejos blancos muy pequeños y duros (Highlights)
    float spec1 = pow(max(dot(normal, normalize(lightDir1 + viewDir)), 0.0), 400.0) * 2.0;
    float spec2 = pow(max(dot(normal, normalize(lightDir2 + viewDir)), 0.0), 300.0) * 1.5;

    finalColor += vec3(1.0) * (spec1 + spec2);

    // Edge lighting coloreado
    float edgeLight = pow(max(dot(normal, lightDir3), 0.0), 2.0) * 1.5;
    finalColor += mix(colCyan, colMagenta, m3) * rim * 1.5;
    finalColor += colViolet * edgeLight * fresnel;

    // Figuras semi-ópacas (ya no son cristal transparente hueco)
    float baseAlpha = 0.85; // Alta opacidad para ver bien el choque de tintas
    float alpha = clamp(baseAlpha + spec1 + spec2 + rim, 0.0, 1.0);

    float softEdge = smoothstep(0.0, 0.055, -d);

    gl_FragColor = vec4(finalColor, alpha * softEdge);
  }
`;

/**
 * Inicializa la escena WebGL de burbujas metaball dicroicas sobre un canvas dado.
 * @param {HTMLCanvasElement} canvas
 * @param {{ reducedMotion?: boolean }} [options]
 * @returns {() => void} Función de limpieza para cancelar animación, listeners y recursos Three.js.
 */
export function initBlobs(canvas, options = {}) {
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
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const getSize = () => {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || canvas.clientWidth || window.innerWidth));
    const height = Math.max(1, Math.round(rect.height || canvas.clientHeight || window.innerHeight));
    return { width, height, rect };
  };

  let currentSize = getSize();
  let currentAspect = currentSize.width / currentSize.height;

  const uniforms = {
    uTime: { value: 0 },
    uAspect: { value: currentAspect },
    uBlobCount: { value: INITIAL_BLOBS },
    uBlobs: { value: Array.from({ length: MAX_BLOBS }, () => new THREE.Vector4()) },
    uShape: { value: Array.from({ length: MAX_BLOBS }, () => new THREE.Vector4()) },
    uBlade: { value: new THREE.Vector4() },
    uBladeStrength: { value: 0 },
  };

  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const state = {
    blobs: Array.from({ length: INITIAL_BLOBS }).map((_, i) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 1.0 + 0.8; // Velocidad base más rápida
      let y = (Math.random() - 0.5) * 8;
      if (reducedMotion && Math.abs(y) < 2.0) {
        y = y >= 0 ? 2.4 : -2.4;
      }
      return {
        x: (Math.random() - 0.5) * 12,
        y,
        baseVx: Math.cos(angle) * speed,
        baseVy: Math.sin(angle) * speed,
        repelVx: 0,
        repelVy: 0,
        steerSign: i % 2 === 0 ? 1 : -1,
        r: Math.random() * 0.45 + 0.65,
        stretch: Math.random() * 0.85 + 1.15,
        lobeDist: Math.random() * 0.45 + 0.35,
        angle: Math.random() * Math.PI * 2,
        angVel: (Math.random() - 0.5) * 0.35,
        offset: i * 3.7 + Math.random() * 2.5,
      };
    }),
    mouse: { x: 999, y: 999, prevX: 999, prevY: 999, active: false },
    blade: { x1: 0, y1: 0, x2: 0, y2: 0, strength: 0 },
  };

  const syncUniforms = (elapsed) => {
    const { blobs, blade } = state;
    uniforms.uTime.value = elapsed;
    uniforms.uAspect.value = currentAspect;
    uniforms.uBlobCount.value = blobs.length;
    uniforms.uBlade.value.set(blade.x1, blade.y1, blade.x2, blade.y2);
    uniforms.uBladeStrength.value = blade.strength;

    for (let i = 0; i < MAX_BLOBS; i++) {
      if (i < blobs.length) {
        const b = blobs[i];
        const lobeAngle = b.angle + Math.sin(elapsed * 0.3 + b.offset) * 1.2;
        const currentDist = b.lobeDist * (0.75 + 0.35 * Math.cos(elapsed * 0.35 + b.offset));
        const lx = Math.cos(lobeAngle) * currentDist;
        const ly = Math.sin(lobeAngle) * currentDist;

        const dynamicStretch = b.stretch + Math.sin(elapsed * 0.25 + b.offset) * 0.25;

        uniforms.uBlobs.value[i].set(b.x, b.y, b.r, b.offset);
        uniforms.uShape.value[i].set(lx, ly, dynamicStretch, b.angle);
      } else {
        uniforms.uBlobs.value[i].set(0, 0, 0, 0);
        uniforms.uShape.value[i].set(0, 0, 1, 0);
      }
    }
  };

  const handleResize = () => {
    currentSize = getSize();
    currentAspect = currentSize.width / currentSize.height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(currentSize.width, currentSize.height, false);
    uniforms.uAspect.value = currentAspect;

    if (reducedMotion) {
      renderer.render(scene, camera);
    }
  };

  const handleMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || window.innerWidth;
    const height = rect.height || window.innerHeight;
    const left = rect.width ? rect.left : 0;
    const top = rect.height ? rect.top : 0;

    const ndcX = ((e.clientX - left) / width) * 2 - 1;
    const ndcY = -((e.clientY - top) / height) * 2 + 1;
    const aspect = width / height;

    const wx = ndcX * WORLD_HALF_EXTENT * aspect;
    const wy = ndcY * WORLD_HALF_EXTENT;

    const m = state.mouse;
    if (!m.active) {
      m.prevX = wx;
      m.prevY = wy;
      m.active = true;
    }
    m.x = wx;
    m.y = wy;
  };

  handleResize();

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);
  }
  window.addEventListener('resize', handleResize, { passive: true });

  let rafId = null;
  let disposed = false;

  if (reducedMotion) {
    syncUniforms(0);
    renderer.render(scene, camera);
  } else {
    window.addEventListener('pointermove', handleMove, { passive: true });

    const startTime = performance.now();
    let lastTime = startTime;

    const tick = (now) => {
      if (disposed) return;

      const delta = (now - lastTime) * 0.001;
      lastTime = now;
      const dt = Math.min(Math.max(delta, 0), 0.05);
      const elapsed = (now - startTime) * 0.001;

      const { blobs, mouse, blade } = state;
      const aspect = currentAspect;
      const boundX = 4.14 * aspect * 0.92;
      const boundY = 4.14 * 0.92;

      const mdx = mouse.x - mouse.prevX;
      const mdy = mouse.y - mouse.prevY;
      const mouseDist = Math.hypot(mdx, mdy);
      const mouseSpeed = mouseDist / Math.max(dt, 0.008);

      const isFastSlice = mouseSpeed > 18.0 && mouseDist > 0.25;

      if (isFastSlice) {
        blade.x1 = mouse.prevX;
        blade.y1 = mouse.prevY;
        blade.x2 = mouse.x;
        blade.y2 = mouse.y;
        blade.strength = 1.0;
      } else {
        blade.strength = Math.max(0, blade.strength - dt * 4.5);
      }

      const MAX_REPEL_SPEED = 4.5;
      const repelDecay = Math.exp(-5.0 * dt);

      for (let i = 0; i < blobs.length; i++) {
        const b = blobs[i];

        b.angle += b.angVel * 0.4 * dt;

        // Amortiguación exponencial suave de la velocidad extra de repulsión
        b.repelVx *= repelDecay;
        b.repelVy *= repelDecay;

        // Repulsión del mouse con componente tangencial para rodear el puntero sin frenarse
        if (mouse.active) {
          const dx = b.x - mouse.x;
          const dy = b.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          const fleeRadius = b.r * 1.4 + 1.5;

          if (dist < fleeRadius) {
            const nx = dist > 0.001 ? dx / dist : Math.cos(b.offset);
            const ny = dist > 0.001 ? dy / dist : Math.sin(b.offset);
            const tx = -ny;
            const ty = nx;

            const dot = b.baseVx * tx + b.baseVy * ty;
            const side = Math.abs(dot) > 0.05 ? Math.sign(dot) : b.steerSign;

            const t = (fleeRadius - dist) / fleeRadius;
            const falloff = t * t * (3.0 - 2.0 * t);
            const force = falloff * 22.0;

            b.repelVx += (nx * 0.75 + tx * side * 0.9) * force * dt;
            b.repelVy += (ny * 0.75 + ty * side * 0.9) * force * dt;
          }
        }

        // Zona segura central con transición suave (sin corte brusco ni bloqueo en y = 0)
        const safeZone = 2.0;
        const absY = Math.abs(b.y);
        if (absY < safeZone) {
          const s = (safeZone - absY) / safeZone;
          const smoothPush = s * s * (3.0 - 2.0 * s);
          const yDir = Math.tanh(b.y * 2.5);
          const xDir = Math.abs(b.baseVx) > 0.05 ? Math.sign(b.baseVx) : b.steerSign;

          b.repelVy += yDir * smoothPush * 7.5 * dt;
          b.repelVx += xDir * smoothPush * 2.5 * dt;
        }

        // Tope máximo para la velocidad de repulsión
        const repelSpeed = Math.hypot(b.repelVx, b.repelVy);
        if (repelSpeed > MAX_REPEL_SPEED) {
          const scale = MAX_REPEL_SPEED / repelSpeed;
          b.repelVx *= scale;
          b.repelVy *= scale;
        }

        // Deriva base constante + micro turbulencias suaves (nunca se anula por el mouse)
        const turbX = Math.sin(elapsed * 0.5 + b.offset) * 0.25;
        const turbY = Math.cos(elapsed * 0.4 + b.offset) * 0.25;
        const totalVx = b.baseVx + turbX + b.repelVx;
        const totalVy = b.baseVy + turbY + b.repelVy;

        b.x += totalVx * dt;
        b.y += totalVy * dt;

        // Wrap-around con margen mayor al radio y solo si la velocidad apunta hacia afuera
        const teleportPadding = Math.max(2.5, b.r * 2.0 + 1.2);
        const tX = boundX + teleportPadding;
        const tY = boundY + teleportPadding;

        if (b.x > tX && totalVx > 0) {
          b.x = -tX;
        } else if (b.x < -tX && totalVx < 0) {
          b.x = tX;
        }

        if (b.y > tY && totalVy > 0) {
          b.y = -tY;
        } else if (b.y < -tY && totalVy < 0) {
          b.y = tY;
        }
      }

      mouse.prevX = mouse.x;
      mouse.prevY = mouse.y;

      syncUniforms(elapsed);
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
    window.removeEventListener('pointermove', handleMove);
    window.removeEventListener('resize', handleResize);
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    scene.remove(mesh);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
