import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { LogOut, Search, ShoppingBag, Sparkles, X } from 'lucide-react';
import {
  db,
  initFirebaseAuth,
  signInWithGoogleWorkspace,
  signOutUser,
  testFirestoreConnection,
} from './lib/firebase';
import { DICTIONARIES } from './lib/i18n';
import {
  INITIAL_COLLECTIONS,
  INITIAL_GOLD_RATE,
  INITIAL_PRODUCTS,
  STOREFRONT_ASSETS,
} from './data/seedCatalog';
import {
  computeJewelryPrice,
  formatMoney,
  type CartItem,
  type CurrencyCode,
  type GoldRateSetting,
  type JewelryCategory,
  type JewelryCollection,
  type JewelryConfig,
  type LightingPreset,
  type LocaleCode,
  type Product,
} from './types/jewelry';
import { ProductDetailAtelier } from './components/ProductDetailAtelier';
import { ARTryOnView } from './components/ARTryOnView';
import { AIStudioView } from './components/AIStudioView';
import { AdminSuite } from './components/AdminSuite';
import { CartDrawer } from './components/CartDrawer';
import { ConciergeDrawer } from './components/ConciergeDrawer';
import { GoogleSignInButton } from './components/GoogleSignInButton';

type AppRoute = 'home' | 'atelier' | 'tryon' | 'studio' | 'admin';

interface SemanticFilterResult {
  category?: string;
  purity?: string;
  color?: string;
  finish?: string;
  gemstone?: string;
  maxWeightGrams?: number;
  keywords: string[];
  explanation: string;
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [locale, setLocale] = useState<LocaleCode>('en');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');

  const [user, setUser] = useState<User | null>(null);
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(null);

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [collections, setCollections] = useState<JewelryCollection[]>(INITIAL_COLLECTIONS);
  const [goldRate, setGoldRate] = useState<GoldRateSetting>(INITIAL_GOLD_RATE);
  const [isFirestoreBacked, setIsFirestoreBacked] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState<string>(INITIAL_PRODUCTS[0].id);
  const [config, setConfig] = useState<JewelryConfig>({
    purity: INITIAL_PRODUCTS[0].defaultPurity,
    color: INITIAL_PRODUCTS[0].defaultColor,
    finish: INITIAL_PRODUCTS[0].defaultFinish,
    gemstone: INITIAL_PRODUCTS[0].defaultGemstone,
    size: '',
    engravingText: '',
  });
  const [lighting, setLighting] = useState<LightingPreset>('obsidian');

  const [activeCategory, setActiveCategory] = useState<JewelryCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [semanticBusy, setSemanticBusy] = useState(false);
  const [semanticFilter, setSemanticFilter] = useState<SemanticFilterResult | null>(null);
  const [semanticError, setSemanticError] = useState<string | null>(null);

  const [bagOpen, setBagOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);

  const dict = DICTIONARIES[locale];

  useEffect(() => {
    document.documentElement.dir = dict.dir;
    document.documentElement.lang = locale;
  }, [dict.dir, locale]);

  useEffect(() => {
    const unsub = initFirebaseAuth((nextUser, token) => {
      setUser(nextUser);
      setWorkspaceToken(token);
    });
    void testFirestoreConnection();
    return () => unsub();
  }, []);

