import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { GarmentPiece, RunwayLook } from '../types/runway';
import { formatPrice, getLookTotal } from '../data/looks';
import { GarmentHotspots } from './GarmentHotspots';

interface RunwayStageProps {
  looks: RunwayLook[];
  activeIndex: number;
  direction: 1 | -1;
  showHotspots: boolean;
  drawerOpen: boolean;
  isAutoAdvancing: boolean;
  highlightedPieceId: string | null;
  onHighlightPiece: (pieceId: string | null) => void;
  onHeroHoverChange: (hovered: boolean) => void;
  onHeroVideoEnded: () => void;
  onSelectIndex: (index: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onOpenLookDrawer: (pieceId?: string) => void;
  onQuickAddPiece: (look: RunwayLook, piece: GarmentPiece) => void;
}

interface PerspectiveSlot {
  leftPercent: number;
  bottomPercent: number;
  scale: number;
  opacity: number;
  blur: number;
  zIndex: number;
}

const QUEUE_SLOTS: PerspectiveSlot[] = [
  { leftPercent: 34, bottomPercent: 3.5, scale: 1.0, opacity: 1.0, blur: 0, zIndex: 26 },
  { leftPercent: 58.0, bottomPercent: 9.2, scale: 0.72, opacity: 0.96, blur: 0, zIndex: 20 },
  { leftPercent: 72.0, bottomPercent: 13.6, scale: 0.55, opacity: 0.85, blur: 0.35, zIndex: 16 },
  { leftPercent: 82.6, bottomPercent: 16.9, scale: 0.43, opacity: 0.68, blur: 0.85, zIndex: 12 },
  { leftPercent: 90.5, bottomPercent: 19.3, scale: 0.34, opacity: 0.48, blur: 1.4, zIndex: 8 },
  { leftPercent: 96.4, bottomPercent: 21.0, scale: 0.27, opacity: 0.28, blur: 2.1, zIndex: 4 },
];

export function RunwayStage({
  looks,
  activeIndex,
  direction,
  showHotspots,
  drawerOpen,
  isAutoAdvancing,
  highlightedPieceId,
  onHighlightPiece,
  onHeroHoverChange,
  onHeroVideoEnded,
  onSelectIndex,
  onNext,
  onPrev,
  onOpenLookDrawer,
  onQuickAddPiece,
}: RunwayStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const wheelLockRef = useRef<number>(0);
  const touchStartXRef = useRef<number | null>(null);
  const isFirstRenderRef = useRef<boolean>(true);

  const activeLook = looks[activeIndex] ?? looks[0];
  const nextLook = looks.length > 1 ? looks[(activeIndex + 1) % looks.length] : null;

  // On initial mount, Look 01 starts planted on the spotlight immediately;
  // on subsequent transitions, the waiting model visibly strides up (~500ms) in 3/4 profile before playing moves!
  const [heroArrivedId, setHeroArrivedId] = useState<string>(activeLook?.id ?? '');
  const [stepPulse, setStepPulse] = useState<number>(0);

  // Subtle camera-style cursor parallax
  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const smoothX = useSpring(rawMouseX, { stiffness: 75, damping: 24, mass: 0.8 });
  const smoothY = useSpring(rawMouseY, { stiffness: 75, damping: 24, mass: 0.8 });

  const heroParallaxX = useTransform(smoothX, [-1, 1], [-11, 11]);
  const heroParallaxY = useTransform(smoothY, [-1, 1], [-4, 4]);
  const queueParallaxX = useTransform(smoothX, [-1, 1], [-6, 6]);
  const queueParallaxY = useTransform(smoothY, [-1, 1], [-2, 2]);
  const farParallaxX = useTransform(smoothX, [-1, 1], [3, -3]);

  // 2-Phase Catwalk Walk-Up -> Spotlight Plant choreography
  useEffect(() => {
    if (!activeLook) return;
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      setHeroArrivedId(activeLook.id);
      return;
    }

    setStepPulse((prev) => prev + 1);
    setHeroArrivedId('');

    // Give the incoming model ~500ms to walk briskly up from Slot 1 to Slot 0 in 3/4 profile
    const timer = window.setTimeout(() => {
      setHeroArrivedId(activeLook.id);
    }, 500);

    return () => window.clearTimeout(timer);
  }, [activeLook]);

  // Start the hero's live runway moves right from t=0 the instant they plant on the spotlight mark!
  useEffect(() => {
    const vid = heroVideoRef.current;
    if (!vid || !activeLook?.heroVideo) return;

    if (heroArrivedId === activeLook.id) {
      try {
        vid.currentTime = 0;
      } catch {
        // Ignore if metadata isn't ready yet
      }
      const playPromise = vid.play();
      if (playPromise) {
        playPromise.catch(() => {
          // Autoplay blocked fallback
        });
      }
    } else {
      vid.pause();
      try {
        vid.currentTime = 0;
      } catch {
        // Ignore
      }
    }
  }, [heroArrivedId, activeLook]);

