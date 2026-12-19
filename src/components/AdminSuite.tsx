import { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, limit, query } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { ShieldAlert } from 'lucide-react';
import { ADMIN_EMAIL, db } from '../lib/firebase';
import type {
  GoldRateSetting,
  JewelryCollection,
  OrderRecord,
  Product,
  ReviewRecord,
  SavedConfigurationRecord,
} from '../types/jewelry';
import { GoogleSignInButton } from './GoogleSignInButton';
import { AdminCatalogTab } from './admin/AdminCatalogTab';
import { AdminMediaTab } from './admin/AdminMediaTab';
import { AdminIntelligenceTab } from './admin/AdminIntelligenceTab';
import { AdminAnalyticsOrdersTab } from './admin/AdminAnalyticsOrdersTab';
import { AdminWorkspaceTab } from './admin/AdminWorkspaceTab';
import { AdminDocsTab } from './admin/AdminDocsTab';

interface AdminSuiteProps {
  user: User | null;
  workspaceToken: string | null;
  onSignIn: () => void;
  products: Product[];
  collections: JewelryCollection[];
  goldRate: GoldRateSetting;
  isFirestoreBacked: boolean;
  onRefreshCatalog: () => Promise<void>;
}

type AdminTab = 'catalog' | 'media' | 'intelligence' | 'analytics' | 'workspace' | 'docs';

const TABS: { id: AdminTab; label: string }[] = [
  { id: 'catalog', label: 'Catalog & Rates' },
  { id: 'media', label: 'Media Vault' },
  { id: 'intelligence', label: 'AI & Trends' },
  { id: 'analytics', label: 'BI & Orders' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'docs', label: 'Governance Docs' },
];

export function AdminSuite({
  user,
  workspaceToken,
  onSignIn,
  products,
  collections,
  goldRate,
  isFirestoreBacked,
  onRefreshCatalog,
}: AdminSuiteProps) {
  const [tab, setTab] = useState<AdminTab>('catalog');
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [configs, setConfigs] = useState<SavedConfigurationRecord[]>([]);

  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      return;
    }
    const verifyRole = async () => {
      setCheckingRole(true);
      try {
        if (user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
          setIsAdmin(true);
        } else {
          const snap = await getDoc(doc(db, 'admins', user.uid));
          setIsAdmin(snap.exists());
        }
      } catch {
        setIsAdmin(false);
      } finally {
        setCheckingRole(false);
      }
    };
    void verifyRole();
  }, [user]);

  const loadAdminRecords = async () => {
    if (!isAdmin) return;
    try {
      const [ordSnap, revSnap, cfgSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), limit(100))),
        getDocs(query(collection(db, 'reviews'), limit(100))),
        getDocs(query(collection(db, 'configurations'), limit(100))),
      ]);
      setOrders(ordSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })));
      setReviews(revSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReviewRecord, 'id'>) })));
      setConfigs(
        cfgSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedConfigurationRecord, 'id'>) }))
      );
    } catch {
      // Leave arrays intact if offline
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminRecords();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-24 text-center space-y-6">
        <p className="text-xs text-[#C9A96E]">Protected Administration Portal</p>
        <h1 className="font-serif-display text-5xl text-[#F5EFE6]">
          AGHIGH Executive Suite
        </h1>
        <p className="text-sm text-[#A69F95] max-w-md mx-auto leading-relaxed">
          Sign in with your authorized Google account to manage catalog inventory, upload media and GLB assets, inspect BI orders, connect Google Workspace, and review governance documentation.
        </p>
        <div className="flex justify-center pt-2">
          <GoogleSignInButton onClick={onSignIn} label="Sign in with Google Admin Account" />
        </div>
      </section>
    );
  }

  if (checkingRole) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-24 text-center text-sm text-[#A69F95]">
        Verifying role permissions...
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-2xl mx-auto px-6 py-24 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-[#E58D8D] mx-auto" />
        <h1 className="font-serif-display text-4xl text-[#F5EFE6]">Access Restricted</h1>
        <p className="text-sm text-[#A69F95] leading-relaxed">
          Signed in as <span className="font-mono text-[#F5EFE6]">{user.email}</span>. Administrative privileges require the configured owner account or an explicit entry in <span className="font-mono">admins/&#123;uid&#125;</span> enforced by Firestore security rules.
        </p>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#F5EFE6]/10 pb-6">
        <div>
          <p className="text-xs text-[#C9A96E] mb-1">Enterprise Operations · Verified Admin</p>
          <h1 className="font-serif-display text-4xl md:text-5xl text-[#F5EFE6]">
            Admin Command Suite
          </h1>
        </div>
        <div className="text-xs font-mono text-[#A69F95]">{user.email}</div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#F5EFE6]/10">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs rounded whitespace-nowrap shrink-0 transition-colors ${
              tab === t.id
                ? 'bg-[#C9A96E] text-[#0A0A0C] font-medium'
                : 'bg-[#131317] text-[#A69F95] border border-[#F5EFE6]/10 hover:text-[#F5EFE6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'catalog' && (
        <AdminCatalogTab
          products={products}
          collections={collections}
          goldRate={goldRate}
          isFirestoreBacked={isFirestoreBacked}
          adminUid={user.uid}
          adminEmail={user.email || ADMIN_EMAIL}
          onRefresh={onRefreshCatalog}
        />
      )}

      {tab === 'media' && <AdminMediaTab uploaderEmail={user.email || ADMIN_EMAIL} />}

      {tab === 'intelligence' && (
        <AdminIntelligenceTab products={products} reviews={reviews} adminUid={user.uid} />
      )}

      {tab === 'analytics' && (
        <AdminAnalyticsOrdersTab
          products={products}
          orders={orders}
          reviews={reviews}
          configs={configs}
          onRefresh={loadAdminRecords}
        />
      )}

      {tab === 'workspace' && (
        <AdminWorkspaceTab
          workspaceToken={workspaceToken}
          onReconnect={onSignIn}
          products={products}
        />
      )}

      {tab === 'docs' && <AdminDocsTab />}
    </section>
  );
}
