export type LocaleCode = 'en' | 'fa' | 'de' | 'ar';
export type CurrencyCode = 'USD' | 'EUR' | 'AED';
export type GoldPurity = '18K' | '21K' | '22K' | 'PT950';
export type GoldColor = 'yellow' | 'rose' | 'white' | 'platinum';
export type SurfaceFinish = 'mirror' | 'satin' | 'brushed' | 'matte' | 'engraved' | 'hammered';
export type GemstoneType = 'diamond' | 'aghigh' | 'sapphire' | 'emerald' | 'onyx';
export type JewelryCategory = 'bangles' | 'rings' | 'necklaces' | 'earrings' | 'collars';
export type ProductModelType = 'bangle' | 'ring' | 'necklace' | 'earrings' | 'collar' | 'band';
export type LightingPreset = 'obsidian' | 'champagne' | 'gallery' | 'rim';

export type FeatureStatus =
  | 'NOT_IMPLEMENTED'
  | 'IN_DEVELOPMENT'
  | 'IMPLEMENTED'
  | 'AWAITING_CREDENTIALS'
  | 'AWAITING_EXTERNAL_SERVICE'
  | 'BLOCKED'
  | 'FAILED_TEST'
  | 'VERIFIED_IN_DEVELOPMENT'
  | 'VERIFIED_IN_STAGING'
  | 'VERIFIED_IN_PRODUCTION';

export interface Product {
  id: string;
  sku: string;
  name: string;
  localizedNames?: Partial<Record<LocaleCode, string>>;
  description: string;
  localizedDescriptions?: Partial<Record<LocaleCode, string>>;
  category: JewelryCategory;
  collectionId: string;
  modelType: ProductModelType;
  modelUrl?: string;
  imageUrl: string;
  weightGrams: number;
  dimensions: string;
  defaultPurity: GoldPurity;
  defaultColor: GoldColor;
  defaultFinish: SurfaceFinish;
  defaultGemstone: GemstoneType;
  manufacturingMethod: string;
  manufacturingFeeUsd: number;
  designFeeUsd: number;
  gemstonePriceUsd: number;
  stock: number;
  status: 'draft' | 'published' | 'archived';
  isSeeded?: boolean;
  tags?: string[];
  updatedAt?: string;
}

export interface JewelryCollection {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  status: 'draft' | 'published' | 'archived';
  sortOrder: number;
  isSeeded?: boolean;
}

export interface GoldRateSetting {
  usdPerGram24k: number;
  sourceLabel: string;
  exchangeRates: Record<CurrencyCode, number>;
  taxRatePercent: number;
  updatedBy: string;
  updatedAt: string;
}

export interface JewelryConfig {
  purity: GoldPurity;
  color: GoldColor;
  finish: SurfaceFinish;
  gemstone: GemstoneType;
  size: string;
  engravingText: string;
}

export interface PriceBreakdown {
  metalCostUsd: number;
  purityFactor: number;
  manufacturingFeeUsd: number;
  designFeeUsd: number;
  gemstonePriceUsd: number;
  finishSurchargeUsd: number;
  subtotalUsd: number;
  taxUsd: number;
  totalUsd: number;
  displayTotal: number;
  currency: CurrencyCode;
  rateSource: string;
  rateUpdatedAt: string;
}

export const PURITY_FACTORS: Record<GoldPurity, number> = {
  '18K': 0.75,
  '21K': 0.875,
  '22K': 0.9167,
  PT950: 1.08,
};

export const GEMSTONE_SURCHARGES: Record<GemstoneType, number> = {
  diamond: 1450,
  aghigh: 420,
  sapphire: 980,
  emerald: 1220,
  onyx: 280,
};

export const FINISH_SURCHARGES: Record<SurfaceFinish, number> = {
  mirror: 0,
  satin: 110,
  brushed: 95,
  matte: 85,
  engraved: 360,
  hammered: 240,
};

export function computeJewelryPrice(
  product: Product,
  config: JewelryConfig,
  rate: GoldRateSetting,
  currency: CurrencyCode
): PriceBreakdown {
  const purityFactor = PURITY_FACTORS[config.purity];
  const metalCostUsd = product.weightGrams * purityFactor * rate.usdPerGram24k;
  const gemstonePriceUsd = GEMSTONE_SURCHARGES[config.gemstone] ?? product.gemstonePriceUsd;
  const finishSurchargeUsd = FINISH_SURCHARGES[config.finish] ?? 0;
  const engravingFee = config.engravingText.trim().length > 0 ? 140 : 0;
  const subtotalUsd =
    metalCostUsd +
    product.manufacturingFeeUsd +
    product.designFeeUsd +
    gemstonePriceUsd +
    finishSurchargeUsd +
    engravingFee;
  const taxUsd = subtotalUsd * (rate.taxRatePercent / 100);
  const totalUsd = subtotalUsd + taxUsd;
  const fx = rate.exchangeRates[currency] ?? 1;

  return {
    metalCostUsd,
    purityFactor,
    manufacturingFeeUsd: product.manufacturingFeeUsd,
    designFeeUsd: product.designFeeUsd,
    gemstonePriceUsd,
    finishSurchargeUsd: finishSurchargeUsd + engravingFee,
    subtotalUsd,
    taxUsd,
    totalUsd,
    displayTotal: totalUsd * fx,
    currency,
    rateSource: rate.sourceLabel,
    rateUpdatedAt: rate.updatedAt,
  };
}

export function formatMoney(amount: number, currency: CurrencyCode, locale: LocaleCode): string {
  const intlLocale = locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-AE' : locale === 'de' ? 'de-DE' : 'en-US';
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface CartItem {
  key: string;
  product: Product;
  config: JewelryConfig;
  unitPriceUsd: number;
  quantity: number;
}

export interface ReviewRecord {
  id: string;
  ownerId: string;
  productId: string;
  rating: number;
  comment: string;
  authorName: string;
  createdAt?: string;
}

export interface SavedConfigurationRecord {
  id: string;
  ownerId: string;
  productId: string;
  productName?: string;
  purity: GoldPurity;
  color: GoldColor;
  finish: SurfaceFinish;
  gemstone: GemstoneType;
  ringSize?: string;
  engravingText?: string;
  computedPriceUsd: number;
  createdAt?: string;
}

export interface OrderRecord {
  id: string;
  ownerId: string;
  orderNumber: string;
  status: 'pending_payment' | 'confirmed' | 'crafting' | 'shipped' | 'cancelled';
  currency: CurrencyCode;
  totalAmount: number;
  paymentMode: 'awaiting_gateway' | 'sandbox_pending';
  customerEmail?: string;
  shippingCity?: string;
  itemsSummary?: string;
  idempotencyKey?: string;
  createdAt?: string;
}

export interface DesignBriefRecord {
  id: string;
  ownerId: string;
  title: string;
  prompt: string;
  summary: string;
  assetStage: 'ai_concept_brief' | '3d_visualization' | 'cad_review_required';
  createdAt?: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  folder: string;
  kind: 'image' | 'gif' | 'video' | 'model3d';
  uploadedBy: string;
  uploadedAt: string;
  storageProvider: 'local_disk_dev';
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  action: string;
  targetId?: string;
  detail: string;
  createdAt?: string;
}
