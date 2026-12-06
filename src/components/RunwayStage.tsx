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
  highlightedPieceId: string | null;
  onHighlightPiece: (pieceId: string | null) => void;
  onHeroHoverChange: (hovered: boolean) => void;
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
  { leftPercent: 58.5, bottomPercent: 9.0, scale: 0.72, opacity: 0.96, blur: 0, zIndex: 20 },
  { leftPercent: 72.5, bottomPercent: 13.5, scale: 0.55, opacity: 0.85, blur: 0.35, zIndex: 16 },
  { leftPercent: 83.0, bottomPercent: 16.8, scale: 0.43, opacity: 0.68, blur: 0.9, zIndex: 12 },
  { leftPercent: 90.8, bottomPercent: 19.2, scale: 0.34, opacity: 0.48, blur: 1.5, zIndex: 8 },
  { leftPercent: 96.5, bottomPercent: 21.0, scale: 0.27, opacity: 0.28, blur: 2.2, zIndex: 4 },
];

export function RunwayStage({
  looks,
  activeIndex,
  direction,
  showHotspots,
  drawerOpen,
  highlightedPieceId,
  onHighlightPiece,
  onHeroHoverChange,
  onSelectIndex,
  onNext,
  onPrev,
  onOpenLookDrawer,
  onQuickAddPiece,
}: RunwayStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const wheelLockRef = useRef<number>(0);
  const touchStartXRef = useRef<number | null>(null);
  const [heroSettledId, setHeroSettledId] = useState<string>(looks[activeIndex]?.id ?? '');
  const [stepPulse, setStepPulse] = useState<number>(0);

  // Subtle camera-style cursor parallax
  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const smoothX = useSpring(rawMouseX, { stiffness: 75, damping: 24, mass: 0.8 });
  const smoothY = useSpring(rawMouseY, { stiffness: 75, damping: 24, mass: 0.8 });

  const heroParallaxX = useTransform(smoothX, [-1, 1], [-12, 12]);
  const heroParallaxY = useTransform(smoothY, [-1, 1], [-4, 4]);
  const queueParallaxX = useTransform(smoothX, [-1, 1], [-6, 6]);
  const queueParallaxY = useTransform(smoothY, [-1, 1], [-2, 2]);
  const farParallaxX = useTransform(smoothX, [-1, 1], [3, -3]);

  const activeLook = looks[activeIndex] ?? looks[0];
  const nextLook = looks.length > 1 ? looks[(activeIndex + 1) % looks.length] : null;

  useEffect(() => {
    if (!activeLook) return;
    setStepPulse((prev) => prev + 1);
    const timer = window.setTimeout(() => {
      setHeroSettledId(activeLook.id);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [activeLook]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (drawerOpen) return;
      const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dominant) < 18) return;

      e.preventDefault();
      const now = Date.now();
      if (now - wheelLockRef.current < 480) return;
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

      {/* Subtle Plaster Architectural Floor Horizon */}
      <motion.div
        aria-hidden
        style={{ x: farParallaxX }}
        className="pointer-events-none absolute inset-x-[-2%] bottom-[21%] h-px bg-gradient-to-r from-transparent via-[#171513]/[0.08] to-transparent"
      />
      {/* Warm Ground Spotlight Pool */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 38% 12% at 34% 94%, rgba(23,21,19,0.08) 0%, rgba(23,21,19,0) 72%)',
        }}
      />

      {/* ULTRA-CLEAN MINIMALIST LEFT RAIL */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-30 w-full sm:w-[270px] md:w-[300px] lg:w-[355px] px-5 sm:px-8 pt-7 sm:pt-9 pb-7 flex flex-col justify-between">
        {/* Top-left Industrial Archive Title */}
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
            const showHeroPose = isHero && heroSettledId === look.id;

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
                  left: direction > 0 ? '103%' : '18%',
                  bottom: direction > 0 ? '22%' : '1%',
                  scale: direction > 0 ? 0.2 : 1.08,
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
                  left: direction > 0 ? '16%' : '104%',
                  bottom: direction > 0 ? '0%' : '22%',
                  scale: direction > 0 ? 1.06 : 0.2,
                  opacity: 0,
                  filter: 'blur(4px)',
                }}
                transition={{
                  type: 'spring',
                  stiffness: 138,
                  damping: 22,
                  mass: 0.96,
                  opacity: { duration: 0.44, ease: 'easeOut' },
                  filter: { duration: 0.46 },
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
                <motion.div
                  aria-hidden
                  animate={
                    isHero
                      ? { scaleX: [1, 0.97, 1], opacity: [1, 0.86, 1] }
                      : { scaleX: 1, opacity: 1 }
                  }
                  transition={
                    isHero
                      ? { duration: 5.2, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 0.3 }
                  }
                  className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full"
                  style={{
                    width: isHero ? '62%' : '76%',
                    height: isHero ? '22px' : '18px',
                    background:
                      'radial-gradient(ellipse at center, rgba(23,21,19,0.24) 0%, rgba(23,21,19,0.08) 48%, rgba(23,21,19,0) 76%)',
                    filter: 'blur(4px)',
                  }}
                />

                {/* Living Stride Bounce + Editorial Breathing Wrapper */}
                <motion.div
                  key={`cadence-${look.id}-${stepPulse}`}
                  initial={
                    stepPulse > 0
                      ? { y: 0, rotate: isHero ? 0 : direction > 0 ? -0.6 : 0.6 }
                      : false
                  }
                  animate={
                    isHero
                      ? {
                          y: [0, -8, -1, -3, 0],
                          rotate: [direction > 0 ? -0.5 : 0.5, 0.25, 0],
                        }
                      : {
                          y: [0, -10, -2, -6, 0],
                          rotate: [0, direction > 0 ? -0.7 : 0.7, 0],
                        }
                  }
                  transition={{
                    duration: isHero ? 0.72 : 0.82,
                    delay: Math.min(slotIdx * 0.045, 0.22),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative h-full inline-flex items-end justify-center"
                >
                  <motion.div
                    animate={
                      isHero
                        ? look.heroVideo
                          ? { scale: 1, y: 0 }
                          : {
                              scale: [1, 1.009, 1],
                              y: [0, -3.5, 0],
                            }
                        : {
                            y: [0, -2.5, 0],
                          }
                    }
                    transition={{
                      duration: isHero ? 5.2 : 3.8 + slotIdx * 0.45,
                      repeat: isHero && look.heroVideo ? 0 : Infinity,
                      ease: 'easeInOut',
                    }}
                    style={{ transformOrigin: 'bottom center' }}
                    className="relative h-full inline-flex items-end justify-center"
                  >
                    {isHero ? (
                      look.heroVideo ? (
                        <video
                          key={look.heroVideo}
                          src={look.heroVideo}
                          poster={look.heroVideoPoster ?? look.heroImage}
                          autoPlay
                          muted
                          playsInline
                          loop
                          className="relative h-full w-auto max-w-none object-contain drop-shadow-[0_14px_26px_rgba(23,21,19,0.08)]"
                        />
                      ) : (
                        <>
                          <img
                            src={look.walkImage}
                            alt=""
                            aria-hidden
                            draggable={false}
                            className={`pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 h-full w-auto max-w-none object-contain transition-opacity duration-400 ${
                              showHeroPose ? 'opacity-0' : 'opacity-100'
                            }`}
                          />

                          <motion.img
                            src={look.heroImage}
                            alt={look.title}
                            draggable={false}
                            initial={{ opacity: 0, scale: 0.985 }}
                            animate={{
                              opacity: showHeroPose ? 1 : 0,
                              scale: showHeroPose ? 1 : 0.985,
                            }}
                            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                            className="relative h-full w-auto max-w-none object-contain drop-shadow-[0_14px_26px_rgba(23,21,19,0.08)]"
                          />
                        </>
                      )
                    ) : (
                      <img
                        src={look.walkImage}
                        alt={`${look.title} runway walk`}
                        draggable={false}
                        className="h-full w-auto max-w-none object-contain transition-transform duration-300 ease-out group-hover:scale-[1.025]"
                      />
                    )}

                    {/* Queue Hover Tag */}
                    {!isHero && slotIdx <= 3 && (
                      <div className="pointer-events-none absolute top-[6%] left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 px-2.5 py-1 rounded-full bg-[#171513]/90 text-[#EFECE6] font-mono-tech text-[10px] tracking-[0.14em] whitespace-nowrap shadow-md">
                        LOOK {look.number}
                      </div>
                    )}

                    {/* Interactive On-Model Garment Hotspots */}
                    <AnimatePresence>
                      {isHero && showHotspots && showHeroPose && (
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
