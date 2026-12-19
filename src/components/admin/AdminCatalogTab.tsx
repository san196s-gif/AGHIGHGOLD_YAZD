import { useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { Database, Plus, Save, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { INITIAL_COLLECTIONS, INITIAL_GOLD_RATE, INITIAL_PRODUCTS } from '../../data/seedCatalog';
import type {
  GoldColor,
  GoldPurity,
  GoldRateSetting,
  JewelryCategory,
  JewelryCollection,
  Product,
  ProductModelType,
  SurfaceFinish,
} from '../../types/jewelry';
import { ConfirmModal } from '../ConfirmModal';

interface AdminCatalogTabProps {
  products: Product[];
  collections: JewelryCollection[];
  goldRate: GoldRateSetting;
  isFirestoreBacked: boolean;
  adminUid: string;
  adminEmail: string;
  onRefresh: () => Promise<void>;
}

export function AdminCatalogTab({
  products,
  collections,
  goldRate,
  isFirestoreBacked,
  adminUid,
  adminEmail,
  onRefresh,
}: AdminCatalogTabProps) {
  const [rateDraft, setRateDraft] = useState(String(goldRate.usdPerGram24k));
  const [eurRate, setEurRate] = useState(String(goldRate.exchangeRates.EUR));
  const [aedRate, setAedRate] = useState(String(goldRate.exchangeRates.AED));
  const [taxRate, setTaxRate] = useState(String(goldRate.taxRatePercent));
  const [sourceLabel, setSourceLabel] = useState(goldRate.sourceLabel);

  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newCategory, setNewCategory] = useState<JewelryCategory>('rings');
  const [newModelType, setNewModelType] = useState<ProductModelType>('ring');
  const [newWeight, setNewWeight] = useState('12.5');
  const [newStock, setNewStock] = useState('5');
  const [newModelUrl, setNewModelUrl] = useState('');
  const [newImageUrl, setNewImageUrl] = useState(INITIAL_PRODUCTS[0].imageUrl);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const writeAudit = async (action: string, detail: string, targetId?: string) => {
    try {
      await addDoc(collection(db, 'auditLogs'), {
        actorUid: adminUid,
        action: action.slice(0, 120),
        targetId: targetId || '',
        detail: detail.slice(0, 500),
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking audit log attempt
    }
  };

  const handleSeedStarterCatalog = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      for (const col of INITIAL_COLLECTIONS) {
        await setDoc(doc(db, 'collections', col.id), {
          name: col.name,
          slug: col.slug,
          description: col.description,
          imageUrl: col.imageUrl,
          status: col.status,
          sortOrder: col.sortOrder,
          isSeeded: true,
        });
      }
      for (const p of INITIAL_PRODUCTS) {
        await setDoc(doc(db, 'products', p.id), {
          sku: p.sku,
          name: p.name,
          localizedNames: p.localizedNames ?? {},
          description: p.description,
          category: p.category,
          collectionId: p.collectionId,
          modelType: p.modelType,
          modelUrl: p.modelUrl || '',
          imageUrl: p.imageUrl,
          weightGrams: p.weightGrams,
          dimensions: p.dimensions,
          defaultPurity: p.defaultPurity,
          defaultColor: p.defaultColor,
          defaultFinish: p.defaultFinish,
          defaultGemstone: p.defaultGemstone,
          manufacturingMethod: p.manufacturingMethod,
          manufacturingFeeUsd: p.manufacturingFeeUsd,
          designFeeUsd: p.designFeeUsd,
          gemstonePriceUsd: p.gemstonePriceUsd,
          stock: p.stock,
          status: p.status,
          isSeeded: true,
          tags: p.tags ?? [],
          updatedAt: new Date().toISOString(),
        });
      }
      await setDoc(doc(db, 'settings', 'goldRate'), {
        ...INITIAL_GOLD_RATE,
        updatedBy: adminEmail,
        updatedAt: new Date().toISOString(),
      });
      await writeAudit('seed_catalog', `Persisted ${INITIAL_PRODUCTS.length} starter products and ${INITIAL_COLLECTIONS.length} collections.`);
      await onRefresh();
      setMessage('Starter catalog and reference gold rate saved to Firestore.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'products/collections/settings');
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Seed failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const rateNum = Number(rateDraft);
      const eurNum = Number(eurRate);
      const aedNum = Number(aedRate);
      const taxNum = Number(taxRate);
      if (!Number.isFinite(rateNum) || rateNum <= 0) {
        throw new Error('24K gold rate must be a positive number.');
      }
      await setDoc(doc(db, 'settings', 'goldRate'), {
        usdPerGram24k: rateNum,
        sourceLabel: sourceLabel.trim().slice(0, 120) || 'Admin-Managed Reference Rate',
        exchangeRates: {
          USD: 1,
          EUR: Number.isFinite(eurNum) && eurNum > 0 ? eurNum : 0.92,
          AED: Number.isFinite(aedNum) && aedNum > 0 ? aedNum : 3.6725,
        },
        taxRatePercent: Number.isFinite(taxNum) && taxNum >= 0 ? taxNum : 8,
        updatedBy: adminEmail,
        updatedAt: new Date().toISOString(),
      });
      await writeAudit('update_gold_rate', `Updated 24K reference rate to $${rateNum}/g`, 'goldRate');
      await onRefresh();
      setMessage('Gold reference rate and FX settings saved to Firestore.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'settings/goldRate');
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Rate update failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newSku.trim()) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const id = `prod-${newSku.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
      const payload = {
        sku: newSku.trim().toUpperCase().slice(0, 64),
        name: newName.trim().slice(0, 160),
        description: 'Fine gold creation managed via AGHIGH Admin Suite.',
        category: newCategory,
        collectionId: collections[0]?.id || 'col-obsidian-heritage',
        modelType: newModelType,
        modelUrl: newModelUrl.trim(),
        imageUrl: newImageUrl.trim() || INITIAL_PRODUCTS[0].imageUrl,
        weightGrams: Math.max(0.5, Number(newWeight) || 10),
        dimensions: 'Custom specification',
        defaultPurity: '18K' as GoldPurity,
        defaultColor: 'yellow' as GoldColor,
        defaultFinish: 'satin' as SurfaceFinish,
        defaultGemstone: 'diamond',
        manufacturingMethod: 'Precision casting',
        manufacturingFeeUsd: 420,
        designFeeUsd: 210,
        gemstonePriceUsd: 980,
        stock: Math.max(0, Math.floor(Number(newStock) || 1)),
        status: 'published',
        isSeeded: false,
        tags: [newCategory, newModelType],
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'products', id), payload);
      await writeAudit('create_product', `Created SKU ${payload.sku} (${payload.name})`, id);
      setNewName('');
      setNewSku('');
      setNewModelUrl('');
      await onRefresh();
      setMessage(`Product ${payload.sku} persisted to Firestore.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'products');
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Product creation failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError(null);
    try {
      await deleteDoc(doc(db, 'products', deleteTarget.id));
      await writeAudit('delete_product', `Deleted ${deleteTarget.sku}`, deleteTarget.id);
      setDeleteTarget(null);
      await onRefresh();
      setMessage(`Deleted ${deleteTarget.sku} from Firestore.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `products/${deleteTarget.id}`);
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Delete failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-lg bg-[#131317] border border-[#F5EFE6]/10">
        <div>
          <h3 className="font-serif-display text-2xl text-[#F5EFE6]">
            Catalog Source: {isFirestoreBacked ? 'Live Firestore Database' : 'Seed Preview (Not yet persisted)'}
          </h3>
          <p className="text-xs text-[#A69F95] mt-1">
            {isFirestoreBacked
              ? `Reading ${products.length} products and ${collections.length} collections from Firestore.`
              : 'Click below to explicitly persist the 6 starter products, 3 collections, and reference gold rate into Firestore.'}
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleSeedStarterCatalog}
          className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C] disabled:opacity-50 transition-colors"
        >
          <Database className="w-3.5 h-3.5" />
          <span>Seed Starter Catalog to Firestore</span>
        </button>
      </div>

      {message && <p className="text-xs text-[#C9A96E]">{message}</p>}
      {error && <p className="text-xs text-[#E58D8D] break-words">{error}</p>}

      {/* Reference Gold Rate & FX Settings */}
      <form
        onSubmit={handleSaveRate}
        className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-serif-display text-2xl text-[#F5EFE6]">
            Reference Gold Rate & Currency Settings
          </h3>
          <span className="text-[10px] font-mono text-[#A69F95]">settings/goldRate</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] text-[#A69F95] mb-1">24K USD / gram</label>
            <input
              type="number"
              step="0.01"
              value={rateDraft}
              onChange={(e) => setRateDraft(e.target.value)}
              className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs font-mono text-[#F5EFE6]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#A69F95] mb-1">EUR FX Multiplier</label>
            <input
              type="number"
              step="0.001"
              value={eurRate}
              onChange={(e) => setEurRate(e.target.value)}
              className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs font-mono text-[#F5EFE6]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#A69F95] mb-1">AED FX Multiplier</label>
            <input
              type="number"
              step="0.001"
              value={aedRate}
              onChange={(e) => setAedRate(e.target.value)}
              className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs font-mono text-[#F5EFE6]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#A69F95] mb-1">Tax %</label>
            <input
              type="number"
              step="0.1"
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
              className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs font-mono text-[#F5EFE6]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#A69F95] mb-1">Rate Source Label</label>
            <input
              type="text"
              value={sourceLabel}
              onChange={(e) => setSourceLabel(e.target.value)}
              className="w-full bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded border border-[#C9A96E]/60 text-[#F5EFE6] hover:bg-[#C9A96E]/15 transition-colors"
        >
          <Save className="w-3.5 h-3.5 text-[#C9A96E]" />
          <span>Save Rate Settings</span>
        </button>
      </form>

      {/* Add New Product */}
      <form
        onSubmit={handleCreateProduct}
        className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6 space-y-4"
      >
        <h3 className="font-serif-display text-2xl text-[#F5EFE6]">Add Catalog Piece</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            placeholder="Product Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
            className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
          />
          <input
            type="text"
            placeholder="SKU (e.g. AGH-RNG-009)"
            value={newSku}
            onChange={(e) => setNewSku(e.target.value)}
            required
            className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs font-mono text-[#F5EFE6]"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as JewelryCategory)}
            className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
          >
            <option value="bangles">Bangles</option>
            <option value="rings">Rings</option>
            <option value="necklaces">Necklaces</option>
            <option value="earrings">Earrings</option>
            <option value="collars">Collars</option>
          </select>
          <select
            value={newModelType}
            onChange={(e) => setNewModelType(e.target.value as ProductModelType)}
            className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
          >
            <option value="bangle">3D: Bangle</option>
            <option value="ring">3D: Ring</option>
            <option value="necklace">3D: Necklace</option>
            <option value="earrings">3D: Earrings</option>
            <option value="collar">3D: Collar</option>
            <option value="band">3D: Band</option>
          </select>
          <input
            type="number"
            step="0.1"
            placeholder="Weight (grams)"
            value={newWeight}
            onChange={(e) => setNewWeight(e.target.value)}
            className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs font-mono text-[#F5EFE6]"
          />
          <input
            type="number"
            placeholder="Stock"
            value={newStock}
            onChange={(e) => setNewStock(e.target.value)}
            className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs font-mono text-[#F5EFE6]"
          />
          <input
            type="text"
            placeholder="Image URL (or /api/media/file/...)"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
          />
          <input
            type="text"
            placeholder="Optional GLB/GLTF model URL"
            value={newModelUrl}
            onChange={(e) => setNewModelUrl(e.target.value)}
            className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-3 py-2 text-xs text-[#F5EFE6]"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded bg-[#C9A96E] text-[#0A0A0C] hover:bg-[#DCC08C] disabled:opacity-50 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Publish Product</span>
        </button>
      </form>

      {/* Product Inventory Table */}
      <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#F5EFE6]/10 text-[11px] text-[#A69F95]">
              <th className="py-3 px-4">Piece</th>
              <th className="py-3 px-4">SKU</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4 text-right">Weight</th>
              <th className="py-3 px-4 text-right">Stock</th>
              <th className="py-3 px-4">Source</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="text-xs divide-y divide-[#F5EFE6]/8">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-[#1B1B21]/60">
                <td className="py-3 px-4 flex items-center gap-3">
                  <img src={p.imageUrl} alt={p.name} className="w-9 h-9 object-cover rounded shrink-0" />
                  <span className="text-[#F5EFE6] font-medium">{p.name}</span>
                </td>
                <td className="py-3 px-4 font-mono text-[#C9A96E]">{p.sku}</td>
                <td className="py-3 px-4 capitalize text-[#A69F95]">{p.category}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-[#F5EFE6]">{p.weightGrams}g</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-[#F5EFE6]">{p.stock}</td>
                <td className="py-3 px-4 font-mono text-[10px] text-[#A69F95]">
                  {isFirestoreBacked ? (p.isSeeded ? 'Firestore (Seeded)' : 'Firestore') : 'Preview'}
                </td>
                <td className="py-3 px-4 text-right">
                  {isFirestoreBacked && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(p)}
                      className="text-[#A69F95] hover:text-[#E58D8D]"
                      aria-label={`Delete ${p.sku}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Product"
        description={`Permanently remove ${deleteTarget?.name} (${deleteTarget?.sku}) from Firestore?`}
        confirmLabel="Delete Product"
        destructive
        busy={busy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
