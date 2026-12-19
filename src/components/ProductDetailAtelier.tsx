import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { Bookmark, Heart, Info, ShoppingBag, Star, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { Dictionary } from '../lib/i18n';
import {
  computeJewelryPrice,
  formatMoney,
  type CurrencyCode,
  type GemstoneType,
  type GoldColor,
  type GoldPurity,
  type GoldRateSetting,
  type JewelryConfig,
  type LightingPreset,
  type LocaleCode,
  type Product,
  type ReviewRecord,
  type SurfaceFinish,
} from '../types/jewelry';
import { Jewelry3DViewer } from './Jewelry3DViewer';
import { GoogleSignInButton } from './GoogleSignInButton';

interface ProductDetailAtelierProps {
  products: Product[];
  product: Product;
  onSelectProduct: (p: Product) => void;
  config: JewelryConfig;
  onChangeConfig: (c: JewelryConfig) => void;
  lighting: LightingPreset;
  onLightingChange: (l: LightingPreset) => void;
  goldRate: GoldRateSetting;
  currency: CurrencyCode;
  locale: LocaleCode;
  dict: Dictionary;
  user: User | null;
  onSignIn: () => void;
  onAddToBag: (product: Product, config: JewelryConfig, unitPriceUsd: number) => void;
}

const PURITIES: GoldPurity[] = ['18K', '21K', '22K', 'PT950'];
const COLORS: { id: GoldColor; label: string; swatch: string }[] = [
  { id: 'yellow', label: 'Yellow', swatch: '#D9B56C' },
  { id: 'rose', label: 'Rose', swatch: '#D79B84' },
  { id: 'white', label: 'White', swatch: '#E3E5E8' },
  { id: 'platinum', label: 'Platinum', swatch: '#B8BEC7' },
];
const FINISHES: SurfaceFinish[] = ['mirror', 'satin', 'brushed', 'matte', 'engraved', 'hammered'];
const GEMSTONES: { id: GemstoneType; label: string; swatch: string }[] = [
  { id: 'diamond', label: 'Diamond', swatch: '#F0F4FA' },
  { id: 'aghigh', label: 'Aghigh', swatch: '#9E2A2B' },
  { id: 'sapphire', label: 'Sapphire', swatch: '#1E468D' },
  { id: 'emerald', label: 'Emerald', swatch: '#1E704D' },
  { id: 'onyx', label: 'Onyx', swatch: '#18181D' },
];

export function ProductDetailAtelier({
  products,
  product,
  onSelectProduct,
  config,
  onChangeConfig,
  lighting,
  onLightingChange,
  goldRate,
  currency,
  locale,
  dict,
  user,
  onSignIn,
  onAddToBag,
}: ProductDetailAtelierProps) {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [postingReview, setPostingReview] = useState(false);
  const [wishlistDocId, setWishlistDocId] = useState<string | null>(null);

  const fx = goldRate.exchangeRates[currency] ?? 1;
  const price = computeJewelryPrice(product, config, goldRate, currency);

  useEffect(() => {
    setStatusMessage(null);
    setErrorMessage(null);
    const loadReviews = async () => {
      try {
        const q = query(
          collection(db, 'reviews'),
          where('productId', '==', product.id),
          limit(25)
        );
        const snap = await getDocs(q);
        setReviews(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ReviewRecord, 'id'>),
          }))
        );
      } catch {
        setReviews([]);
      }
    };
    void loadReviews();
  }, [product.id]);

  useEffect(() => {
    if (!user) {
      setWishlistDocId(null);
      return;
    }
    const checkWishlist = async () => {
      try {
        const q = query(
          collection(db, 'wishlists'),
          where('ownerId', '==', user.uid),
          where('productId', '==', product.id),
          limit(1)
        );
        const snap = await getDocs(q);
        setWishlistDocId(snap.empty ? null : snap.docs[0].id);
      } catch {
        setWishlistDocId(null);
      }
    };
    void checkWishlist();
  }, [user, product.id]);

  const handleSaveConfig = async () => {
    if (!user) return;
    setSavingConfig(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await addDoc(collection(db, 'configurations'), {
        ownerId: user.uid,
        productId: product.id,
        productName: product.name,
        purity: config.purity,
        color: config.color,
        finish: config.finish,
        gemstone: config.gemstone,
        ringSize: config.size || 'Standard',
        engravingText: config.engravingText.slice(0, 48),
        computedPriceUsd: Math.round(price.totalUsd * 100) / 100,
        createdAt: serverTimestamp(),
      });
      setStatusMessage('Configuration saved to your Firestore account.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'configurations');
      } catch (wrapped) {
        setErrorMessage(wrapped instanceof Error ? wrapped.message : 'Unable to save configuration.');
      }
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!user) return;
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      if (wishlistDocId) {
        await deleteDoc(doc(db, 'wishlists', wishlistDocId));
        setWishlistDocId(null);
        setStatusMessage('Removed from your saved wishlist.');
      } else {
        const ref = await addDoc(collection(db, 'wishlists'), {
          ownerId: user.uid,
          productId: product.id,
          productName: product.name,
          createdAt: serverTimestamp(),
        });
        setWishlistDocId(ref.id);
        setStatusMessage('Added to your Firestore wishlist.');
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'wishlists');
      } catch (wrapped) {
        setErrorMessage(wrapped instanceof Error ? wrapped.message : 'Wishlist update failed.');
      }
    }
  };

  const handlePostReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || reviewComment.trim().length < 2) return;
    setPostingReview(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const payload = {
        ownerId: user.uid,
        productId: product.id,
        rating: reviewRating,
        comment: reviewComment.trim().slice(0, 1200),
        authorName: (user.displayName || user.email?.split('@')[0] || 'Verified Client').slice(0, 100),
        createdAt: serverTimestamp(),
      };
      const ref = await addDoc(collection(db, 'reviews'), payload);
      setReviews((prev) => [
        {
          id: ref.id,
          ownerId: user.uid,
          productId: product.id,
          rating: reviewRating,
          comment: payload.comment,
          authorName: payload.authorName,
        },
        ...prev,
      ]);
      setReviewComment('');
      setStatusMessage('Review published to Firestore.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'reviews');
      } catch (wrapped) {
        setErrorMessage(wrapped instanceof Error ? wrapped.message : 'Review submission failed.');
      }
    } finally {
      setPostingReview(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'reviews', id));
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `reviews/${id}`);
      } catch (wrapped) {
        setErrorMessage(wrapped instanceof Error ? wrapped.message : 'Unable to delete review.');
      }
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-6 py-10 space-y-12">
      {/* Compact piece selector strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#F5EFE6]/10 pb-6">
        <div>
          <p className="text-xs font-mono text-[#C9A96E] mb-1">
            {product.sku} · {product.weightGrams}g · {product.dimensions}
          </p>
          <h1 className="font-serif-display text-4xl md:text-5xl text-[#F5EFE6]">
            {product.localizedNames?.[locale] || product.name}
          </h1>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectProduct(p)}
              className={`px-3 py-1.5 text-xs rounded border whitespace-nowrap shrink-0 transition-colors ${
                p.id === product.id
                  ? 'bg-[#C9A96E] text-[#0A0A0C] border-[#C9A96E] font-medium'
                  : 'bg-[#131317] text-[#A69F95] border-[#F5EFE6]/12 hover:text-[#F5EFE6]'
              }`}
            >
              {p.sku}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: 3D Viewer + Configurator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <Jewelry3DViewer
            modelType={product.modelType}
            modelUrl={product.modelUrl}
            goldColor={config.color}
            finish={config.finish}
            gemstone={config.gemstone}
            lighting={lighting}
            onLightingChange={onLightingChange}
            heightClass="h-[460px] md:h-[580px]"
          />
          <div className="flex items-start gap-2.5 text-xs text-[#A69F95] leading-relaxed">
            <Info className="w-4 h-4 text-[#C9A96E] shrink-0 mt-0.5" />
            <span>{dict.atelier.disclaimer}</span>
          </div>
        </div>

        <aside className="lg:col-span-5 bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-[#F5EFE6]/10 pb-4">
            <div>
              <div className="text-[11px] text-[#A69F95] mb-1">Configured Estimate</div>
              <div className="font-mono tabular-nums text-3xl text-[#F5EFE6]">
                {formatMoney(price.displayTotal, currency, locale)}
              </div>
              <div className="text-[10px] font-mono text-[#A69F95] mt-1">
                {price.rateSource}
              </div>
            </div>
            {user && (
              <button
                type="button"
                onClick={handleToggleWishlist}
                title={wishlistDocId ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`p-2.5 rounded border transition-colors ${
                  wishlistDocId
                    ? 'border-[#C9A96E] bg-[#C9A96E]/15 text-[#C9A96E]'
                    : 'border-[#F5EFE6]/15 text-[#A69F95] hover:text-[#F5EFE6]'
                }`}
              >
                <Heart className="w-4 h-4" fill={wishlistDocId ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>

          <p className="text-xs text-[#A69F95] leading-relaxed">
            {product.description}
          </p>

          {/* Alloy Purity */}
          <div className="space-y-2">
            <label className="block text-xs text-[#A69F95]">{dict.atelier.purity}</label>
            <div className="grid grid-cols-4 gap-2">
              {PURITIES.map((pur) => (
                <button
                  key={pur}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, purity: pur })}
                  className={`py-2 text-xs font-mono rounded border transition-colors ${
                    config.purity === pur
                      ? 'bg-[#C9A96E] text-[#0A0A0C] border-[#C9A96E] font-medium'
                      : 'bg-[#0A0A0C] text-[#F5EFE6] border-[#F5EFE6]/12 hover:border-[#F5EFE6]/35'
                  }`}
                >
                  {pur}
                </button>
              ))}
            </div>
          </div>

          {/* Gold Tone */}
          <div className="space-y-2">
            <label className="block text-xs text-[#A69F95]">{dict.atelier.metalColor}</label>
            <div className="grid grid-cols-4 gap-2">
              {COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, color: c.id })}
                  className={`flex items-center justify-center gap-1.5 py-2 text-xs rounded border transition-colors ${
                    config.color === c.id
                      ? 'border-[#C9A96E] bg-[#1B1B21] text-[#F5EFE6]'
                      : 'border-[#F5EFE6]/12 bg-[#0A0A0C] text-[#A69F95] hover:text-[#F5EFE6]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-white/20 shrink-0"
                    style={{ backgroundColor: c.swatch }}
                  />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Surface Finish */}
          <div className="space-y-2">
            <label className="block text-xs text-[#A69F95]">{dict.atelier.finish}</label>
            <div className="grid grid-cols-3 gap-2">
              {FINISHES.map((fin) => (
                <button
                  key={fin}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, finish: fin })}
                  className={`py-2 text-xs capitalize rounded border transition-colors ${
                    config.finish === fin
                      ? 'border-[#C9A96E] bg-[#1B1B21] text-[#F5EFE6]'
                      : 'border-[#F5EFE6]/12 bg-[#0A0A0C] text-[#A69F95] hover:text-[#F5EFE6]'
                  }`}
                >
                  {fin}
                </button>
              ))}
            </div>
          </div>

          {/* Center Stone */}
          <div className="space-y-2">
            <label className="block text-xs text-[#A69F95]">{dict.atelier.gemstone}</label>
            <div className="grid grid-cols-5 gap-1.5">
              {GEMSTONES.map((gem) => (
                <button
                  key={gem.id}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, gemstone: gem.id })}
                  className={`flex flex-col items-center gap-1 py-2 text-[10px] rounded border transition-colors ${
                    config.gemstone === gem.id
                      ? 'border-[#C9A96E] bg-[#1B1B21] text-[#F5EFE6]'
                      : 'border-[#F5EFE6]/12 bg-[#0A0A0C] text-[#A69F95] hover:text-[#F5EFE6]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/25"
                    style={{ backgroundColor: gem.swatch }}
                  />
                  <span>{gem.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Engraving */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[11px] text-[#A69F95] mb-1">
                {dict.atelier.engraving} (+{formatMoney(140 * fx, currency, locale)})
              </label>
              <input
                type="text"
                maxLength={32}
                value={config.engravingText}
                onChange={(e) => onChangeConfig({ ...config, engravingText: e.target.value })}
                placeholder="Optional personal inscription"
                className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#A69F95] mb-1">Size</label>
              <input
                type="text"
                maxLength={16}
                value={config.size}
                onChange={(e) => onChangeConfig({ ...config, size: e.target.value })}
                placeholder="Std"
                className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none"
              />
            </div>
          </div>

          {/* Transparent Pricing Ledger */}
          <div className="bg-[#0A0A0C] border border-[#F5EFE6]/10 rounded p-3.5 space-y-1.5 text-[11px] font-mono tabular-nums">
            <div className="flex justify-between text-[#A69F95]">
              <span>Metal ({product.weightGrams}g × {config.purity})</span>
              <span className="text-[#F5EFE6]">{formatMoney(price.metalCostUsd * fx, currency, locale)}</span>
            </div>
            <div className="flex justify-between text-[#A69F95]">
              <span>Craftsmanship & Design</span>
              <span className="text-[#F5EFE6]">
                {formatMoney((price.manufacturingFeeUsd + price.designFeeUsd) * fx, currency, locale)}
              </span>
            </div>
            <div className="flex justify-between text-[#A69F95]">
              <span>Center Stone ({config.gemstone})</span>
              <span className="text-[#F5EFE6]">{formatMoney(price.gemstonePriceUsd * fx, currency, locale)}</span>
            </div>
            <div className="flex justify-between text-[#A69F95]">
              <span>Finish & Engraving</span>
              <span className="text-[#F5EFE6]">{formatMoney(price.finishSurchargeUsd * fx, currency, locale)}</span>
            </div>
            <div className="flex justify-between text-[#A69F95] pt-1 border-t border-[#F5EFE6]/10">
              <span>Tax ({goldRate.taxRatePercent}%)</span>
              <span className="text-[#F5EFE6]">{formatMoney(price.taxUsd * fx, currency, locale)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onAddToBag(product, config, price.totalUsd)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded bg-[#C9A96E] text-[#0A0A0C] text-sm font-medium hover:bg-[#DCC08C] transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{dict.atelier.addToBag}</span>
            </button>

            {user ? (
              <button
                type="button"
                disabled={savingConfig}
                onClick={handleSaveConfig}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded border border-[#F5EFE6]/15 text-xs text-[#F5EFE6] hover:border-[#C9A96E] disabled:opacity-50 transition-colors"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{savingConfig ? 'Saving...' : dict.atelier.saveConfig}</span>
              </button>
            ) : (
              <div className="flex justify-center pt-1">
                <GoogleSignInButton onClick={onSignIn} label="Sign in to Save Configuration" />
              </div>
            )}
          </div>

          {statusMessage && <p className="text-xs text-[#C9A96E]">{statusMessage}</p>}
          {errorMessage && <p className="text-xs text-[#E58D8D] break-words">{errorMessage}</p>}
        </aside>
      </div>

      {/* Verified Firestore Reviews Section */}
      <div className="border-t border-[#F5EFE6]/10 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-serif-display text-3xl text-[#F5EFE6]">Client Impressions</h2>
          <p className="text-xs text-[#A69F95] leading-relaxed">
            Reviews are stored directly in Firestore. Only signed-in verified accounts can publish feedback; authors may remove their own entries anytime.
          </p>

          {user ? (
            <form onSubmit={handlePostReview} className="space-y-3 bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-5">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    className="p-1 text-[#C9A96E]"
                    aria-label={`Rate ${n} stars`}
                  >
                    <Star className="w-4 h-4" fill={n <= reviewRating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your impression of proportions, finish, or stone balance..."
                className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded p-3 text-xs text-[#F5EFE6] focus:border-[#C9A96E] focus:outline-none"
              />
              <button
                type="submit"
                disabled={postingReview || reviewComment.trim().length < 2}
                className="px-4 py-2 text-xs font-medium rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C] disabled:opacity-45 transition-colors"
              >
                {postingReview ? 'Publishing...' : 'Publish Review'}
              </button>
            </form>
          ) : (
            <GoogleSignInButton onClick={onSignIn} label="Sign in to Write a Review" />
          )}
        </div>

        <div className="lg:col-span-7 space-y-3">
          {reviews.length === 0 ? (
            <div className="p-8 rounded-lg bg-[#131317] border border-[#F5EFE6]/10 text-sm text-[#A69F95] text-center">
              No verified client reviews recorded for this piece yet.
            </div>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-5 rounded-lg bg-[#131317] border border-[#F5EFE6]/10 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-[#F5EFE6]">{rev.authorName}</span>
                    <div className="flex items-center gap-0.5 text-[#C9A96E]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3 h-3" fill="currentColor" />
                      ))}
                    </div>
                  </div>
                  {user && user.uid === rev.ownerId && (
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(rev.id)}
                      className="text-[#A69F95] hover:text-[#E58D8D]"
                      aria-label="Delete review"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#A69F95] leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
