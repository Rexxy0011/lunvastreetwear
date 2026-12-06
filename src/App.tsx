import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RUNWAY_LOOKS } from './data/looks';
import type {
  AudienceFilter,
  CartItem,
  CategoryFilter,
  GarmentPiece,
  RunwayLook,
} from './types/runway';
import { TopNav } from './components/TopNav';
import { RunwayStage } from './components/RunwayStage';
import { RunwayControls } from './components/RunwayControls';
import { LookDrawer } from './components/LookDrawer';
import { LookbookGrid } from './components/LookbookGrid';
import { CartDrawer } from './components/CartDrawer';

export default function App() {
  const [activeView, setActiveView] = useState<'runway' | 'lookbook'>('runway');
  const [audience, setAudience] = useState<AudienceFilter>('EVERYONE');
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);

  const [showHotspots, setShowHotspots] = useState(true);
  // Auto-Runway ON by default; pauses cleanly when hovering the hero or opening a drawer
  const [autoPlay, setAutoPlay] = useState(true);
  const [heroHovered, setHeroHovered] = useState(false);

  const [lookDrawerOpen, setLookDrawerOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [highlightedPieceId, setHighlightedPieceId] = useState<string | null>(null);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Preload all runway images once on mount for zero-flicker glide transitions
  useEffect(() => {
    for (const look of RUNWAY_LOOKS) {
      const hero = new Image();
      hero.src = look.heroImage;
      const walk = new Image();
      walk.src = look.walkImage;
    }
  }, []);

  const filteredLooks = useMemo(() => {
    return RUNWAY_LOOKS.filter((look) => {
      const matchesAudience = audience === 'EVERYONE' || look.audience === audience;
      const matchesCategory = category === 'ALL' || look.categories.includes(category);
      return matchesAudience && matchesCategory;
    });
  }, [audience, category]);

  // Keep activeIndex valid whenever filters change
  useEffect(() => {
    setActiveIndex(0);
    setHighlightedPieceId(null);
  }, [audience, category]);

  const activeLook = filteredLooks[activeIndex] ?? filteredLooks[0] ?? null;

  const showToastMessage = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout((window as unknown as { __lunvaToast?: number }).__lunvaToast);
    (window as unknown as { __lunvaToast?: number }).__lunvaToast = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  }, []);

  const handleNext = useCallback(() => {
    if (filteredLooks.length <= 1) return;
    setDirection(1);
    setHighlightedPieceId(null);
    setActiveIndex((prev) => (prev + 1) % filteredLooks.length);
  }, [filteredLooks.length]);

  const handlePrev = useCallback(() => {
    if (filteredLooks.length <= 1) return;
    setDirection(-1);
    setHighlightedPieceId(null);
    setActiveIndex((prev) => (prev - 1 + filteredLooks.length) % filteredLooks.length);
  }, [filteredLooks.length]);

  const handleSelectIndex = useCallback(
    (targetIdx: number) => {
      if (targetIdx === activeIndex || filteredLooks.length <= 1) return;
      const forwardSteps = (targetIdx - activeIndex + filteredLooks.length) % filteredLooks.length;
      setDirection(forwardSteps <= filteredLooks.length / 2 ? 1 : -1);
      setHighlightedPieceId(null);
      setActiveIndex(targetIdx);
    },
    [activeIndex, filteredLooks.length]
  );

  const isAutoPaused = heroHovered || lookDrawerOpen || cartOpen || Boolean(highlightedPieceId);
  const isRunwayAdvancing =
    autoPlay && activeView === 'runway' && !isAutoPaused && filteredLooks.length > 1;

  // Fallback timer only for looks without live video; video looks advance cleanly on video `onEnded`!
  useEffect(() => {
    if (!isRunwayAdvancing || activeLook?.heroVideo) return;
    const id = window.setInterval(() => {
      handleNext();
    }, 5200);
    return () => window.clearInterval(id);
  }, [isRunwayAdvancing, activeLook, handleNext]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLookDrawerOpen(false);
        setCartOpen(false);
        return;
      }
      if (activeView !== 'runway') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === ' ' && !lookDrawerOpen && !cartOpen) {
        e.preventDefault();
        setAutoPlay((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, handleNext, handlePrev, lookDrawerOpen, cartOpen]);

  const addPieceToCart = useCallback(
    (look: RunwayLook, piece: GarmentPiece, size?: string) => {
      const chosenSize = size ?? piece.sizes[Math.min(1, piece.sizes.length - 1)] ?? 'OS';
      setCartItems((prev) => {
        const existing = prev.find(
          (item) => item.piece.id === piece.id && item.size === chosenSize
        );
        if (existing) {
          return prev.map((item) =>
            item.piece.id === piece.id && item.size === chosenSize
              ? { ...item, quantity: item.quantity + 1 }
              : item
          );
        }
        return [
          ...prev,
          {
            lookId: look.id,
            lookNumber: look.number,
            lookTitle: look.title,
            piece,
            size: chosenSize,
            quantity: 1,
          },
        ];
      });
      showToastMessage(`Added ${piece.name} (${chosenSize})`);
    },
    [showToastMessage]
  );

  const addWholeLookToCart = useCallback(
    (look: RunwayLook, selectedSizes: Record<string, string>) => {
      setCartItems((prev) => {
        const next = [...prev];
        for (const piece of look.pieces) {
          const chosenSize =
            selectedSizes[piece.id] ?? piece.sizes[Math.min(1, piece.sizes.length - 1)] ?? 'OS';
          const idx = next.findIndex(
            (item) => item.piece.id === piece.id && item.size === chosenSize
          );
          if (idx >= 0) {
            next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
          } else {
            next.push({
              lookId: look.id,
              lookNumber: look.number,
              lookTitle: look.title,
              piece,
              size: chosenSize,
              quantity: 1,
            });
          }
        }
        return next;
      });
      showToastMessage(`Added Look ${look.number} (${look.pieces.length} pieces) to bag`);
    },
    [showToastMessage]
  );

  const handleUpdateQty = useCallback((pieceId: string, size: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.piece.id === pieceId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveCartItem = useCallback((pieceId: string, size: string) => {
    setCartItems((prev) =>
      prev.filter((item) => !(item.piece.id === pieceId && item.size === size))
    );
  }, []);

  const handleJumpToRunway = useCallback((lookId: string) => {
    setAudience('EVERYONE');
    setCategory('ALL');
    const idx = RUNWAY_LOOKS.findIndex((l) => l.id === lookId);
    setActiveIndex(idx >= 0 ? idx : 0);
    setActiveView('runway');
  }, []);

  const handleInspectFromLookbook = useCallback((lookId: string) => {
    setAudience('EVERYONE');
    setCategory('ALL');
    const idx = RUNWAY_LOOKS.findIndex((l) => l.id === lookId);
    setActiveIndex(idx >= 0 ? idx : 0);
    setActiveView('runway');
    setLookDrawerOpen(true);
  }, []);

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#EFECE6] text-[#171513]">
      <TopNav
        activeView={activeView}
        onChangeView={(view) => {
          setActiveView(view);
          if (view === 'lookbook') setLookDrawerOpen(false);
        }}
        showHotspots={showHotspots}
        onToggleHotspots={() => setShowHotspots((prev) => !prev)}
        autoPlay={autoPlay}
        isAutoPaused={isAutoPaused}
        onToggleAutoPlay={() => setAutoPlay((prev) => !prev)}
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 flex flex-col pt-14">
        {activeView === 'runway' ? (
          <>
            <RunwayStage
              looks={filteredLooks}
              activeIndex={activeIndex}
              direction={direction}
              showHotspots={showHotspots}
              drawerOpen={lookDrawerOpen}
              isAutoAdvancing={isRunwayAdvancing}
              highlightedPieceId={highlightedPieceId}
              onHighlightPiece={setHighlightedPieceId}
              onHeroHoverChange={setHeroHovered}
              onHeroVideoEnded={handleNext}
              onSelectIndex={handleSelectIndex}
              onNext={handleNext}
              onPrev={handlePrev}
              onOpenLookDrawer={(pieceId) => {
                if (pieceId) setHighlightedPieceId(pieceId);
                setLookDrawerOpen(true);
              }}
              onQuickAddPiece={(look, piece) => addPieceToCart(look, piece)}
            />

            <RunwayControls
              currentIndex={activeIndex}
              totalCount={filteredLooks.length}
              audience={audience}
              category={category}
              autoPlay={isRunwayAdvancing}
              onChangeAudience={setAudience}
              onChangeCategory={setCategory}
              onPrev={handlePrev}
              onNext={handleNext}
            />
          </>
        ) : (
          <LookbookGrid
            looks={RUNWAY_LOOKS}
            onJumpToRunway={handleJumpToRunway}
            onInspectLook={handleInspectFromLookbook}
          />
        )}
      </main>

      {/* Slide-out "THE LOOK" Garment Breakdown Drawer */}
      <LookDrawer
        look={activeLook}
        open={lookDrawerOpen && activeView === 'runway'}
        highlightedPieceId={highlightedPieceId}
        onHighlightPiece={setHighlightedPieceId}
        onClose={() => setLookDrawerOpen(false)}
        onAddPiece={addPieceToCart}
        onAddWholeLook={addWholeLookToCart}
      />

      {/* Slide-out Shopping Bag Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCartItems([])}
      />

      {/* Minimal Editorial Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-18 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-[#171513] text-[#EFECE6] font-mono-tech text-[10px] tracking-[0.14em] uppercase shadow-[0_12px_32px_rgba(23,21,19,0.24)] pointer-events-none whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
