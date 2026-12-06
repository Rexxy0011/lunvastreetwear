import { motion } from 'framer-motion';
import { ArrowUpRight, ShoppingBag } from 'lucide-react';
import type { RunwayLook } from '../types/runway';
import { formatPrice, getLookTotal } from '../data/looks';

interface LookbookGridProps {
  looks: RunwayLook[];
  onJumpToRunway: (lookId: string) => void;
  onInspectLook: (lookId: string) => void;
}

export function LookbookGrid({
  looks,
  onJumpToRunway,
  onInspectLook,
}: LookbookGridProps) {
  return (
    <section className="flex-1 overflow-y-auto bg-[#EFECE6] pt-24 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="max-w-[1440px] mx-auto">
        {/* Editorial Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#171513]/[0.1]">
          <div>
            <p className="font-mono-tech text-[10px] tracking-[0.22em] uppercase text-[#5C6247]">
              LUNVA ARCHIVE INDEX // Y2K DROP 01
            </p>
            <h1 className="mt-2 font-editorial italic font-medium text-[42px] sm:text-[52px] leading-[0.95] tracking-[-0.015em] text-[#171513]">
              Season Lookbook
            </h1>
          </div>
          <p className="text-[13px] text-[#171513]/60 max-w-md">
            Y2K luxury-grunge silhouettes styled for motion and stamped LUNVA. Select any look to
            return to the live runway or shop individual pieces.
          </p>
        </div>

        {/* Lookbook Cards Grid */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {looks.map((look, idx) => (
            <motion.article
              key={look.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="group flex flex-col bg-[#F7F5F0] border border-[#171513]/[0.08] hover:border-[#171513]/30 transition-colors"
            >
              {/* Warm Plaster Studio Portrait Frame */}
              <div
                onClick={() => onJumpToRunway(look.id)}
                className="relative aspect-[3/4] overflow-hidden bg-gradient-to-b from-[#F5F2EC] via-[#EFECE6] to-[#E4DFD6] flex items-end justify-center pt-6 pb-2 cursor-pointer"
              >
                <span className="absolute top-3.5 left-3.5 font-mono-tech text-[10px] tracking-[0.16em] text-[#171513]/55">
                  LOOK {look.number}
                </span>
                <span className="absolute top-3.5 right-3.5 font-mono-tech text-[9px] tracking-[0.14em] uppercase px-2 py-0.5 rounded-full bg-[#171513]/[0.06] text-[#171513]/65">
                  {look.audience}
                </span>

                <div
                  aria-hidden
                  className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[48%] h-3 rounded-full"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(23,21,19,0.18) 0%, rgba(23,21,19,0) 74%)',
                  }}
                />

                <img
                  src={look.heroImage}
                  alt={look.title}
                  className="relative h-[92%] w-auto object-contain transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                />

                <div className="absolute bottom-4 inset-x-4 flex items-center justify-center opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-250">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#171513] text-[#EFECE6] font-mono-tech text-[10px] tracking-[0.15em] uppercase shadow-lg">
                    <span>OPEN ON RUNWAY</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </span>
                </div>
              </div>

              {/* Meta Footer */}
              <div className="p-4 flex-1 flex flex-col justify-between border-t border-[#171513]/[0.07]">
                <div>
                  <p className="font-mono-tech text-[9px] tracking-[0.16em] uppercase text-[#5C6247]">
                    {look.dropCode}
                  </p>
                  <h2 className="mt-1 font-editorial italic font-medium text-[21px] leading-[1.1] text-[#171513]">
                    {look.title}
                  </h2>
                </div>

                <div className="mt-4 pt-3 border-t border-[#171513]/[0.06] flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[11px] text-[#171513]/70">
                    {look.pieces.length} pcs · {formatPrice(getLookTotal(look))}
                  </span>
                  <button
                    type="button"
                    onClick={() => onInspectLook(look.id)}
                    className="inline-flex items-center gap-1 text-[10px] font-mono-tech tracking-[0.14em] uppercase text-[#171513] hover:text-[#A64B2A] transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>SHOP FIT</span>
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
