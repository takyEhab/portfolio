import { useEffect, useRef } from 'react';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_scroll;
  uniform vec2 u_mouse;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);

    // Subtle optical camera parallax & scroll dive
    vec2 mouseOffset = (u_mouse - 0.5) * 0.14;
    float zoom = 1.0 + u_scroll * 0.65;
    vec2 p = (uv + mouseOffset * (1.0 - u_scroll * 0.5)) / zoom;

    // Scene shift during pinned narrative
    float angleShift = u_scroll * 0.85 + u_time * 0.04;
    float ca = cos(angleShift * 0.2);
    float sa = sin(angleShift * 0.2);
    p = mat2(ca, -sa, sa, ca) * p;

    float r = length(p);
    float a = atan(p.y, p.x);

    // Base deep obsidian tone
    vec3 obsidian = vec3(0.02, 0.024, 0.032);
    vec3 champagne = vec3(0.84, 0.69, 0.43);
    vec3 warmGold = vec3(0.95, 0.82, 0.56);
    vec3 opticalCyan = vec3(0.28, 0.66, 0.64);
    vec3 col = obsidian;

    // 1. Macro Crystalline Iris Structure
    float pupilRadius = mix(0.16, 0.11, smoothstep(0.0, 0.45, u_scroll));
    float irisOuter = 0.56;

    // Radial organic iris striations
    float fibers = fbm(vec2(a * 14.0 + sin(r * 10.0) * 0.4, r * 18.0 - u_time * 0.05));
    float fineFibers = noise(vec2(a * 48.0, r * 35.0));
    float collarette = smoothstep(0.08, 0.0, abs(r - (pupilRadius + 0.12 + fibers * 0.03)));

    float irisMask = smoothstep(pupilRadius - 0.015, pupilRadius + 0.03, r) *
                     smoothstep(irisOuter + 0.04, irisOuter - 0.05, r);

    vec3 irisInnerCol = mix(warmGold * 0.95, champagne * 0.65, smoothstep(pupilRadius, irisOuter, r));
    irisInnerCol = mix(irisInnerCol, opticalCyan * 0.45, smoothstep(0.32, 0.55, r) * 0.35);

    float fiberHighlight = pow(fibers * 0.7 + fineFibers * 0.35, 1.6);
    vec3 irisColor = irisInnerCol * (0.32 + fiberHighlight * 1.35) + champagne * collarette * 0.35;

    // Fade iris softly into architectural wavefront later in scroll
    float irisPresence = 1.0 - smoothstep(0.55, 0.92, u_scroll) * 0.55;
    col = mix(col, irisColor, irisMask * irisPresence);

    // Limbal ring (crisp dark outer edge with subtle gold rim light)
    float limbal = smoothstep(0.035, 0.0, abs(r - irisOuter));
    col += champagne * limbal * 0.18 * irisPresence;

    // 2. Specular Corneal Light Reflection (studio softbox glint)
    vec2 glintPos = p - vec2(-0.14, 0.14) + mouseOffset * 0.45;
    float glint = smoothstep(0.09, 0.01, length(glintPos)) * 0.42;
    vec2 glint2Pos = p - vec2(0.18, -0.11) + mouseOffset * 0.25;
    float glint2 = smoothstep(0.035, 0.004, length(glint2Pos)) * 0.28;
    col += vec3(0.98, 0.95, 0.90) * (glint + glint2) * irisPresence;

    // 3. Precision Wavefront Topography & Femtosecond Rings (driven by scroll)
    float wavePhase = smoothstep(0.15, 0.75, u_scroll);
    float ringWave = sin(r * 55.0 - u_scroll * 16.0 - u_time * 1.2);
    float rings = smoothstep(0.92, 0.99, ringWave) * smoothstep(0.85, 0.18, r) * wavePhase;
    col += mix(champagne, opticalCyan, 0.45) * rings * 0.28;

    // Rotating focal reticle sweep during diagnostic act
    float sweepAngle = fract((a + 3.14159) / 6.28318 - u_scroll * 1.5 - u_time * 0.08);
    float sweepBeam = smoothstep(0.16, 0.0, sweepAngle) * smoothstep(0.58, 0.18, r) * wavePhase;
    col += opticalCyan * sweepBeam * 0.14;

    // 4. Warm Atmospheric Caustics & Vignette
    float glow = exp(-r * 2.1) * (0.22 + 0.12 * sin(u_time * 0.5));
    col += champagne * glow * (0.35 + u_scroll * 0.25);

    // Subtle cinematic film grain
    float grain = (hash(gl_FragCoord.xy + fract(u_time) * 100.0) - 0.5) * 0.025;
    col += grain;

    // Soft editorial vignette so typography remains ultra-legible
    float vignette = smoothstep(1.25, 0.25, length(uv));
    col *= mix(0.45, 1.0, vignette);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

