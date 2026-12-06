import { ArrowLeft, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import type { AudienceFilter, CategoryFilter } from '../types/runway';
import { AUDIENCE_FILTERS, CATEGORY_FILTERS } from '../data/looks';

interface RunwayControlsProps {
  currentIndex: number;
  totalCount: number;
  audience: AudienceFilter;
  category: CategoryFilter;
  autoPlay: boolean;
  onChangeAudience: (audience: AudienceFilter) => void;
  onChangeCategory: (category: CategoryFilter) => void;
  onPrev: () => void;
  onNext: () => void;
}

export function RunwayControls({
  currentIndex,
  totalCount,
  audience,
  category,
  autoPlay,
  onChangeAudience,
  onChangeCategory,
  onPrev,
  onNext,
}: RunwayControlsProps) {
  const formattedCurrent = String(totalCount > 0 ? currentIndex + 1 : 0).padStart(2, '0');
  const formattedTotal = String(totalCount).padStart(2, '0');

  return (
    <footer className="relative z-40 h-14 px-5 sm:px-8 flex items-center justify-between gap-4 bg-[#EFECE6]/92 backdrop-blur-md border-t border-[#171513]/[0.08]">
      {/* Auto-runway burnt-rust progress bar */}
      {autoPlay && totalCount > 1 && (
        <motion.div
          key={`progress-${currentIndex}`}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 6.5, ease: 'linear' }}
          style={{ transformOrigin: 'left center' }}
          className="absolute top-0 left-0 right-0 h-[1.5px] bg-[#A64B2A]"
        />
      )}

      {/* Bottom-left Index Counter */}
      <div className="shrink-0 flex items-center gap-3">
        <span className="font-mono-tech text-[11px] tracking-[0.16em] text-[#171513]/85">
          {formattedCurrent} <span className="text-[#171513]/30">/</span> {formattedTotal}
        </span>
      </div>

      {/* Bottom-center Minimalist Filter Rail */}
      <div className="flex-1 min-w-0 flex items-center justify-center overflow-x-auto no-scrollbar">
        <div className="inline-flex items-center gap-1.5 sm:gap-2 px-1">
          <div className="inline-flex items-center gap-1">
            {AUDIENCE_FILTERS.map((item) => {
              const active = audience === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onChangeAudience(item)}
                  className={`relative px-3 py-1 rounded-full text-[10px] font-mono-tech tracking-[0.15em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'text-[#EFECE6]' : 'text-[#171513]/50 hover:text-[#171513]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="audiencePill"
                      className="absolute inset-0 rounded-full bg-[#171513]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{item}</span>
                </button>
              );
            })}
          </div>

          <span className="mx-1.5 h-3 w-px bg-[#171513]/15 shrink-0" />

          <div className="inline-flex items-center gap-1">
            {CATEGORY_FILTERS.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChangeCategory(cat)}
                  className={`relative px-3 py-1 rounded-full text-[10px] font-mono-tech tracking-[0.15em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'text-[#EFECE6]' : 'text-[#171513]/50 hover:text-[#171513]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="categoryPill"
                      className="absolute inset-0 rounded-full bg-[#171513]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom-right Circular Prev / Next Controls */}
      <div className="shrink-0 flex items-center gap-2">
        <button
          type="button"
          onClick={onPrev}
          disabled={totalCount <= 1}
          aria-label="Previous look"
          className="w-8 h-8 rounded-full border border-[#171513]/18 flex items-center justify-center text-[#171513] hover:border-[#171513] hover:bg-[#171513] hover:text-[#EFECE6] disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={totalCount <= 1}
          aria-label="Next look"
          className="w-8 h-8 rounded-full border border-[#171513]/18 flex items-center justify-center text-[#171513] hover:border-[#171513] hover:bg-[#171513] hover:text-[#EFECE6] disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </footer>
  );
}
