import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import type { GarmentPiece, RunwayLook } from '../types/runway';
import { formatPrice, getLookTotal } from '../data/looks';

interface LookDrawerProps {
  look: RunwayLook | null;
  open: boolean;
  highlightedPieceId: string | null;
  onHighlightPiece: (pieceId: string | null) => void;
  onClose: () => void;
  onAddPiece: (look: RunwayLook, piece: GarmentPiece, size: string) => void;
  onAddWholeLook: (look: RunwayLook, selectedSizes: Record<string, string>) => void;
}

export function LookDrawer({
  look,
  open,
  highlightedPieceId,
  onHighlightPiece,
  onClose,
  onAddPiece,
  onAddWholeLook,
}: LookDrawerProps) {
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [recentlyAdded, setRecentlyAdded] = useState<Record<string, boolean>>({});
  const [wholeLookAdded, setWholeLookAdded] = useState(false);

  useEffect(() => {
    if (!look) return;
    const defaults: Record<string, string> = {};
    for (const piece of look.pieces) {
      defaults[piece.id] = piece.sizes[Math.min(1, piece.sizes.length - 1)] ?? 'OS';
    }
    setSelectedSizes(defaults);
    setWholeLookAdded(false);
  }, [look]);

  const handleAddSingle = (piece: GarmentPiece) => {
    if (!look) return;
    const size = selectedSizes[piece.id] ?? piece.sizes[0] ?? 'OS';
    onAddPiece(look, piece, size);
    setRecentlyAdded((prev) => ({ ...prev, [piece.id]: true }));
    window.setTimeout(() => {
      setRecentlyAdded((prev) => ({ ...prev, [piece.id]: false }));
    }, 1100);
  };

  const handleAddWhole = () => {
    if (!look) return;
    onAddWholeLook(look, selectedSizes);
    setWholeLookAdded(true);
    window.setTimeout(() => setWholeLookAdded(false), 1400);
  };

  return (
    <AnimatePresence>
      {open && look && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-[#171513]/25 backdrop-blur-[2px] md:hidden"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="fixed top-14 bottom-0 md:bottom-14 right-0 z-50 w-full sm:w-[410px] bg-[#F7F5F0] border-l border-[#171513]/[0.1] shadow-[-20px_0_50px_rgba(23,21,19,0.09)] flex flex-col"
          >
            {/* Header */}
            <div className="px-6 pt-5 pb-4 border-b border-[#171513]/[0.08] flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-[#5C6247]">
                  THE LOOK // {look.number}
                </p>
                <p className="mt-1 font-mono-tech text-[10px] tracking-[0.16em] uppercase text-[#171513]/50">
                  {look.audience} · {look.subtitle}
                </p>
                <h3 className="mt-1.5 font-editorial italic font-medium text-[26px] leading-[1.02] tracking-[-0.01em] text-[#171513]">
                  {look.title}
                </h3>
                <p className="mt-2 text-[12px] leading-relaxed text-[#171513]/60">
                  {look.editorialNote}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close look breakdown"
                className="w-8 h-8 rounded-full border border-[#171513]/15 flex items-center justify-center text-[#171513]/70 hover:border-[#171513] hover:text-[#171513] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Garment Breakdown List */}
            <div className="flex-1 overflow-y-auto px-6 pt-4 pb-6 divide-y divide-[#171513]/[0.07]">
              {look.pieces.map((piece, idx) => {
                const isHighlighted = highlightedPieceId === piece.id;
                const isJustAdded = Boolean(recentlyAdded[piece.id]);
                const activeSize = selectedSizes[piece.id] ?? piece.sizes[0];
                const pinNum = String(idx + 1).padStart(2, '0');

                return (
                  <div
                    key={piece.id}
                    onMouseEnter={() => onHighlightPiece(piece.id)}
                    onMouseLeave={() => onHighlightPiece(null)}
                    className={`py-4 first:pt-1 transition-colors rounded-md -mx-2 px-2 ${
                      isHighlighted ? 'bg-[#EAE5DC]/75' : 'hover:bg-[#EFECE6]/70'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="relative w-[68px] h-[68px] overflow-hidden bg-[#EFECE6] border border-[#171513]/[0.07] shrink-0">
                        <img
                          src={piece.thumbnail}
                          alt={piece.name}
                          className="w-full h-full object-cover mix-blend-multiply"
                        />
                        <span className="absolute top-1 left-1 px-1 py-0.5 bg-[#F7F5F0]/90 font-mono-tech text-[8px] font-medium text-[#171513]">
                          {pinNum}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tech text-[9px] tracking-[0.18em] uppercase text-[#5C6247]">
                            {piece.category}
                          </span>
                          <span className="font-mono-tech text-[12px] font-medium text-[#171513]">
                            {formatPrice(piece.price)}
                          </span>
                        </div>

                        <h4 className="mt-0.5 font-editorial italic font-medium text-[18px] leading-[1.12] text-[#171513]">
                          {piece.name}
                        </h4>
                        <p className="mt-0.5 text-[11px] text-[#171513]/55 leading-snug">
                          {piece.spec}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 flex-wrap">
                            {piece.sizes.map((size) => {
                              const selected = activeSize === size;
                              return (
                                <button
                                  key={size}
                                  type="button"
                                  onClick={() =>
                                    setSelectedSizes((prev) => ({ ...prev, [piece.id]: size }))
                                  }
                                  className={`min-w-[26px] h-6 px-1.5 text-[10px] font-mono-tech border transition-all cursor-pointer ${
                                    selected
                                      ? 'border-[#171513] bg-[#171513] text-[#F7F5F0]'
                                      : 'border-[#171513]/15 text-[#171513]/65 hover:border-[#171513]/50'
                                  }`}
                                >
                                  {size}
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleAddSingle(piece)}
                            className={`shrink-0 inline-flex items-center justify-center gap-1 min-w-[68px] h-7 px-3 rounded-full text-[10px] font-mono-tech tracking-[0.14em] uppercase border transition-all cursor-pointer ${
                              isJustAdded
                                ? 'border-[#5C6247] bg-[#5C6247] text-[#F7F5F0]'
                                : 'border-[#171513]/25 text-[#171513] hover:bg-[#171513] hover:text-[#F7F5F0] hover:border-[#171513]'
                            }`}
                          >
                            {isJustAdded ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>ADDED</span>
                              </>
                            ) : (
                              <span>ADD</span>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sticky Bottom CTA */}
            <div className="p-5 border-t border-[#171513]/[0.08] bg-[#F7F5F0]">
              <button
                type="button"
                onClick={handleAddWhole}
                className={`w-full py-3.5 px-5 rounded-full text-[#F7F5F0] text-[10px] font-mono-tech font-medium tracking-[0.2em] uppercase active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  wholeLookAdded ? 'bg-[#5C6247]' : 'bg-[#171513] hover:bg-[#5C6247]'
                }`}
              >
                {wholeLookAdded ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>FULL FIT ADDED TO BAG</span>
                  </>
                ) : (
                  <>
                    <span>ADD THE WHOLE LOOK</span>
                    <span className="opacity-40">·</span>
                    <span>{formatPrice(getLookTotal(look))}</span>
                  </>
                )}
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
