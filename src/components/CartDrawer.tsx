import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem } from '../types/runway';
import { formatPrice } from '../data/looks';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (pieceId: string, size: string, delta: number) => void;
  onRemoveItem: (pieceId: string, size: string) => void;
  onClearCart: () => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [checkedOut, setCheckedOut] = useState(false);

  const subtotal = items.reduce((sum, item) => sum + item.piece.price * item.quantity, 0);
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleCheckout = () => {
    setCheckedOut(true);
    window.setTimeout(() => {
      onClearCart();
      setCheckedOut(false);
      onClose();
    }, 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#171513]/35 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] bg-[#F7F5F0] shadow-[-24px_0_60px_rgba(23,21,19,0.16)] flex flex-col"
          >
            {/* Header */}
            <div className="h-14 px-6 border-b border-[#171513]/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="font-mono-tech text-[11px] tracking-[0.2em] uppercase text-[#171513]">
                  YOUR BAG
                </span>
                <span className="font-mono-tech text-[11px] text-[#5C6247]">({totalCount})</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close bag"
                className="w-8 h-8 rounded-full border border-[#171513]/15 flex items-center justify-center text-[#171513]/70 hover:border-[#171513] hover:text-[#171513] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {checkedOut ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <CheckCircle2 className="w-10 h-10 text-[#5C6247]" strokeWidth={1.5} />
                  <h3 className="mt-4 font-editorial italic font-medium text-[28px] text-[#171513]">
                    Order Reserved
                  </h3>
                  <p className="mt-1.5 text-[13px] text-[#171513]/60 max-w-xs">
                    Your LUNVA Y2K Drop 01 allocation has been queued for dispatch from LUNVA Studio.
                  </p>
                </div>
              ) : items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <div className="w-12 h-12 rounded-full bg-[#EFECE6] flex items-center justify-center text-[#171513]/40">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <h3 className="mt-4 font-display text-[17px] font-semibold text-[#171513]">
                    Your bag is empty
                  </h3>
                  <p className="mt-1 text-[12px] text-[#171513]/55 max-w-[230px]">
                    Tap any runway look or inspect on-model pins to build your LUNVA fit.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#171513]/[0.07]">
                  {items.map((item) => (
                    <div
                      key={`${item.piece.id}-${item.size}`}
                      className="py-4 flex items-start gap-3.5"
                    >
                      <div className="w-16 h-16 overflow-hidden bg-[#EFECE6] border border-[#171513]/[0.07] shrink-0">
                        <img
                          src={item.piece.thumbnail}
                          alt={item.piece.name}
                          className="w-full h-full object-cover mix-blend-multiply"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono-tech text-[9px] tracking-[0.16em] uppercase text-[#5C6247]">
                              LOOK {item.lookNumber} · SIZE {item.size}
                            </p>
                            <h4 className="mt-0.5 font-editorial italic font-medium text-[17px] text-[#171513] leading-[1.12]">
                              {item.piece.name}
                            </h4>
                          </div>
                          <span className="font-mono-tech text-[12px] font-medium text-[#171513] shrink-0">
                            {formatPrice(item.piece.price * item.quantity)}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#171513]/15">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.piece.id, item.size, -1)}
                              aria-label="Decrease quantity"
                              className="w-7 h-7 flex items-center justify-center hover:bg-[#171513]/5 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-7 text-center font-mono-tech text-[11px]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.piece.id, item.size, 1)}
                              aria-label="Increase quantity"
                              className="w-7 h-7 flex items-center justify-center hover:bg-[#171513]/5 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.piece.id, item.size)}
                            aria-label="Remove item"
                            className="p-1.5 text-[#171513]/40 hover:text-[#A64B2A] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && !checkedOut && (
              <div className="p-6 border-t border-[#171513]/[0.08] bg-[#EFECE6]">
                <div className="flex items-center justify-between text-[12px] text-[#171513]/60">
                  <span>Express Studio Courier</span>
                  <span className="font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#5C6247]">
                    COMPLIMENTARY
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-mono-tech text-[11px] tracking-[0.16em] uppercase text-[#171513]">
                    SUBTOTAL
                  </span>
                  <span className="font-brand text-[22px] text-[#171513]">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCheckout}
                  className="mt-4 w-full py-3.5 px-5 rounded-full bg-[#171513] text-[#F7F5F0] text-[10px] font-mono-tech font-medium tracking-[0.2em] uppercase hover:bg-[#5C6247] transition-colors cursor-pointer"
                >
                  PROCEED TO CHECKOUT
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
