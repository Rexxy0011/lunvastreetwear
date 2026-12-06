import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Plus } from 'lucide-react';
import type { GarmentPiece } from '../types/runway';
import { formatPrice } from '../data/looks';

interface GarmentHotspotsProps {
  pieces: GarmentPiece[];
  activePieceId: string | null;
  onHoverPiece: (pieceId: string | null) => void;
  onInspectPiece: (piece: GarmentPiece) => void;
  onQuickAddPiece: (piece: GarmentPiece) => void;
}

export function GarmentHotspots({
  pieces,
  activePieceId,
  onHoverPiece,
  onInspectPiece,
  onQuickAddPiece,
}: GarmentHotspotsProps) {
  return (
    <div className="absolute inset-0 pointer-events-none z-30">
      {pieces.map((piece, idx) => {
        const isActive = activePieceId === piece.id;
        const alignRight = piece.hotspot.labelSide === 'right';
        const pinNum = String(idx + 1).padStart(2, '0');

        return (
          <div
            key={piece.id}
            style={{
              left: `${piece.hotspot.x}%`,
              top: `${piece.hotspot.y}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
            onMouseEnter={() => onHoverPiece(piece.id)}
            onMouseLeave={() => onHoverPiece(null)}
          >
            {/* Minimalist Archive Pin */}
            <motion.button
              type="button"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{
                delay: 0.25 + idx * 0.06,
                type: 'spring',
                stiffness: 420,
                damping: 26,
              }}
              onClick={(e) => {
                e.stopPropagation();
                onInspectPiece(piece);
              }}
              aria-label={`Inspect ${piece.name}`}
              className="relative flex items-center justify-center w-7 h-7 cursor-pointer group focus:outline-none"
            >
              <span
                className={`absolute inset-0 rounded-full border transition-transform duration-300 ${
                  isActive
                    ? 'scale-125 border-[#A64B2A]/60 bg-[#F7F5F0]/70'
                    : 'border-[#171513]/30 animate-ping opacity-30'
                }`}
                style={{ animationDuration: '3s' }}
              />
              <span
                className={`relative flex items-center justify-center rounded-full border shadow-sm transition-all duration-200 ${
                  isActive
                    ? 'w-6 h-6 bg-[#A64B2A] border-[#A64B2A] text-[#F7F5F0] scale-105'
                    : 'w-5 h-5 bg-[#F7F5F0]/95 border-[#171513]/75 text-[#171513] group-hover:bg-[#171513] group-hover:text-[#F7F5F0]'
                }`}
              >
                <span className="font-mono-tech text-[8px] font-medium leading-none">
                  {pinNum}
                </span>
              </span>
            </motion.button>

            {/* Warm Plaster Editorial Spec Card */}
            <AnimatePresence>
              {isActive && (
                <motion.div
                  initial={{
                    opacity: 0,
                    x: alignRight ? -8 : 8,
                    scale: 0.96,
                  }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{
                    opacity: 0,
                    x: alignRight ? -6 : 6,
                    scale: 0.96,
                  }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className={`absolute top-1/2 -translate-y-1/2 z-50 w-[244px] bg-[#F7F5F0]/96 backdrop-blur-md border border-[#171513]/15 shadow-[0_18px_42px_rgba(23,21,19,0.14)] p-3 ${
                    alignRight ? 'left-8' : 'right-8'
                  }`}
                >
                  <span
                    className={`absolute top-1/2 -translate-y-1/2 w-3 h-[1px] bg-[#A64B2A]/70 ${
                      alignRight ? '-left-3' : '-right-3'
                    }`}
                  />

                  <div className="flex items-start gap-2.5">
                    <div className="w-12 h-12 bg-[#EFECE6] border border-[#171513]/[0.07] shrink-0 overflow-hidden">
                      <img
                        src={piece.thumbnail}
                        alt={piece.name}
                        className="w-full h-full object-cover mix-blend-multiply"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-tech text-[9px] tracking-[0.16em] text-[#5C6247] uppercase">
                          {piece.category}
                        </span>
                        <span className="font-mono-tech text-[11px] font-medium text-[#171513]">
                          {formatPrice(piece.price)}
                        </span>
                      </div>
                      <p className="mt-0.5 font-editorial italic font-medium text-[16px] leading-[1.1] text-[#171513] line-clamp-2">
                        {piece.name}
                      </p>
                      <p className="mt-1 text-[10px] text-[#171513]/55 truncate">
                        {piece.spec}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-[#171513]/[0.08] flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onQuickAddPiece(piece)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-[#171513] text-[#F7F5F0] text-[10px] font-mono-tech tracking-[0.14em] uppercase hover:bg-[#5C6247] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>ADD</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectPiece(piece)}
                      className="inline-flex items-center justify-center gap-1 py-1.5 px-2.5 border border-[#171513]/20 text-[#171513] text-[10px] font-mono-tech tracking-[0.12em] uppercase hover:border-[#171513] transition-colors cursor-pointer"
                    >
                      <span>LOOK</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
