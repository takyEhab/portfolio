import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Eye,
  Layers,
  PhoneCall,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import OpticalCinemaCanvas from './OpticalCinemaCanvas';
import ScrollFrameShowcase from './ScrollFrameShowcase';

gsap.registerPlugin(ScrollTrigger);

const NARRATIVE_SCENES = [
  {
    index: '01',
    eyebrow: 'WAVEFRONT TOPOGRAPHY',
    title: 'Mapped to the Micron Before Light Touches Tissue.',
    body: 'Every eye carries an optical signature as distinct as a fingerprint. High-frequency corneal mapping captures 100,000+ elevation points in under two seconds—guiding every pulse with sub-micron certainty.',
    metric: '100,000+ Focal Points',
  },
  {
    index: '02',
    eyebrow: 'FEMTOSECOND SCULPTING',
    title: 'Nine Seconds of Silent Cold-Laser Architecture.',
    body: 'No blades, no thermal stress, no compromise. Precision femtosecond optics reshape the corneal stroma through a keyhole micro-incision, preserving structural integrity and natural tear-film stability.',
    metric: '9-Second Laser Window',
  },
  {
    index: '03',
    eyebrow: 'CONCIERGE RECOVERY',
    title: 'Designed Around Circadian Calm & Rapid Clarity.',
    body: 'From private dark-stone preparation suites to next-morning 20/15 visual freedom, every touchpoint replaces clinical friction with quiet hospitality and direct surgeon continuity.',
    metric: '24-Hour Return to Life',
  },
];

const PROCEDURES = [
  {
    id: 'smile-pro',
    tag: 'FLAGSHIP LASER',
    title: 'SMILE® Pro Vision',
    duration: '9 Seconds / Eye',
    summary:
      'Minimally invasive flapless keyhole correction engineered for executives, athletes, and active lifestyles seeking next-day acuity.',
    highlights: ['Flapless micro-incision', 'Preserves corneal strength', 'Minimal dry-eye impact'],
  },
  {
    id: 'lens-exchange',
    tag: 'BESPOKE OPTICS',
    title: 'Custom Refractive Lens',
    duration: '15 Min Suite',
    summary:
      'Tailored extended-depth-of-focus and multifocal intraocular architecture delivering crisp near, intermediate, and distance clarity.',
    highlights: ['Eliminates reading glasses', 'Lifetime optical stability', 'UV & blue-light filtration'],
  },
  {
    id: 'retinal-diagnostics',
    tag: 'PREVENTIVE CARE',
    title: 'Executive OCT Suite',
    duration: '45 Min Assessment',
    summary:
      'Hospital-grade swept-source optical coherence tomography and macular wellness profiling with comprehensive one-on-one review.',
    highlights: ['Micron-scale retinal layers', 'Optic nerve baseline archive', 'Direct MD consultation'],
  },
];

const OUTCOMES = [
  { value: 99.4, suffix: '%', decimals: 1, label: 'Achieve 20/20 or Better Acuity' },
  { value: 9, suffix: 's', decimals: 0, label: 'Active Femtosecond Laser Time' },
  { value: 14200, suffix: '+', decimals: 0, label: 'Bespoke Procedures Completed' },
  { value: 24, suffix: 'h', decimals: 0, label: 'Typical Return to Daily Routine' },
];

