import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { CheckCircle2, Info, Minus, Plus, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { Dictionary } from '../lib/i18n';
import {
  formatMoney,
  type CartItem,
  type CurrencyCode,
  type GoldRateSetting,
  type LocaleCode,
} from '../types/jewelry';
import { GoogleSignInButton } from './GoogleSignInButton';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  currency: CurrencyCode;
  locale: LocaleCode;
  goldRate: GoldRateSetting;
  dict: Dictionary;
  user: User | null;
  onSignIn: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onClear,
  currency,
  locale,
  goldRate,
  dict,
  user,
  onSignIn,
}: CartDrawerProps) {
  const [shippingCity, setShippingCity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState<string | null>(null);

  if (!open) return null;

  const fx = goldRate.exchangeRates[currency] ?? 1;
  const subtotalUsd = items.reduce((sum, item) => sum + item.unitPriceUsd * item.quantity, 0);
  const displaySubtotal = subtotalUsd * fx;

  const handleCheckout = async () => {
    if (!user || items.length === 0) return;
    setError(null);
    setSubmitting(true);
    try {
      const orderNumber = `AGH-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`;
      const idempotencyKey = `${user.uid}-${Date.now()}`;
      const itemsSummary = items
        .map(
          (i) =>
            `${i.quantity}x ${i.product.sku} (${i.config.purity} ${i.config.color}, ${i.config.finish}, ${i.config.gemstone})`
        )
        .join('; ')
        .slice(0, 500);

      await addDoc(collection(db, 'orders'), {
        ownerId: user.uid,
        orderNumber,
        status: 'pending_payment',
        currency,
        totalAmount: Math.round(displaySubtotal * 100) / 100,
        paymentMode: 'awaiting_gateway',
        customerEmail: user.email || '',
        shippingCity: shippingCity.trim().slice(0, 120) || 'Not specified',
        itemsSummary,
        idempotencyKey,
        createdAt: serverTimestamp(),
      });

      setConfirmedOrderNumber(orderNumber);
      onClear();
      setShippingCity('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'orders');
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Order creation failed.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
      <div
        dir={dict.dir}
        className="w-full max-w-md h-full bg-[#111116] border-s border-[#F5EFE6]/12 flex flex-col"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#F5EFE6]/10">
          <h2 className="font-serif-display text-3xl text-[#F5EFE6]">{dict.bag.title}</h2>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrderNumber(null);
              onClose();
            }}
            aria-label="Close bag"
            className="text-[#A69F95] hover:text-[#F5EFE6] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {confirmedOrderNumber ? (
            <div className="p-5 rounded-lg bg-[#131317] border border-[#C9A96E]/40 space-y-3 text-center">
              <CheckCircle2 className="w-10 h-10 text-[#C9A96E] mx-auto" />
              <h3 className="font-serif-display text-2xl text-[#F5EFE6]">
                Order Reservation Saved
              </h3>
              <p className="text-xs font-mono text-[#C9A96E]">{confirmedOrderNumber}</p>
              <p className="text-xs text-[#A69F95] leading-relaxed">
                Stored in Firestore with status <span className="font-mono text-[#F5EFE6]">pending_payment</span> and{' '}
                <span className="font-mono text-[#F5EFE6]">awaiting_gateway</span>. No payment card was charged.
              </p>
            </div>
          ) : items.length === 0 ? (
            <p className="text-sm text-[#A69F95] text-center py-12">{dict.bag.empty}</p>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className="flex gap-4 p-4 rounded-lg bg-[#131317] border border-[#F5EFE6]/10"
              >
                <img
                  src={item.product.imageUrl}
                  alt={item.product.name}
                  className="w-20 h-20 object-cover rounded shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-medium text-[#F5EFE6] truncate">
                      {item.product.name}
                    </h4>
                    <button
                      type="button"
                      onClick={() => onRemove(item.key)}
                      aria-label={dict.bag.remove}
                      className="text-[#A69F95] hover:text-[#E58D8D] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] font-mono text-[#A69F95] capitalize">
                    {item.config.purity} · {item.config.color} · {item.config.finish} · {item.config.gemstone}
                  </p>
                  {item.config.engravingText && (
                    <p className="text-[11px] text-[#C9A96E] truncate">
                      Engraving: “{item.config.engravingText}”
                    </p>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2 border border-[#F5EFE6]/15 rounded px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, -1)}
                        className="text-[#A69F95] hover:text-[#F5EFE6]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-mono tabular-nums text-[#F5EFE6] w-4 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.key, 1)}
                        className="text-[#A69F95] hover:text-[#F5EFE6]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-sm font-mono tabular-nums text-[#F5EFE6]">
                      {formatMoney(item.unitPriceUsd * item.quantity * fx, currency, locale)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && !confirmedOrderNumber && (
          <div className="p-6 bg-[#131317] border-t border-[#F5EFE6]/10 space-y-4">
            <div className="flex items-start gap-2.5 p-3 rounded bg-[#0A0A0C] border border-[#F5EFE6]/10 text-[11px] text-[#A69F95]">
              <Info className="w-3.5 h-3.5 text-[#C9A96E] shrink-0 mt-0.5" />
              <span>{dict.bag.checkoutNotice}</span>
            </div>

            <div>
              <label className="block text-[11px] text-[#A69F95] mb-1">
                Delivery City (Optional)
              </label>
              <input
                type="text"
                value={shippingCity}
                onChange={(e) => setShippingCity(e.target.value)}
                placeholder="e.g., Dubai, Zurich, Tehran"
                className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-[#A69F95]">{dict.bag.subtotal}</span>
              <span className="font-mono tabular-nums text-lg text-[#F5EFE6]">
                {formatMoney(displaySubtotal, currency, locale)}
              </span>
            </div>

            {error && (
              <p className="text-xs text-[#E58D8D] break-words">{error}</p>
            )}

            {user ? (
              <button
                type="button"
                disabled={submitting}
                onClick={handleCheckout}
                className="w-full py-3 rounded bg-[#C9A96E] text-[#0A0A0C] text-sm font-medium hover:bg-[#DCC08C] disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Saving Order...' : dict.bag.checkout}
              </button>
            ) : (
              <div className="space-y-2 text-center">
                <p className="text-[11px] text-[#A69F95]">
                  Sign in with Google to persist your order securely in Firestore.
                </p>
                <div className="flex justify-center">
                  <GoogleSignInButton onClick={onSignIn} label="Sign in to Reserve Order" />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
