import { useEffect, useRef } from 'react';

/**
 * Renders a GPU-accelerated, scroll-scrubbed 60fps optical cinema canvas
 * simulating high-resolution refractive laser & corneal wavefront video playback
 * driven directly by GSAP ScrollTrigger scrub progress (0 -> 1).
 */
export default function ScrollFrameShowcase({ progressRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = null;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };

    resize();
    window.addEventListener('resize', resize);

    const start = performance.now();

    const draw = (now) => {
      const t = prefersReducedMotion ? 0 : (now - start) * 0.001;
      const p = progressRef?.current ?? 0; // 0 to 1 across pinned sequence
      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseR = Math.min(w, h) * 0.36;

      // Clear background with subtle warm-to-cool cinematic grade shift
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      if (p < 0.5) {
        bgGrad.addColorStop(0, '#07090d');
        bgGrad.addColorStop(1, '#0d1118');
      } else {
        bgGrad.addColorStop(0, '#090a0d');
        bgGrad.addColorStop(1, '#14100b');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Ambient caustic backdrop modulated by scroll progress
      const glowRadius = baseR * (1.2 + Math.sin(p * Math.PI) * 0.45);
      const ambient = ctx.createRadialGradient(cx, cy, baseR * 0.08, cx, cy, glowRadius * 1.4);
      const goldAlpha = 0.14 + 0.12 * Math.sin(p * Math.PI * 2);
      const cyanAlpha = p > 0.25 && p < 0.78 ? 0.14 : 0.04;
      ambient.addColorStop(0, `rgba(212, 175, 106, ${goldAlpha})`);
      ambient.addColorStop(0.55, `rgba(74, 178, 168, ${cyanAlpha})`);
      ambient.addColorStop(1, 'rgba(5, 6, 8, 0)');
      ctx.fillStyle = ambient;
      ctx.fillRect(0, 0, w, h);

      // Horizontal optical calibration grid lines (subtle cinema viewfinder)
      ctx.strokeStyle = 'rgba(244, 239, 230, 0.04)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 5; i++) {
        const y = (h / 6) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(cx, cy);

      // Scene 1 (0.0 -> 0.38): Wavefront Corneal Topography Mesh
      const s1Weight = Math.max(0, 1 - Math.abs(p - 0.18) / 0.3);
      if (s1Weight > 0.02) {
        ctx.save();
        ctx.rotate(p * 1.4 + t * 0.05);
        for (let ring = 1; ring <= 10; ring++) {
          const r = (baseR * 0.2) + (baseR * 0.92 * (ring / 10));
          ctx.beginPath();
          for (let deg = 0; deg <= 360; deg += 4) {
            const rad = (deg * Math.PI) / 180;
            const wave =
              Math.sin(rad * 6 + p * 12 + ring * 0.5) *
              (baseR * 0.035) *
              Math.sin(p * Math.PI);
            const rr = r + wave;
            const x = Math.cos(rad) * rr;
            const y = Math.sin(rad) * rr;
            if (deg === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.strokeStyle =
            ring % 2 === 0
              ? `rgba(212, 175, 106, ${0.28 * s1Weight})`
              : `rgba(110, 211, 200, ${0.18 * s1Weight})`;
          ctx.lineWidth = ring === 5 ? 1.8 : 1;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Scene 2 (0.28 -> 0.72): Multi-Plane Precision Optical Lenses & Laser Aperture
      const s2Weight = Math.max(0, 1 - Math.abs(p - 0.5) / 0.32);
      if (s2Weight > 0.02) {
        ctx.save();
        const planes = 4;
        for (let i = 0; i < planes; i++) {
          const depthOffset = (i - 1.5) * (p - 0.5) * baseR * 0.9;
          const planeR = baseR * (0.42 + i * 0.17);
          ctx.save();
          ctx.translate(depthOffset * 0.45, depthOffset * -0.15);
          ctx.rotate((i % 2 === 0 ? 1 : -1) * (p * 2.2 + i * 0.4));

          // Glass ring
          ctx.beginPath();
          ctx.arc(0, 0, planeR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(226, 199, 146, ${(0.42 - i * 0.06) * s2Weight})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Precision calibration tick marks
          for (let tick = 0; tick < 24; tick++) {
            const ang = (tick / 24) * Math.PI * 2;
            const inner = planeR - (tick % 6 === 0 ? 12 : 5);
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
            ctx.lineTo(Math.cos(ang) * planeR, Math.sin(ang) * planeR);
            ctx.strokeStyle = `rgba(110, 211, 200, ${0.45 * s2Weight})`;
            ctx.lineWidth = tick % 6 === 0 ? 1.5 : 0.8;
            ctx.stroke();
          }
          ctx.restore();
        }

        // Laser focal point beam
        const beamAngle = p * Math.PI * 4 + t * 0.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(
          Math.cos(beamAngle) * baseR * 1.1,
          Math.sin(beamAngle) * baseR * 1.1,
        );
        ctx.strokeStyle = `rgba(110, 211, 200, ${0.55 * s2Weight})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // Scene 3 (0.62 -> 1.0): Harmonic Clarity & Warm Architectural Halo
      const s3Weight = Math.max(0, (p - 0.58) / 0.42);
      if (s3Weight > 0.02) {
        ctx.save();
        for (let k = 1; k <= 3; k++) {
          const r = baseR * (0.35 + k * 0.25) * (0.85 + s3Weight * 0.25);
          const halo = ctx.createRadialGradient(0, 0, r * 0.82, 0, 0, r);
          halo.addColorStop(0, 'rgba(212, 175, 106, 0)');
          halo.addColorStop(0.5, `rgba(226, 199, 146, ${0.14 * s3Weight})`);
          halo.addColorStop(1, 'rgba(212, 175, 106, 0)');
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fillStyle = halo;
          ctx.fill();
        }

        // Crisp 20/10 focal center ring
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.28, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(244, 239, 230, ${0.55 * s3Weight})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }

      // Central iris / optical core aperture
      ctx.beginPath();
      ctx.arc(0, 0, baseR * (0.09 + 0.03 * Math.sin(p * Math.PI * 2)), 0, Math.PI * 2);
      ctx.fillStyle = '#050608';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 106, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();

      // Bottom timecode scrub line
      const barY = h - 18;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(28, barY, w - 56, 2);
      ctx.fillStyle = '#D4AF6A';
      ctx.fillRect(28, barY, (w - 56) * p, 2);

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(draw);
      }
    };

    animId = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      if (animId) cancelAnimationFrame(animId);
    };
  }, [progressRef]);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full rounded-2xl object-cover"
      aria-label="Scroll-scrubbed optical wavefront and lens architecture preview"
    />
  );
}