function drawFallback2D(ctx, width, height, state) {
  const { scroll, mouseX, mouseY, time } = state;
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5 + (mouseX - 0.5) * -40;
  const cy = height * 0.5 + (mouseY - 0.5) * -40;
  const minDim = Math.min(width, height);
  const scale = 1 + scroll * 0.45;
  const maxR = minDim * 0.34 * scale;

  // Ambient champagne glow
  const outerGrad = ctx.createRadialGradient(cx, cy, maxR * 0.15, cx, cy, maxR * 1.8);
  outerGrad.addColorStop(0, 'rgba(212, 175, 106, 0.22)');
  outerGrad.addColorStop(0.5, 'rgba(42, 111, 104, 0.08)');
  outerGrad.addColorStop(1, 'rgba(5, 6, 8, 0)');
  ctx.fillStyle = outerGrad;
  ctx.fillRect(0, 0, width, height);

  // Iris outer & inner gradient
  const irisGrad = ctx.createRadialGradient(cx, cy, maxR * 0.28, cx, cy, maxR);
  irisGrad.addColorStop(0, '#050608');
  irisGrad.addColorStop(0.28, '#050608');
  irisGrad.addColorStop(0.36, 'rgba(226, 199, 146, 0.55)');
  irisGrad.addColorStop(0.65, 'rgba(176, 136, 74, 0.38)');
  irisGrad.addColorStop(0.92, 'rgba(42, 111, 104, 0.22)');
  irisGrad.addColorStop(1, 'rgba(5, 6, 8, 0)');

  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fillStyle = irisGrad;
  ctx.fill();

  // Radial optical striations
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(scroll * 0.5 + time * 0.03);
  const rays = 96;
  for (let i = 0; i < rays; i++) {
    const angle = (i / rays) * Math.PI * 2;
    const len = maxR * (0.85 + 0.12 * Math.sin(i * 3.7));
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * maxR * 0.3, Math.sin(angle) * maxR * 0.3);
    ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(226, 199, 146, 0.14)' : 'rgba(110, 211, 200, 0.06)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Precision wavefront focal rings
  for (let ring = 1; ring <= 4; ring++) {
    const r = maxR * (0.35 + ring * 0.16);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(212, 175, 106, ${0.18 * (0.3 + scroll * 0.7)})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

export default function OpticalCinemaCanvas({ telemetryRef, onRendererReady }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let gl = null;
    let program = null;
    let animId = null;
    let use2DFallback = false;
    let ctx2d = null;

    const initWebGL = () => {
      try {
        const context =
          canvas.getContext('webgl', {
            antialias: false,
            alpha: false,
            powerPreference: 'high-performance',
          }) ||
          canvas.getContext('experimental-webgl');

        if (!context) return false;

        const compile = (type, source) => {
          const shader = context.createShader(type);
          context.shaderSource(shader, source);
          context.compileShader(shader);
          if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
            context.deleteShader(shader);
            return null;
          }
          return shader;
        };

        const vs = compile(context.VERTEX_SHADER, VERTEX_SHADER);
        const fs = compile(context.FRAGMENT_SHADER, FRAGMENT_SHADER);
        if (!vs || !fs) return false;

        const prog = context.createProgram();
        context.attachShader(prog, vs);
        context.attachShader(prog, fs);
        context.linkProgram(prog);
        if (!context.getProgramParameter(prog, context.LINK_STATUS)) {
          return false;
        }

        const buffer = context.createBuffer();
        context.bindBuffer(context.ARRAY_BUFFER, buffer);
        context.bufferData(
          context.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          context.STATIC_DRAW,
        );

        const positionLoc = context.getAttribLocation(prog, 'a_position');
        context.enableVertexAttribArray(positionLoc);
        context.vertexAttribPointer(positionLoc, 2, context.FLOAT, false, 0, 0);

        gl = context;
        program = prog;
        return true;
      } catch {
        return false;
      }
    };

    const webglOk = initWebGL();
    if (!webglOk) {
      use2DFallback = true;
      ctx2d = canvas.getContext('2d');
    }

    if (onRendererReady) {
      onRendererReady(webglOk ? 'WebGL GLSL Shader (60fps)' : 'Canvas 2D Fallback');
    }

    const handleResize = () => {
      const isMobile = window.innerWidth < 768;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const startTime = performance.now();

    const renderFrame = (now) => {
      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
      const state = telemetryRef?.current || {
        scroll: 0,
        mouseX: 0.5,
        mouseY: 0.5,
      };

      if (gl && program) {
        gl.useProgram(program);
        const resLoc = gl.getUniformLocation(program, 'u_resolution');
        const timeLoc = gl.getUniformLocation(program, 'u_time');
        const scrollLoc = gl.getUniformLocation(program, 'u_scroll');
        const mouseLoc = gl.getUniformLocation(program, 'u_mouse');

        gl.uniform2f(resLoc, canvas.width, canvas.height);
        gl.uniform1f(timeLoc, elapsed);
        gl.uniform1f(scrollLoc, state.scroll || 0);
        gl.uniform2f(mouseLoc, state.mouseX ?? 0.5, state.mouseY ?? 0.5);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      } else if (use2DFallback && ctx2d) {
        drawFallback2D(ctx2d, canvas.width, canvas.height, {
          scroll: state.scroll || 0,
          mouseX: state.mouseX ?? 0.5,
          mouseY: state.mouseY ?? 0.5,
          time: elapsed,
        });
      }

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animId) cancelAnimationFrame(animId);
      if (gl && program) {
        gl.deleteProgram(program);
      }
    };
  }, [telemetryRef, onRendererReady]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