export default function EyeClinicPage({ onBack }) {
  const rootRef = useRef(null);
  const lenisRef = useRef(null);
  const telemetryRef = useRef({ scroll: 0, mouseX: 0.5, mouseY: 0.5, velocity: 0 });
  const cinemaProgressRef = useRef(0);

  const [introDone, setIntroDone] = useState(false);
  const [activeScene, setActiveScene] = useState(0);
  const [rendererMode, setRendererMode] = useState('Initializing WebGL...');
  const [specDrawerOpen, setSpecDrawerOpen] = useState(false);
  const [hudStats, setHudStats] = useState({ progress: 0, velocity: 0 });

  // Conversion Form State
  const [inquiryMode, setInquiryMode] = useState('call'); // 'call' | 'quote'
  const [selectedProcedure, setSelectedProcedure] = useState('SMILE® Pro Vision');
  const [consultFormat, setConsultFormat] = useState('Private In-Clinic Assessment');
  const [formState, setFormState] = useState({ name: '', contact: '', notes: '' });
  const [submitted, setSubmitted] = useState(false);

  // Track subtle mouse parallax for WebGL shader
  useEffect(() => {
    const handleMouseMove = (e) => {
      telemetryRef.current.mouseX = e.clientX / Math.max(1, window.innerWidth);
      telemetryRef.current.mouseY = 1 - e.clientY / Math.max(1, window.innerHeight);
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Initialize Lenis + GSAP ScrollTrigger + MatchMedia
  useEffect(() => {
    const prevScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let introTimer = null;
    if (prefersReducedMotion) {
      setIntroDone(true);
    } else {
      introTimer = setTimeout(() => setIntroDone(true), 850);
    }

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;

    let lastHudUpdate = 0;
    lenis.on('scroll', (e) => {
      ScrollTrigger.update();
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const norm = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      telemetryRef.current.scroll = norm;
      telemetryRef.current.velocity = e.velocity || 0;

      const now = performance.now();
      if (now - lastHudUpdate > 70) {
        lastHudUpdate = now;
        setHudStats({
          progress: Math.round(norm * 100),
          velocity: Math.abs(e.velocity || 0).toFixed(2),
        });
      }
    });

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // Hero Entrance Stagger
      if (!prefersReducedMotion) {
        gsap.from('.hero-stagger', {
          y: 36,
          opacity: 0,
          duration: 1.05,
          stagger: 0.12,
          ease: 'power3.out',
          delay: 0.45,
        });
      }

      // Hero gentle scroll-fade into Act I
      gsap.to('.hero-content', {
        yPercent: -14,
        opacity: 0.12,
        ease: 'none',
        scrollTrigger: {
          trigger: '#clinic-hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      // Desktop Pinned "Movie Trailer" Narrative (Graceful stacked fallback on mobile!)
      mm.add('(min-width: 1024px)', () => {
        ScrollTrigger.create({
          trigger: '#clinic-cinema-pin',
          start: 'top top',
          end: '+=2400',
          pin: true,
          scrub: 0.85,
          anticipatePin: 1,
          onUpdate: (self) => {
            cinemaProgressRef.current = self.progress;
            const sceneIdx = self.progress < 0.34 ? 0 : self.progress < 0.68 ? 1 : 2;
            setActiveScene(sceneIdx);
          },
        });

        // Subtle parallax depth on procedure cards
        gsap.utils.toArray('.procedure-card-parallax').forEach((card, i) => {
          gsap.fromTo(
            card,
            { y: i === 1 ? 28 : 10 },
            {
              y: i === 1 ? -24 : -8,
              ease: 'none',
              scrollTrigger: {
                trigger: '#clinic-procedures',
                start: 'top bottom',
                end: 'bottom top',
                scrub: true,
              },
            },
          );
        });
      });

      // Mobile non-pinned scroll progress for canvas
      mm.add('(max-width: 1023px)', () => {
        ScrollTrigger.create({
          trigger: '#clinic-cinema-pin',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            cinemaProgressRef.current = self.progress;
          },
        });
      });

      // Outcome Counter Animation
      gsap.utils.toArray('.outcome-counter').forEach((el) => {
        const target = parseFloat(el.dataset.target || '0');
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const suffix = el.dataset.suffix || '';
        const obj = { val: 0 };

        gsap.to(obj, {
          val: target,
          duration: 1.6,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
          onUpdate: () => {
            const formatted =
              decimals > 0
                ? obj.val.toFixed(decimals)
                : Math.round(obj.val).toLocaleString();
            el.textContent = `${formatted}${suffix}`;
          },
        });
      });
    }, rootRef);

    return () => {
      if (introTimer) clearTimeout(introTimer);
      document.documentElement.style.scrollBehavior = prevScrollBehavior;
      gsap.ticker.remove(tick);
      ctx.revert();
      ScrollTrigger.getAll().forEach((st) => st.kill());
      lenis.destroy();
    };
  }, []);

  const scrollToSection = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -40, duration: 1.3 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectProcedure = (title) => {
    setSelectedProcedure(title);
    setInquiryMode('quote');
    setSubmitted(false);
    scrollToSection('#clinic-consult');
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.contact.trim()) return;
    setSubmitted(true);
  };

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen overflow-x-clip bg-[#050608] font-body text-[#F4EFE6] selection:bg-[#D4AF6A]/30 selection:text-[#F4EFE6]"
    >
      {/* Fullscreen WebGL / Canvas Optical Backdrop */}
      <OpticalCinemaCanvas
        telemetryRef={telemetryRef}
        onRendererReady={setRendererMode}
      />

      {/* Cinematic Opening Aperture Curtain */}
      <AnimatePresence>
        {!introDone && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } }}
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#050608]"
          >
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.55 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[#D4AF6A]/40">
                <div className="h-10 w-10 animate-ping rounded-full border border-[#D4AF6A]/30" />
                <Eye className="absolute h-5 w-5 text-[#D4AF6A]" />
              </div>
              <p className="font-heading text-[11px] tracking-[0.35em] text-[#D4AF6A] uppercase">
                Calibrating Optics · 20/10
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Luxury Minimal Sticky Navigation */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#050608]/65 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-stone-300 transition-colors hover:border-[#D4AF6A]/50 hover:text-white"
              title="Return to Taky Gad's Main Portfolio"
            >
              <ArrowLeft size={13} />
              <span className="hidden sm:inline">Portfolio</span>
            </button>

            <a
              href="#clinic-hero"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('#clinic-hero');
              }}
              className="flex items-center gap-2.5"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#D4AF6A]/50 bg-[#D4AF6A]/10">
                <Eye className="h-3.5 w-3.5 text-[#D4AF6A]" />
              </span>
              <div className="leading-none">
                <span className="block font-serif text-lg font-semibold tracking-[0.14em] text-[#F4EFE6]">
                  AURELIA
                </span>
                <span className="block text-[9px] tracking-[0.26em] text-[#D4AF6A]/85 uppercase">
                  Eye Institute
                </span>
              </div>
            </a>
          </div>

          <nav className="hidden items-center gap-8 text-xs tracking-[0.16em] text-stone-300 uppercase md:flex">
            <button
              type="button"
              onClick={() => scrollToSection('#clinic-cinema-pin')}
              className="transition-colors hover:text-[#D4AF6A]"
            >
              Optical Film
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('#clinic-procedures')}
              className="transition-colors hover:text-[#D4AF6A]"
            >
              Procedures
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('#clinic-surgeon')}
              className="transition-colors hover:text-[#D4AF6A]"
            >
              The Surgeon
            </button>
          </nav>

          <button
            type="button"
            onClick={() => {
              setInquiryMode('call');
              scrollToSection('#clinic-consult');
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#D4AF6A] px-4 py-2 text-xs font-semibold tracking-wide text-[#050608] shadow-[0_0_24px_rgba(212,175,106,0.3)] transition-all hover:bg-[#E5C98B] hover:scale-[1.02]"
          >
            <span>Book Private Call</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </header>

      {/* Main Content Layer */}
      <main className="relative z-10">
        {/* ACT 0: HERO */}
        <section
          id="clinic-hero"
          className="relative flex min-h-screen flex-col justify-between px-4 pt-28 pb-12 sm:px-8 lg:px-12"
        >
          <div className="hero-content mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center">
            <div className="hero-stagger mb-6 inline-flex w-fit items-center gap-2.5 rounded-full border border-[#D4AF6A]/30 bg-black/40 px-4 py-1.5 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF6A]" />
              <span className="font-heading text-[11px] tracking-[0.22em] text-[#E5C98B] uppercase">
                Private Microsurgical Ophthalmology · Concept Showcase
              </span>
            </div>

            <h1 className="hero-stagger max-w-4xl font-serif text-5xl font-medium leading-[1.03] tracking-tight text-[#F4EFE6] sm:text-7xl lg:text-[5.5rem]">
              Precision Vision,{' '}
              <span className="block italic text-[#D4AF6A]">Framed Like Art.</span>
            </h1>

            <p className="hero-stagger mt-7 max-w-xl text-base leading-relaxed text-stone-300 sm:text-lg">
              Bespoke laser vision correction and custom refractive lens architecture—guided
              by 100,000-point wavefront topography inside a tranquil private surgical suite.
            </p>

            <div className="hero-stagger mt-10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setInquiryMode('call');
                  scrollToSection('#clinic-consult');
                }}
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#D4AF6A] px-7 py-3.5 text-sm font-semibold text-[#050608] shadow-[0_0_32px_rgba(212,175,106,0.28)] transition-all hover:bg-[#E5C98B]"
              >
                <PhoneCall size={16} />
                <span>Book a Private Call</span>
                <ChevronRight
                  size={16}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  setInquiryMode('quote');
                  scrollToSection('#clinic-consult');
                }}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-7 py-3.5 text-sm font-medium text-[#F4EFE6] backdrop-blur-md transition-all hover:border-[#D4AF6A]/60 hover:bg-white/10"
              >
                <span>Request Tailored Quote</span>
              </button>
            </div>
          </div>

          {/* Bottom Hero Editorial Metadata & Scroll Prompt */}
          <div className="hero-stagger mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-4 border-t border-white/10 pt-6 text-xs text-stone-400">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <span className="block text-[10px] tracking-[0.2em] text-stone-500 uppercase">
                  Motion Stack
                </span>
                <span className="font-heading text-stone-200">
                  GSAP ScrollTrigger + Lenis + WebGL
                </span>
              </div>
              <div className="hidden sm:block">
                <span className="block text-[10px] tracking-[0.2em] text-stone-500 uppercase">
                  Primary Objective
                </span>
                <span className="font-heading text-stone-200">
                  High-Trust Lead Conversion
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('#clinic-cinema-pin')}
              className="inline-flex items-center gap-2 font-heading text-[11px] tracking-[0.24em] text-[#D4AF6A] uppercase transition-opacity hover:opacity-80"
            >
              <span>Scroll to Scrub Trailer</span>
              <span className="inline-block h-4 w-px bg-[#D4AF6A]/70" />
            </button>
          </div>
        </section>

        {/* ACT I: PINNED "MOVIE TRAILER" SCROLL-SCRUBBED SEQUENCE */}
        <section
          id="clinic-cinema-pin"
          className="relative border-y border-white/10 bg-[#050608]/80 backdrop-blur-sm"
        >
          <div className="mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-4 py-20 sm:px-8 lg:px-12">
            {/* Section label */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-heading text-xs tracking-[0.25em] text-[#D4AF6A] uppercase">
                  Act I · Scroll-Synchronized Optical Film
                </span>
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-heading text-[11px] tracking-wider text-stone-300 tabular-nums">
                SCENE {NARRATIVE_SCENES[activeScene].index} / 03 · SCROLL SCRUB
              </span>
            </div>

            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Synchronized Editorial Narrative Column */}
              <div className="space-y-6 lg:col-span-5">
                {/* Progress step pills */}
                <div className="flex items-center gap-2">
                  {NARRATIVE_SCENES.map((scene, idx) => (
                    <div
                      key={scene.index}
                      className={`h-1 flex-1 rounded-full transition-all duration-500 ${
                        idx <= activeScene ? 'bg-[#D4AF6A]' : 'bg-white/15'
                      }`}
                    />
                  ))}
                </div>

                {/* Desktop animated scene swap / Mobile shows active + cards below */}
                <div className="hidden lg:block">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={NARRATIVE_SCENES[activeScene].index}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -14 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-5"
                    >
                      <p className="font-heading text-xs tracking-[0.24em] text-[#6ED3C8] uppercase">
                        {NARRATIVE_SCENES[activeScene].index} —{' '}
                        {NARRATIVE_SCENES[activeScene].eyebrow}
                      </p>
                      <h2 className="font-serif text-4xl font-medium leading-[1.1] text-[#F4EFE6] xl:text-5xl">
                        {NARRATIVE_SCENES[activeScene].title}
                      </h2>
                      <p className="text-base leading-relaxed text-stone-300">
                        {NARRATIVE_SCENES[activeScene].body}
                      </p>
                      <div className="pt-2">
                        <span className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF6A]/30 bg-[#D4AF6A]/10 px-3.5 py-2 font-heading text-xs tracking-wider text-[#E5C98B]">
                          <Sparkles size={13} />
                          {NARRATIVE_SCENES[activeScene].metric}
                        </span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Mobile graceful stacked scenes (no scroll-pin lock on touch) */}
                <div className="space-y-4 lg:hidden">
                  {NARRATIVE_SCENES.map((scene) => (
                    <div
                      key={scene.index}
                      className="rounded-xl border border-white/10 bg-white/[0.03] p-5"
                    >
                      <p className="font-heading text-[11px] tracking-[0.2em] text-[#6ED3C8] uppercase">
                        {scene.index} — {scene.eyebrow}
                      </p>
                      <h3 className="mt-2 font-serif text-2xl font-medium text-[#F4EFE6]">
                        {scene.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-stone-300">
                        {scene.body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Scroll-Scrubbed Optical Cinema Viewport */}
              <div className="lg:col-span-7">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#07090d] shadow-[0_30px_90px_rgba(0,0,0,0.85)]">
                  <ScrollFrameShowcase progressRef={cinemaProgressRef} />

                  {/* Corner cinema HUD */}
                  <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-black/60 px-3 py-1 backdrop-blur-md">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#6ED3C8]" />
                    <span className="font-heading text-[10px] tracking-[0.2em] text-stone-200 uppercase">
                      Scroll-Driven Sequence · MP4/WebM Ready
                    </span>
                  </div>

                  <div className="pointer-events-none absolute top-4 right-4 hidden rounded-full border border-white/10 bg-black/60 px-3 py-1 font-heading text-[10px] tracking-widest text-[#D4AF6A] tabular-nums backdrop-blur-md sm:block">
                    SCROLL {hudStats.progress}%
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ACT II: SIGNATURE PROCEDURES (PARALLAX + FRAMER MOTION) */}
        <section
          id="clinic-procedures"
          className="relative bg-[#07090d]/85 px-4 py-24 backdrop-blur-sm sm:px-8 lg:px-12 lg:py-32"
        >
          <div className="mx-auto max-w-6xl">
            <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <p className="font-heading text-xs tracking-[0.24em] text-[#D4AF6A] uppercase">
                  Act II · Signature Modalities
                </p>
                <h2 className="mt-3 font-serif text-4xl font-medium text-[#F4EFE6] sm:text-5xl">
                  Curated Clinical Pathways
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-stone-400">
                Each surgical plan is custom-engineered from your biometric cornea map.
                Select a pathway below to request a transparent, all-inclusive quote.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {PROCEDURES.map((proc) => (
                <motion.div
                  key={proc.id}
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="procedure-card-parallax group flex flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-7 backdrop-blur-md transition-colors hover:border-[#D4AF6A]/45"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-[10px] tracking-[0.22em] text-[#D4AF6A] uppercase">
                        {proc.tag}
                      </span>
                      <span className="rounded-full border border-white/10 bg-black/40 px-2.5 py-1 text-[11px] text-stone-300">
                        {proc.duration}
                      </span>
                    </div>

                    <h3 className="mt-5 font-serif text-3xl font-medium text-[#F4EFE6]">
                      {proc.title}
                    </h3>

                    <p className="mt-3 text-sm leading-relaxed text-stone-300">
                      {proc.summary}
                    </p>

                    <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-xs text-stone-300">
                      {proc.highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2.5">
                          <span className="h-1 w-1 rounded-full bg-[#D4AF6A]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectProcedure(proc.title)}
                    className="mt-8 inline-flex w-full items-center justify-between rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-xs font-semibold tracking-wide text-[#F4EFE6] transition-all group-hover:border-[#D4AF6A] group-hover:bg-[#D4AF6A] group-hover:text-[#050608]"
                  >
                    <span>Request Quote for {proc.title}</span>
                    <ArrowUpRight size={15} />
                  </button>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ACT III: SURGEON AUTHORITY & OUTCOME COUNTERS */}
        <section
          id="clinic-surgeon"
          className="relative border-t border-white/10 bg-[#050608]/90 px-4 py-24 backdrop-blur-sm sm:px-8 lg:px-12"
        >
          <div className="mx-auto max-w-6xl">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="font-heading text-xs tracking-[0.24em] text-[#D4AF6A] uppercase">
                  Act III · Surgical Leadership
                </p>
                <h2 className="mt-3 font-serif text-4xl font-medium leading-tight text-[#F4EFE6] sm:text-5xl">
                  &ldquo;Sight is never routine. Neither is our margin for precision.&rdquo;
                </h2>
                <p className="mt-5 text-sm leading-relaxed text-stone-300 sm:text-base">
                  Led by <strong className="font-semibold text-white">Dr. Elena Vance, MD, FACS</strong>,
                  fellowship-trained refractive and anterior segment microsurgeon. Every patient
                  meets directly with their operating surgeon from initial diagnostics through
                  post-operative recovery.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-stone-300">
                    <ShieldCheck size={14} className="text-[#D4AF6A]" />
                    Board-Certified Ophthalmology
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-stone-300">
                    <Calendar size={14} className="text-[#D4AF6A]" />
                    Zero-Wait Private Scheduling
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 lg:col-span-6">
                {OUTCOMES.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"
                  >
                    <div
                      className="outcome-counter font-serif text-4xl font-semibold text-[#D4AF6A] tabular-nums sm:text-5xl"
                      data-target={stat.value}
                      data-decimals={stat.decimals}
                      data-suffix={stat.suffix}
                    >
                      0{stat.suffix}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-stone-400">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ACT IV: HIGH-CONVERSION CALL & QUOTE FUNNEL */}
        <section
          id="clinic-consult"
          className="relative border-t border-white/10 bg-gradient-to-b from-[#090b10]/95 to-[#050608] px-4 py-24 sm:px-8 lg:px-12 lg:py-28"
        >
          <div className="mx-auto max-w-4xl">
            <div className="text-center">
              <p className="font-heading text-xs tracking-[0.26em] text-[#D4AF6A] uppercase">
                Act IV · Private Concierge Conversion
              </p>
              <h2 className="mt-3 font-serif text-4xl font-medium text-[#F4EFE6] sm:text-5xl">
                Begin Your Visual Clarity Journey
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-stone-400">
                Book a confidential 15-minute call with our surgical coordinator or request a
                personalized procedure quote within 24 hours.
              </p>
            </div>

            <div className="mt-10 rounded-3xl border border-[#D4AF6A]/25 bg-[#0B0D12]/90 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.7)] backdrop-blur-xl sm:p-10">
              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-black/50 p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setInquiryMode('call');
                    setSubmitted(false);
                  }}
                  className={`rounded-xl py-2.5 text-xs font-semibold tracking-wide transition-all sm:text-sm ${
                    inquiryMode === 'call'
                      ? 'bg-[#D4AF6A] text-[#050608] shadow-md'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  Book a Private Call
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInquiryMode('quote');
                    setSubmitted(false);
                  }}
                  className={`rounded-xl py-2.5 text-xs font-semibold tracking-wide transition-all sm:text-sm ${
                    inquiryMode === 'quote'
                      ? 'bg-[#D4AF6A] text-[#050608] shadow-md'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  Request Tailored Quote
                </button>
              </div>

              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="py-10 text-center"
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#6ED3C8]/40 bg-[#6ED3C8]/10 text-[#6ED3C8]">
                    <CheckCircle2 size={28} />
                  </div>
                  <h3 className="mt-5 font-serif text-3xl text-[#F4EFE6]">
                    {inquiryMode === 'call'
                      ? 'Private Call Priority Confirmed'
                      : 'Tailored Quote Request Received'}
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm text-stone-300">
                    Thank you, <span className="text-white">{formState.name}</span>. Your{' '}
                    <span className="text-[#D4AF6A]">{selectedProcedure}</span> request (
                    {consultFormat}) is staged in this interactive conversion funnel demo.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setFormState({ name: '', contact: '', notes: '' });
                    }}
                    className="mt-7 rounded-full border border-white/20 px-5 py-2 text-xs font-medium text-stone-300 transition-colors hover:border-[#D4AF6A] hover:text-white"
                  >
                    Test Another Submission
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleFormSubmit} className="mt-7 space-y-6">
                  {/* Procedure Selector */}
                  <div>
                    <label className="block font-heading text-[11px] tracking-[0.2em] text-stone-400 uppercase">
                      Procedure of Interest
                    </label>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {PROCEDURES.map((proc) => (
                        <button
                          key={proc.id}
                          type="button"
                          onClick={() => setSelectedProcedure(proc.title)}
                          className={`rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                            selectedProcedure === proc.title
                              ? 'border-[#D4AF6A] bg-[#D4AF6A]/15 text-[#E5C98B]'
                              : 'border-white/10 bg-white/[0.03] text-stone-300 hover:border-white/25'
                          }`}
                        >
                          {proc.title}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Format Selector */}
                  <div>
                    <label className="block font-heading text-[11px] tracking-[0.2em] text-stone-400 uppercase">
                      Preferred Format
                    </label>
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                      {['Private In-Clinic Assessment', 'Confidential Video Consultation'].map(
                        (format) => (
                          <button
                            key={format}
                            type="button"
                            onClick={() => setConsultFormat(format)}
                            className={`rounded-xl border px-4 py-2.5 text-left text-xs font-medium transition-all ${
                              consultFormat === format
                                ? 'border-[#D4AF6A] bg-[#D4AF6A]/10 text-[#F4EFE6]'
                                : 'border-white/10 bg-white/[0.02] text-stone-400 hover:border-white/25'
                            }`}
                          >
                            {format}
                          </button>
                        ),
                      )}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="clinic-name"
                        className="block font-heading text-[11px] tracking-[0.18em] text-stone-400 uppercase"
                      >
                        Full Name *
                      </label>
                      <input
                        id="clinic-name"
                        type="text"
                        required
                        value={formState.name}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, name: e.target.value }))
                        }
                        placeholder="e.g. Dr. Marcus Tan"
                        className="mt-2 w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-stone-500 outline-none transition-colors focus:border-[#D4AF6A]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="clinic-contact"
                        className="block font-heading text-[11px] tracking-[0.18em] text-stone-400 uppercase"
                      >
                        Phone or Private Email *
                      </label>
                      <input
                        id="clinic-contact"
                        type="text"
                        required
                        value={formState.contact}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, contact: e.target.value }))
                        }
                        placeholder="+65 9123 4567 or email"
                        className="mt-2 w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-stone-500 outline-none transition-colors focus:border-[#D4AF6A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="clinic-notes"
                      className="block font-heading text-[11px] tracking-[0.18em] text-stone-400 uppercase"
                    >
                      Optional Prescription / Timeline Notes
                    </label>
                    <input
                      id="clinic-notes"
                      type="text"
                      value={formState.notes}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, notes: e.target.value }))
                      }
                      placeholder="Current eyewear prescription or preferred consultation window..."
                      className="mt-2 w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder-stone-500 outline-none transition-colors focus:border-[#D4AF6A]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF6A] py-4 text-sm font-semibold text-[#050608] shadow-[0_0_32px_rgba(212,175,106,0.28)] transition-all hover:bg-[#E5C98B]"
                  >
                    <span>
                      {inquiryMode === 'call'
                        ? 'Confirm Private Consultation Call'
                        : 'Send Tailored Quote Request'}
                    </span>
                    <ArrowUpRight size={16} />
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/10 bg-[#050608] px-4 py-10 text-xs text-stone-400 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
            <p>
              <span className="font-serif text-sm text-[#F4EFE6]">AURELIA EYE INSTITUTE</span>{' '}
              — Bespoke Cinematic Landing Page Demo crafted by{' '}
              <button
                type="button"
                onClick={onBack}
                className="font-medium text-[#D4AF6A] underline underline-offset-4 hover:text-[#E5C98B]"
              >
                Taky Gad
              </button>
            </p>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-1.5 text-stone-300 transition-colors hover:border-[#D4AF6A] hover:text-white"
            >
              <ArrowLeft size={13} />
              <span>Return to Main Portfolio</span>
            </button>
          </div>
        </footer>
      </main>

      {/* Discreet Floating Live Engineering Telemetry Pill (For Prospective Clients) */}
      <div className="fixed right-4 bottom-4 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSpecDrawerOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[#D4AF6A]/40 bg-[#0B0D12]/90 px-4 py-2 text-xs font-medium text-[#E5C98B] shadow-2xl backdrop-blur-xl transition-all hover:border-[#D4AF6A] hover:bg-[#141720]"
        >
          <SlidersHorizontal size={13} />
          <span className="hidden sm:inline">Architecture & Live Telemetry</span>
          <span className="sm:hidden">Tech Spec</span>
          <span className="rounded bg-[#D4AF6A]/20 px-1.5 py-0.5 text-[10px] tabular-nums">
            {hudStats.progress}%
          </span>
        </button>
      </div>

      {/* Technical Breakdown Slide-Over Modal */}
      <AnimatePresence>
        {specDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSpecDrawerOpen(false)}
            className="fixed inset-0 z-[70] flex justify-end bg-black/70 backdrop-blur-sm"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto border-l border-white/10 bg-[#0A0C10] p-6 text-stone-200 shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <p className="font-heading text-[10px] tracking-[0.22em] text-[#D4AF6A] uppercase">
                      Built by Taky Gad
                    </p>
                    <h3 className="font-serif text-2xl text-white">
                      Cinematic Stack Breakdown
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSpecDrawerOpen(false)}
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
                    aria-label="Close technical drawer"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Live telemetry */}
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <span className="text-[10px] tracking-wider text-stone-400 uppercase">
                      Scroll Scrub Progress
                    </span>
                    <p className="mt-1 font-heading text-lg font-semibold text-[#D4AF6A] tabular-nums">
                      {hudStats.progress}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <span className="text-[10px] tracking-wider text-stone-400 uppercase">
                      Lenis Inertia Velocity
                    </span>
                    <p className="mt-1 font-heading text-lg font-semibold text-[#6ED3C8] tabular-nums">
                      {hudStats.velocity}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs">
                  <div className="flex items-center gap-2 font-heading text-stone-200">
                    <Cpu size={14} className="text-[#D4AF6A]" />
                    <span>Active Graphics Pipeline</span>
                  </div>
                  <p className="mt-1 text-stone-400">{rendererMode}</p>
                </div>

                <div className="mt-6 space-y-4 text-xs leading-relaxed text-stone-300">
                  <div className="flex items-start gap-3">
                    <Layers size={15} className="mt-0.5 shrink-0 text-[#D4AF6A]" />
                    <div>
                      <strong className="text-white">
                        Ready for Your Client&apos;s MP4 / WebM Clips:
                      </strong>{' '}
                      The same GSAP <code>ScrollTrigger</code> scrub value driving the
                      WebGL &amp; optical canvas binds 1:1 to compressed HTML5{' '}
                      <code>&lt;video&gt;</code> frames or high-res WebP sequences with
                      mobile fallbacks.
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Sparkles size={15} className="mt-0.5 shrink-0 text-[#D4AF6A]" />
                    <div>
                      <strong className="text-white">
                        Lenis + GSAP Ticker Sync:
                      </strong>{' '}
                      Sub-pixel inertia scrolling synchronized directly to{' '}
                      <code>ScrollTrigger.update</code> and <code>gsap.ticker</code> for
                      zero jitter across Chrome, Safari, and mobile browsers.
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#D4AF6A]" />
                    <div>
                      <strong className="text-white">
                        Responsive &amp; Accessible Performance:
                      </strong>{' '}
                      <code>gsap.matchMedia()</code> automatically switches from desktop
                      pinned theater to clean mobile vertical flow, plus DPR capping and{' '}
                      <code>prefers-reduced-motion</code> respect.
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setSpecDrawerOpen(false);
                    onBack();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF6A] py-3 text-xs font-semibold text-[#050608] transition-colors hover:bg-[#E5C98B]"
                >
                  <ArrowLeft size={14} />
                  <span>Back to Taky Gad&apos;s Portfolio</span>
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