  const loadCatalog = useCallback(async () => {
    try {
      const [prodSnap, colSnap, rateSnap] = await Promise.all([
        getDocs(query(collection(db, 'products'), where('status', '==', 'published'), limit(50))),
        getDocs(query(collection(db, 'collections'), where('status', '==', 'published'), limit(20))),
        getDoc(doc(db, 'settings', 'goldRate')),
      ]);

      if (!prodSnap.empty) {
        const loadedProducts = prodSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Product, 'id'>),
        }));
        setProducts(loadedProducts);
        setIsFirestoreBacked(true);
      } else {
        setProducts(INITIAL_PRODUCTS);
        setIsFirestoreBacked(false);
      }

      if (!colSnap.empty) {
        setCollections(
          colSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<JewelryCollection, 'id'>),
          }))
        );
      } else {
        setCollections(INITIAL_COLLECTIONS);
      }

      if (rateSnap.exists()) {
        setGoldRate(rateSnap.data() as GoldRateSetting);
      } else {
        setGoldRate(INITIAL_GOLD_RATE);
      }
    } catch {
      // Fallback transparently to seed preview if Firestore is temporarily unreachable
      setProducts(INITIAL_PRODUCTS);
      setCollections(INITIAL_COLLECTIONS);
      setIsFirestoreBacked(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0] || INITIAL_PRODUCTS[0],
    [products, selectedProductId]
  );

  const selectProductForAtelier = (p: Product, navigate = true) => {
    setSelectedProductId(p.id);
    setConfig({
      purity: p.defaultPurity,
      color: p.defaultColor,
      finish: p.defaultFinish,
      gemstone: p.defaultGemstone,
      size: '',
      engravingText: '',
    });
    if (navigate) {
      setRoute('atelier');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSignIn = async () => {
    try {
      const { user: signedInUser, accessToken } = await signInWithGoogleWorkspace();
      setUser(signedInUser);
      setWorkspaceToken(accessToken);
    } catch {
      // Popup cancelled or blocked — leave unauthenticated gracefully
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setUser(null);
    setWorkspaceToken(null);
  };

  const handleAddToBag = (product: Product, cfg: JewelryConfig, unitPriceUsd: number) => {
    const key = `${product.id}-${cfg.purity}-${cfg.color}-${cfg.finish}-${cfg.gemstone}-${cfg.size}-${cfg.engravingText}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { key, product, config: { ...cfg }, unitPriceUsd, quantity: 1 }];
    });
    setBagOpen(true);
  };

  const handleSemanticSearch = async () => {
    const q = searchQuery.trim();
    if (!q || semanticBusy) return;
    setSemanticBusy(true);
    setSemanticError(null);
    try {
      const res = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = (await res.json()) as { filters?: SemanticFilterResult; error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (data.filters) {
        setSemanticFilter(data.filters);
        const cat = data.filters.category?.toLowerCase();
        if (cat && ['bangles', 'rings', 'necklaces', 'earrings', 'collars'].includes(cat)) {
          setActiveCategory(cat as JewelryCategory);
        }
      }
    } catch (err) {
      setSemanticError(err instanceof Error ? err.message : 'Semantic search unavailable.');
    } finally {
      setSemanticBusy(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (semanticFilter) {
        if (
          semanticFilter.maxWeightGrams &&
          semanticFilter.maxWeightGrams > 0 &&
          p.weightGrams > semanticFilter.maxWeightGrams
        ) {
          return false;
        }
        if (semanticFilter.finish && p.defaultFinish !== semanticFilter.finish.toLowerCase()) {
          const hay = `${p.name} ${p.description} ${(p.tags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(semanticFilter.finish.toLowerCase())) return false;
        }
        if (semanticFilter.gemstone && p.defaultGemstone !== semanticFilter.gemstone.toLowerCase()) {
          const hay = `${p.name} ${p.description} ${(p.tags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(semanticFilter.gemstone.toLowerCase())) return false;
        }
        return true;
      }
      if (!q) return true;
      const hay = `${p.name} ${p.sku} ${p.category} ${p.description} ${p.defaultColor} ${p.defaultFinish} ${p.defaultGemstone} ${(p.tags || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [products, activeCategory, searchQuery, semanticFilter]);

  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div dir={dict.dir} className="min-h-screen bg-[#0A0A0C] text-[#F5EFE6] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract (single-line, zero pills, zero wrapping) */}
      <header className="sticky top-0 z-30 h-16 bg-[#0A0A0C]/95 border-b border-[#F5EFE6]/10 px-6">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setRoute('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-serif-display text-2xl tracking-[0.18em] text-[#F5EFE6] hover:text-[#C9A96E] transition-colors whitespace-nowrap shrink-0"
          >
            AGHIGH
          </button>

          {/* Zone 2: Minimal Single-Line Navigation */}
          <nav className="hidden md:flex items-center gap-7 text-xs tracking-wide">
            {[
              { id: 'home', label: dict.nav.collections },
              { id: 'atelier', label: dict.nav.atelier3d },
              { id: 'tryon', label: dict.nav.tryOn },
              { id: 'studio', label: dict.nav.aiStudio },
              { id: 'admin', label: dict.nav.admin },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setRoute(item.id as AppRoute);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`whitespace-nowrap shrink-0 transition-colors py-1 border-b ${
                  route === item.id
                    ? 'text-[#C9A96E] border-[#C9A96E]'
                    : 'text-[#A69F95] border-transparent hover:text-[#F5EFE6]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Action */}
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 text-xs rounded border border-[#C9A96E]/45 text-[#F5EFE6] hover:border-[#C9A96E] hover:bg-[#131317] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#C9A96E]" />
            <span>
              {dict.nav.bag} ({bagCount})
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Compact Route Strip */}
      <nav className="flex md:hidden items-center gap-4 px-5 py-2.5 overflow-x-auto border-b border-[#F5EFE6]/10 bg-[#0D0D10] text-xs">
        {[
          { id: 'home', label: dict.nav.collections },
          { id: 'atelier', label: dict.nav.atelier3d },
          { id: 'tryon', label: dict.nav.tryOn },
          { id: 'studio', label: dict.nav.aiStudio },
          { id: 'admin', label: dict.nav.admin },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setRoute(item.id as AppRoute)}
            className={`whitespace-nowrap shrink-0 ${
              route === item.id ? 'text-[#C9A96E] font-medium' : 'text-[#A69F95]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="flex-1">
        {route === 'home' && (
          <>
            {/* Editorial Full-Bleed Hero */}
            <section className="relative min-h-[540px] lg:min-h-[620px] flex items-center overflow-hidden border-b border-[#F5EFE6]/10">
              <img
                src={STOREFRONT_ASSETS.heroUniverseImg}
                alt="Sculptural 18K yellow gold cuff bangle and carnelian agate pendant on obsidian stone"
                className="absolute inset-0 w-full h-full object-cover object-right opacity-90"
              />
              <div
                className={`absolute inset-0 ${
                  dict.dir === 'rtl'
                    ? 'bg-gradient-to-l from-[#0A0A0C] via-[#0A0A0C]/85 to-transparent'
                    : 'bg-gradient-to-r from-[#0A0A0C] via-[#0A0A0C]/82 to-transparent'
                }`}
              />
              <div className="relative max-w-7xl mx-auto px-6 py-20 w-full">
                <div className="max-w-xl space-y-6">
                  <p className="text-xs tracking-[0.16em] text-[#C9A96E] uppercase">
                    {dict.hero.kicker}
                  </p>
                  <h1 className="font-serif-display text-5xl md:text-6xl lg:text-7xl leading-[1.04] text-[#F5EFE6]">
                    {dict.hero.title}
                  </h1>
                  <p className="text-sm md:text-base text-[#A69F95] leading-relaxed">
                    {dict.hero.subtitle}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => selectProductForAtelier(selectedProduct, true)}
                      className="px-6 py-3 rounded bg-[#C9A96E] text-[#0A0A0C] text-sm font-medium hover:bg-[#DCC08C] transition-colors"
                    >
                      {dict.hero.primaryCta}
                    </button>
                    <a
                      href="#catalog"
                      className="px-6 py-3 rounded border border-[#F5EFE6]/25 text-sm text-[#F5EFE6] hover:border-[#C9A96E] transition-colors"
                    >
                      {dict.hero.secondaryCta}
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* Collections Showcase & Catalog Grid */}
            <section id="catalog" className="max-w-7xl mx-auto px-6 py-16 space-y-12">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#F5EFE6]/10 pb-8">
                <div className="space-y-2 max-w-2xl">
                  <h2 className="font-serif-display text-4xl md:text-5xl text-[#F5EFE6]">
                    {dict.catalog.title}
                  </h2>
                  <p className="text-sm text-[#A69F95]">{dict.catalog.subtitle}</p>
                  {!isFirestoreBacked && (
                    <p className="text-[11px] font-mono text-[#C9A96E]">
                      Starter Seed Preview — Admin can persist catalog to Firestore inside the Admin Suite.
                    </p>
                  )}
                </div>

                {/* Search + Semantic AI Search */}
                <div className="w-full lg:w-[440px] space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-[#A69F95] absolute start-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          if (!e.target.value.trim()) setSemanticFilter(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSemanticSearch();
                        }}
                        placeholder={dict.catalog.searchPlaceholder}
                        className="w-full bg-[#131317] border border-[#F5EFE6]/15 rounded ps-9 pe-3 py-2.5 text-xs text-[#F5EFE6] placeholder:text-[#A69F95]/70 focus:border-[#C9A96E] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={semanticBusy || !searchQuery.trim()}
                      onClick={handleSemanticSearch}
                      className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded border border-[#C9A96E]/55 text-[#F5EFE6] hover:bg-[#C9A96E]/15 disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#C9A96E]" />
                      <span>{semanticBusy ? '...' : dict.catalog.semanticBtn}</span>
                    </button>
                  </div>

                  {semanticFilter && (
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#C9A96E] px-2">
                      <span className="truncate">{semanticFilter.explanation}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSemanticFilter(null);
                          setSearchQuery('');
                        }}
                        aria-label="Clear semantic filter"
                        className="text-[#A69F95] hover:text-[#F5EFE6]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {semanticError && (
                    <p className="text-[11px] text-[#E58D8D]">{semanticError}</p>
                  )}
                </div>
              </div>

              {/* Category Filter Links */}
              <div className="flex items-center gap-5 overflow-x-auto pb-2 text-xs">
                {(
                  [
                    ['all', dict.catalog.all],
                    ['bangles', dict.catalog.bangles],
                    ['rings', dict.catalog.rings],
                    ['necklaces', dict.catalog.necklaces],
                    ['earrings', dict.catalog.earrings],
                    ['collars', dict.catalog.collars],
                  ] as const
                ).map(([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`pb-1.5 border-b whitespace-nowrap shrink-0 transition-colors ${
                      activeCategory === cat
                        ? 'text-[#C9A96E] border-[#C9A96E]'
                        : 'text-[#A69F95] border-transparent hover:text-[#F5EFE6]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Clean 3-Column Product Gallery (editorial, spacious, max 4 elements per card) */}
              {filteredProducts.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#A69F95] border border-[#F5EFE6]/10 rounded-lg bg-[#131317]">
                  No jewelry pieces match the current filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredProducts.map((p) => {
                    const price = computeJewelryPrice(
                      p,
                      {
                        purity: p.defaultPurity,
                        color: p.defaultColor,
                        finish: p.defaultFinish,
                        gemstone: p.defaultGemstone,
                        size: '',
                        engravingText: '',
                      },
                      goldRate,
                      currency
                    );

                    return (
                      <article
                        key={p.id}
                        className="group bg-[#131317] border border-[#F5EFE6]/10 rounded-lg overflow-hidden flex flex-col hover:border-[#C9A96E]/45 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => selectProductForAtelier(p, true)}
                          className="relative aspect-[4/3] overflow-hidden bg-[#0A0A0C] text-left"
                        >
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                          />
                        </button>
                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#A69F95]">
                              <span>{p.sku}</span>
                              <span>{p.weightGrams}g · {p.defaultPurity}</span>
                            </div>
                            <h3 className="font-serif-display text-2xl text-[#F5EFE6]">
                              {p.localizedNames?.[locale] || p.name}
                            </h3>
                          </div>
                          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#F5EFE6]/10">
                            <span className="font-mono tabular-nums text-base text-[#F5EFE6]">
                              {formatMoney(price.displayTotal, currency, locale)}
                            </span>
                            <button
                              type="button"
                              onClick={() => selectProductForAtelier(p, true)}
                              className="text-xs text-[#C9A96E] hover:text-[#DCC08C] transition-colors whitespace-nowrap"
                            >
                              {dict.catalog.inspect3d}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Craftsmanship Story Section */}
            <section className="border-t border-[#F5EFE6]/10 bg-[#0D0D10]">
              <div className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                <div className="lg:col-span-6">
                  <img
                    src={STOREFRONT_ASSETS.craftsmanshipAtelierImg}
                    alt="Master goldsmith crafting satin gold ring at the AGHIGH atelier"
                    className="w-full aspect-[16/10] object-cover rounded-lg border border-[#F5EFE6]/10"
                  />
                </div>
                <div className="lg:col-span-6 space-y-6">
                  <h2 className="font-serif-display text-4xl md:text-5xl text-[#F5EFE6] leading-tight">
                    {dict.craft.title}
                  </h2>
                  <p className="text-sm text-[#A69F95] leading-relaxed">
                    {dict.craft.body}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-4 border-t border-[#F5EFE6]/10">
                    <div>
                      <div className="text-[11px] text-[#A69F95] mb-1">{dict.craft.detail1Label}</div>
                      <div className="text-xs font-mono text-[#C9A96E]">{dict.craft.detail1Val}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#A69F95] mb-1">{dict.craft.detail2Label}</div>
                      <div className="text-xs font-mono text-[#C9A96E]">{dict.craft.detail2Val}</div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#A69F95] mb-1">{dict.craft.detail3Label}</div>
                      <div className="text-xs font-mono text-[#C9A96E]">{dict.craft.detail3Val}</div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {route === 'atelier' && (
          <ProductDetailAtelier
            products={products}
            product={selectedProduct}
            onSelectProduct={(p) => selectProductForAtelier(p, false)}
            config={config}
            onChangeConfig={setConfig}
            lighting={lighting}
            onLightingChange={setLighting}
            goldRate={goldRate}
            currency={currency}
            locale={locale}
            dict={dict}
            user={user}
            onSignIn={handleSignIn}
            onAddToBag={handleAddToBag}
          />
        )}

        {route === 'tryon' && (
          <ARTryOnView
            products={products}
            selectedProduct={selectedProduct}
            onSelectProduct={(p) => selectProductForAtelier(p, false)}
            goldColor={config.color}
            finish={config.finish}
            gemstone={config.gemstone}
          />
        )}

        {route === 'studio' && <AIStudioView user={user} onSignIn={handleSignIn} />}

        {route === 'admin' && (
          <AdminSuite
            user={user}
            workspaceToken={workspaceToken}
            onSignIn={handleSignIn}
            products={products}
            collections={collections}
            goldRate={goldRate}
            isFirestoreBacked={isFirestoreBacked}
            onRefreshCatalog={loadCatalog}
          />
        )}
      </main>

      {/* Clean Editorial Footer with Locale, Currency & Auth Utility Controls */}
      <footer className="border-t border-[#F5EFE6]/10 bg-[#0A0A0C] px-6 py-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="font-serif-display text-2xl tracking-[0.18em] text-[#F5EFE6]">
              AGHIGH
            </div>
            <p className="text-[11px] text-[#A69F95]">
              Pricing uses {goldRate.sourceLabel.toLowerCase()} (${goldRate.usdPerGram24k}/g 24K).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            {/* Language Switcher */}
            <div className="flex items-center gap-1 border border-[#F5EFE6]/12 rounded p-1 bg-[#131317]">
              {(['en', 'fa', 'de', 'ar'] as LocaleCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  className={`px-2 py-1 rounded transition-colors ${
                    locale === code
                      ? 'bg-[#C9A96E] text-[#0A0A0C] font-medium'
                      : 'text-[#A69F95] hover:text-[#F5EFE6]'
                  }`}
                >
                  {DICTIONARIES[code].langName}
                </button>
              ))}
            </div>

            {/* Currency Switcher */}
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="bg-[#131317] border border-[#F5EFE6]/12 rounded px-3 py-1.5 text-xs font-mono text-[#F5EFE6]"
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="AED">AED</option>
            </select>

            {/* Auth Account Utility */}
            {user ? (
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-mono text-[#A69F95] max-w-[180px] truncate">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#F5EFE6]/15 text-[#A69F95] hover:text-[#F5EFE6]"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <GoogleSignInButton onClick={handleSignIn} label="Sign in" />
            )}
          </div>
        </div>
      </footer>

      <CartDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        items={cart}
        onUpdateQty={(key, delta) =>
          setCart((prev) =>
            prev
              .map((i) => (i.key === key ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i))
              .filter((i) => i.quantity > 0)
          )
        }
        onRemove={(key) => setCart((prev) => prev.filter((i) => i.key !== key))}
        onClear={() => setCart([])}
        currency={currency}
        locale={locale}
        goldRate={goldRate}
        dict={dict}
        user={user}
        onSignIn={handleSignIn}
      />

      <ConciergeDrawer
        locale={locale}
        dict={dict}
        products={products}
        goldRate={goldRate}
      />
    </div>
  );
}