  // Smooth wheel / trackpad runway scrubbing
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (drawerOpen) return;
      const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dominant) < 18) return;

      e.preventDefault();
      const now = Date.now();
      if (now - wheelLockRef.current < 560) return;
      wheelLockRef.current = now;

      if (dominant > 0) onNext();
      else onPrev();
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [drawerOpen, onNext, onPrev]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    rawMouseX.set(Math.max(-1, Math.min(1, nx)));
    rawMouseY.set(Math.max(-1, Math.min(1, ny)));
  };

  const handleMouseLeaveStage = () => {
    rawMouseX.set(0);
    rawMouseY.set(0);
    onHeroHoverChange(false);
  };

  if (!activeLook) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-[#171513]/50">
        No looks match this filter.
      </div>
    );
  }

  const visibleCount = Math.min(looks.length, QUEUE_SLOTS.length);
  const queueItems = Array.from({ length: visibleCount }, (_, slotIdx) => {
    const lookIdx = (activeIndex + slotIdx) % looks.length;
    return {
      look: looks[lookIdx],
      lookIdx,
      slotIdx,
      slot: QUEUE_SLOTS[slotIdx],
    };
  });

  const totalAmount = getLookTotal(activeLook);

  return (
    <section
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeaveStage}
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartXRef.current === null || drawerOpen) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
        touchStartXRef.current = null;
        if (Math.abs(dx) > 45) {
          if (dx < 0) onNext();
          else onPrev();
        }
      }}
      className="relative flex-1 w-full overflow-hidden runway-studio-bg select-none"
    >
      {/* Silent Next-Look Video Preloader for zero-lag runway handoff */}
      {nextLook?.heroVideo && (
        <video
          key={`preload-${nextLook.heroVideo}`}
          src={nextLook.heroVideo}
          preload="auto"
          muted
          playsInline
          aria-hidden
          className="hidden"
        />
      )}

      {/* Subtle Architectural Catwalk Perspective Floor Deck & Spotlight Mark */}
      <motion.svg
        aria-hidden
        style={{ x: farParallaxX }}
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        {/* Horizon wall-to-floor seam */}
        <line
          x1="0"
          y1="708"
          x2="1440"
          y2="708"
          stroke="#171513"
          strokeOpacity="0.065"
          strokeWidth="1"
        />
        {/* Diagonal catwalk lane edges guiding waiting models toward Slot 0 */}
        <line
          x1="1440"
          y1="708"
          x2="265"
          y2="900"
          stroke="#171513"
          strokeOpacity="0.055"
          strokeWidth="1"
        />
        <line
          x1="1440"
          y1="718"
          x2="720"
          y2="900"
          stroke="#171513"
          strokeOpacity="0.05"
          strokeWidth="1"
        />
        {/* Subtle circular runway head spotlight mark beneath Slot 0 */}
        <ellipse
          cx="490"
          cy="858"
          rx="148"
          ry="20"
          fill="none"
          stroke="#171513"
          strokeOpacity="0.075"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
      </motion.svg>

      {/* Warm Ground Spotlight Pool under Slot 0 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 36% 11% at 34% 94.5%, rgba(23,21,19,0.085) 0%, rgba(23,21,19,0) 72%)',
        }}
      />

      {/* ULTRA-CLEAN MINIMALIST LEFT RAIL */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-30 w-full sm:w-[270px] md:w-[300px] lg:w-[355px] px-5 sm:px-8 pt-7 sm:pt-9 pb-7 flex flex-col justify-between">
        {/* Top-left Couture Editorial Title */}
        <div className="pointer-events-auto max-w-[260px]">
          <div className="flex items-center gap-2">
            <span className="inline-block w-1.5 h-1.5 bg-[#A64B2A]" />
            <span className="font-mono-tech text-[10px] tracking-[0.22em] uppercase text-[#5C6247]">
              DROP 01 // Y2K ARCHIVE
            </span>
          </div>
          <h1 className="mt-3 font-editorial italic font-medium text-[44px] sm:text-[50px] lg:text-[56px] leading-[0.92] tracking-[-0.015em] text-[#171513]">
            After hours
            <br />
            in Lagos
          </h1>
          <p className="mt-3 text-[12px] leading-relaxed text-[#171513]/58 max-w-[225px]">
            Heavyweight Y2K silhouettes &amp; distressed knitwear stamped LUNVA.
          </p>
        </div>

        {/* Bottom-left Active Look Telemetry & CTA */}
        <div
          className="pointer-events-auto"
          onMouseEnter={() => onHeroHoverChange(true)}
          onMouseLeave={() => onHeroHoverChange(false)}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeLook.id}
              initial={{ opacity: 0, y: direction > 0 ? 12 : -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: direction > 0 ? -10 : 10 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-[280px]"
            >
              <div className="flex items-baseline gap-3">
                <span className="font-editorial italic font-medium text-[44px] sm:text-[50px] leading-none tracking-[-0.02em] text-[#171513]">
                  {activeLook.number}
                </span>
                <span className="font-mono-tech text-[9px] tracking-[0.18em] uppercase text-[#5C6247]">
                  {activeLook.dropCode}
                </span>
              </div>

              <h2 className="mt-1.5 font-editorial italic font-medium text-[25px] sm:text-[28px] leading-[1.04] tracking-[-0.01em] text-[#171513]">
                {activeLook.title}
              </h2>

              <p className="mt-1 font-mono-tech text-[11px] text-[#171513]/55 tracking-[0.04em]">
                {activeLook.pieces.length} PCS · {formatPrice(totalAmount)}
              </p>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => onOpenLookDrawer()}
                  className="group inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#171513] text-[#EFECE6] text-[10px] font-mono-tech font-medium tracking-[0.2em] uppercase hover:bg-[#5C6247] active:scale-[0.98] transition-all shadow-[0_8px_22px_rgba(23,21,19,0.18)] cursor-pointer"
                >
                  <span>GET THIS LOOK</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* PERSPECTIVE RUNWAY QUEUE */}
      <div
        className={`relative w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          drawerOpen ? 'md:-translate-x-[5%]' : 'translate-x-0'
        }`}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {queueItems.map(({ look, lookIdx, slotIdx, slot }) => {
            const isHero = slotIdx === 0;
            const hasArrived = isHero && heroArrivedId === look.id;

            const responsiveVisibility =
              slotIdx >= 2
                ? 'hidden md:block'
                : slotIdx === 1
                ? 'hidden sm:block'
                : 'block';

            const layerParallaxX = isHero
              ? heroParallaxX
              : slotIdx <= 2
              ? queueParallaxX
              : farParallaxX;
            const layerParallaxY = isHero ? heroParallaxY : queueParallaxY;

            return (
              <motion.div
                key={look.id}
                initial={{
                  left: direction > 0 ? '103%' : '14%',
                  bottom: direction > 0 ? '22%' : '0%',
                  scale: direction > 0 ? 0.2 : 1.07,
                  opacity: 0,
                  filter: 'blur(3px)',
                }}
                animate={{
                  left: `${slot.leftPercent}%`,
                  bottom: `${slot.bottomPercent}%`,
                  scale: slot.scale,
                  opacity: slot.opacity,
                  filter: `blur(${slot.blur}px)`,
                }}
                exit={{
                  left: direction > 0 ? '12%' : '104%',
                  bottom: direction > 0 ? '-1%' : '22%',
                  scale: direction > 0 ? 1.08 : 0.2,
                  opacity: 0,
                  filter: 'blur(4px)',
                }}
                transition={{
                  type: 'spring',
                  stiffness: 118,
                  damping: 20,
                  mass: 0.98,
                  opacity: { duration: 0.48, ease: 'easeOut' },
                  filter: { duration: 0.48 },
                }}
                style={{
                  zIndex: slot.zIndex,
                  transformOrigin: 'bottom center',
                  x: layerParallaxX,
                  y: layerParallaxY,
                }}
                onMouseEnter={() => {
                  if (isHero) onHeroHoverChange(true);
                }}
                onMouseLeave={() => {
                  if (isHero) onHeroHoverChange(false);
                }}
                onClick={() => {
                  if (isHero) {
                    onOpenLookDrawer();
                  } else {
                    onSelectIndex(lookIdx);
                  }
                }}
                className={`absolute -translate-x-1/2 h-[74vh] sm:h-[78vh] md:h-[82vh] max-h-[820px] flex items-end justify-center ${responsiveVisibility} cursor-pointer group`}
              >
                {/* Grounded Warm Espresso Contact Shadow */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full"
                  style={{
                    width: isHero ? '64%' : '76%',
                    height: isHero ? '22px' : '16px',
                    background:
                      'radial-gradient(ellipse at center, rgba(23,21,19,0.24) 0%, rgba(23,21,19,0.08) 48%, rgba(23,21,19,0) 76%)',
                    filter: 'blur(4px)',
                  }}
                />

                {/* Authentic 2-Step Catwalk Stride Bounce on Walk-Up */}
                <motion.div
                  key={`cadence-${look.id}-${stepPulse}`}
                  initial={
                    stepPulse > 0
                      ? { y: 0, rotate: direction > 0 ? -1.4 : 1.4 }
                      : false
                  }
                  animate={
                    stepPulse > 0
                      ? isHero
                        ? {
                            y: [0, -14, -2, -9, 0],
                            rotate: [direction > 0 ? -1.4 : 1.4, -0.5, 0.25, 0],
                          }
                        : {
                            y: [0, -11, -2, -6, 0],
                            rotate: [0, direction > 0 ? -1.0 : 1.0, 0],
                          }
                      : { y: 0, rotate: 0 }
                  }
                  transition={{
                    duration: isHero ? 0.62 : 0.72,
                    delay: Math.min(slotIdx * 0.055, 0.25),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative h-full inline-flex items-end justify-center"
                >
                  {/* Waiting Queue Subtle Breathing vs. Planted Hero Live Video */}
                  <motion.div
                    animate={
                      isHero
                        ? { y: 0 }
                        : {
                            y: [0, -2.5, 0],
                          }
                    }
                    transition={{
                      duration: 3.4 + slotIdx * 0.4,
                      repeat: isHero ? 0 : Infinity,
                      ease: 'easeInOut',
                    }}
                    style={{ transformOrigin: 'bottom center' }}
                    className="relative h-full inline-flex items-end justify-center"
                  >
                    {isHero ? (
                      <>
                        {/* Phase 1: Model strides into Slot 0 in 3/4 left-facing walk profile */}
                        <img
                          src={look.walkImage}
                          alt=""
                          aria-hidden
                          draggable={false}
                          className={`pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-full w-auto max-w-none object-contain transition-opacity duration-300 ease-out ${
                            hasArrived ? 'opacity-0' : 'opacity-100'
                          }`}
                        />

                        {/* Phase 2: Model plants on spotlight mark & displays live 6s runway moves */}
                        {look.heroVideo ? (
                          <video
                            ref={heroVideoRef}
                            key={look.heroVideo}
                            src={look.heroVideo}
                            poster={look.heroVideoPoster ?? look.heroImage}
                            muted
                            playsInline
                            onEnded={() => {
                              if (isAutoAdvancing) {
                                onHeroVideoEnded();
                              } else {
                                const vid = heroVideoRef.current;
                                if (vid) {
                                  vid.currentTime = 0;
                                  vid.play().catch(() => {});
                                }
                              }
                            }}
                            className={`relative h-full w-auto max-w-none object-contain drop-shadow-[0_14px_26px_rgba(23,21,19,0.08)] transition-opacity duration-300 ease-out ${
                              hasArrived ? 'opacity-100' : 'opacity-0'
                            }`}
                          />
                        ) : (
                          <img
                            src={look.heroImage}
                            alt={look.title}
                            draggable={false}
                            className={`relative h-full w-auto max-w-none object-contain drop-shadow-[0_14px_26px_rgba(23,21,19,0.08)] transition-opacity duration-300 ${
                              hasArrived ? 'opacity-100' : 'opacity-0'
                            }`}
                          />
                        )}
                      </>
                    ) : (
                      /* Waiting in 3/4 runway profile facing the spotlight! */
                      <img
                        src={look.walkImage}
                        alt={`${look.title} waiting on runway`}
                        draggable={false}
                        className="h-full w-auto max-w-none object-contain transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      />
                    )}

                    {/* Queue Hover Pill (shows NEXT UP on Slot 1!) */}
                    {!isHero && slotIdx <= 3 && (
                      <div className="pointer-events-none absolute top-[6%] left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 px-2.5 py-1 rounded-full bg-[#171513]/90 text-[#EFECE6] font-mono-tech text-[9px] tracking-[0.16em] uppercase whitespace-nowrap shadow-md">
                        {slotIdx === 1 ? `UP NEXT · ${look.number}` : `LOOK ${look.number}`}
                      </div>
                    )}

                    {/* Interactive On-Model Garment Hotspots (fade in once model plants on mark) */}
                    <AnimatePresence>
                      {isHero && showHotspots && hasArrived && (
                        <GarmentHotspots
                          pieces={look.pieces}
                          activePieceId={highlightedPieceId}
                          onHoverPiece={onHighlightPiece}
                          onInspectPiece={(piece) => onOpenLookDrawer(piece.id)}
                          onQuickAddPiece={(piece) => onQuickAddPiece(look, piece)}
                        />
                      )}
                    </AnimatePresence>
                  </motion.div>
                </motion.div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}
