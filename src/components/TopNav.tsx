import { motion } from 'framer-motion';
import { Crosshair, Pause, Play, ShoppingBag } from 'lucide-react';

interface TopNavProps {
  activeView: 'runway' | 'lookbook';
  onChangeView: (view: 'runway' | 'lookbook') => void;
  showHotspots: boolean;
  onToggleHotspots: () => void;
  autoPlay: boolean;
  isAutoPaused: boolean;
  onToggleAutoPlay: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function TopNav({
  activeView,
  onChangeView,
  showHotspots,
  onToggleHotspots,
  autoPlay,
  isAutoPaused,
  onToggleAutoPlay,
  cartCount,
  onOpenCart,
}: TopNavProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-14 px-5 sm:px-8 flex items-center justify-between bg-[#EFECE6]/85 backdrop-blur-md border-b border-[#171513]/[0.08]">
      {/* Left View Switcher */}
      <nav className="flex items-center gap-6">
        {(['runway', 'lookbook'] as const).map((view) => {
          const isActive = activeView === view;
          return (
            <button
              key={view}
              type="button"
              onClick={() => onChangeView(view)}
              className={`relative py-1 font-mono-tech text-[10px] tracking-[0.2em] uppercase transition-colors cursor-pointer ${
                isActive ? 'text-[#171513]' : 'text-[#171513]/45 hover:text-[#171513]/80'
              }`}
            >
              {view}
              {isActive && (
                <motion.span
                  layoutId="activeNavUnderline"
                  className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#171513]"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Center Industrial Wordmark */}
      <button
        type="button"
        onClick={() => onChangeView('runway')}
        className="flex items-baseline gap-2.5 cursor-pointer"
        aria-label="LUNVA Home"
      >
        <span className="font-brand text-[19px] sm:text-[22px] tracking-[0.24em] text-[#171513] uppercase">
          LUNVA
        </span>
        <span className="hidden sm:inline-block font-mono-tech text-[9px] tracking-[0.2em] text-[#5C6247] uppercase">
          ARCHIVE
        </span>
      </button>

      {/* Right Minimal Utility Rail + Cart */}
      <div className="flex items-center gap-3 sm:gap-5">
        {activeView === 'runway' && (
          <>
            <button
              type="button"
              onClick={onToggleHotspots}
              title={showHotspots ? 'Hide garment pins' : 'Show garment pins'}
              className={`hidden md:inline-flex items-center gap-1.5 text-[10px] font-mono-tech tracking-[0.16em] uppercase transition-colors cursor-pointer ${
                showHotspots
                  ? 'text-[#171513]'
                  : 'text-[#171513]/40 hover:text-[#171513]/80'
              }`}
            >
              <Crosshair className="w-3 h-3" />
              <span>PINS</span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoPlay}
              title={autoPlay ? 'Pause auto-runway' : 'Start auto-runway'}
              className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono-tech tracking-[0.16em] uppercase text-[#171513]/80 hover:text-[#171513] transition-colors cursor-pointer"
            >
              {autoPlay ? (
                <>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isAutoPaused ? 'bg-[#5C6247]' : 'bg-[#A64B2A] animate-pulse'
                    }`}
                  />
                  <span>{isAutoPaused ? 'HOLD' : 'LIVE'}</span>
                  <Pause className="w-2.5 h-2.5 opacity-55" />
                </>
              ) : (
                <>
                  <Play className="w-2.5 h-2.5" />
                  <span>AUTO</span>
                </>
              )}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onOpenCart}
          className="inline-flex items-center gap-2 font-mono-tech text-[10px] tracking-[0.18em] uppercase text-[#171513] hover:opacity-70 transition-opacity cursor-pointer"
        >
          <span className="hidden sm:inline">BAG</span>
          <ShoppingBag className="w-3.5 h-3.5 sm:hidden" />
          <motion.span
            key={cartCount}
            initial={{ scale: 0.78 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 24 }}
            className="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#171513] text-[#EFECE6] font-mono-tech text-[10px]"
          >
            {cartCount}
          </motion.span>
        </button>
      </div>
    </header>
  );
}
