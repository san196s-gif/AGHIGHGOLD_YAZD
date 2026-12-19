import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import type { OrderRecord, Product, ReviewRecord, SavedConfigurationRecord } from '../../types/jewelry';

interface AdminAnalyticsOrdersTabProps {
  products: Product[];
  orders: OrderRecord[];
  reviews: ReviewRecord[];
  configs: SavedConfigurationRecord[];
  onRefresh: () => Promise<void>;
}

const CHART_COLORS = ['#C9A96E', '#9E2A2B', '#6B7A8F', '#4F6D5E', '#A69F95'];

export function AdminAnalyticsOrdersTab({
  products,
  orders,
  reviews,
  configs,
  onRefresh,
}: AdminAnalyticsOrdersTabProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inventoryByCategory = Object.entries(
    products.reduce<Record<string, number>>((acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + p.stock;
      return acc;
    }, {})
  ).map(([category, stock]) => ({ category, stock }));

  const ordersByStatus = Object.entries(
    orders.reduce<Record<string, number>>((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {})
  ).map(([status, count]) => ({ status, count }));

  const handleStatusChange = async (order: OrderRecord, status: OrderRecord['status']) => {
    setUpdatingId(order.id);
    setError(null);
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        ownerId: order.ownerId,
        orderNumber: order.orderNumber,
        status,
        currency: order.currency,
        totalAmount: order.totalAmount,
        paymentMode: order.paymentMode,
      });
      await onRefresh();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
      } catch (wrapped) {
        setError(wrapped instanceof Error ? wrapped.message : 'Status update failed.');
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const exportCsv = () => {
    const header = ['OrderNumber', 'Status', 'Currency', 'TotalAmount', 'PaymentMode', 'City', 'Items'];
    const rows = orders.map((o) => [
      o.orderNumber,
      o.status,
      o.currency,
      String(o.totalAmount),
      o.paymentMode,
      `"${(o.shippingCity || '').replace(/"/g, '""')}"`,
      `"${(o.itemsSummary || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aghigh-orders-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasActivityData = orders.length > 0 || reviews.length > 0 || configs.length > 0;

  return (
    <div className="space-y-8">
      {/* Real Firestore KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Orders Recorded', value: orders.length },
          { label: 'Saved 3D Configs', value: configs.length },
          { label: 'Published Reviews', value: reviews.length },
          { label: 'Active SKUs', value: products.length },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-5 rounded-lg bg-[#131317] border border-[#F5EFE6]/10 space-y-1"
          >
            <div className="text-xs text-[#A69F95]">{kpi.label}</div>
            <div className="font-mono tabular-nums text-3xl text-[#F5EFE6]">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6 space-y-4">
          <h3 className="font-serif-display text-2xl text-[#F5EFE6]">Stock by Category</h3>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inventoryByCategory}>
                <CartesianGrid stroke="rgba(245,239,230,0.08)" vertical={false} />
                <XAxis dataKey="category" stroke="#A69F95" fontSize={11} />
                <YAxis stroke="#A69F95" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#131317',
                    border: '1px solid rgba(201,169,110,0.35)',
                    color: '#F5EFE6',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="stock" fill="#C9A96E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg p-6 space-y-4">
          <h3 className="font-serif-display text-2xl text-[#F5EFE6]">Orders by Status</h3>
          {!hasActivityData || orders.length === 0 ? (
            <div className="h-[260px] flex items-center justify-center text-xs text-[#A69F95] text-center px-4">
              No verified data available for the selected period.
            </div>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={ordersByStatus}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={4}
                  >
                    {ordersByStatus.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#131317',
                      border: '1px solid rgba(201,169,110,0.35)',
                      color: '#F5EFE6',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-[#131317] border border-[#F5EFE6]/10 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F5EFE6]/10">
          <h3 className="font-serif-display text-2xl text-[#F5EFE6]">Firestore Orders</h3>
          <button
            type="button"
            disabled={orders.length === 0}
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border border-[#F5EFE6]/15 text-[#F5EFE6] hover:border-[#C9A96E] disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
        {error && <p className="px-5 pt-3 text-xs text-[#E58D8D]">{error}</p>}
        {orders.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#A69F95]">
            No verified data available for the selected period.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#F5EFE6]/10 text-[11px] text-[#A69F95]">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Payment Mode</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-[#F5EFE6]/8">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 px-4 font-mono text-[#C9A96E]">{o.orderNumber}</td>
                    <td className="py-3 px-4 text-[#A69F95] max-w-[260px] truncate">{o.itemsSummary || '—'}</td>
                    <td className="py-3 px-4 text-[#F5EFE6]">{o.shippingCity || '—'}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#F5EFE6]">
                      {o.totalAmount} {o.currency}
                    </td>
                    <td className="py-3 px-4 font-mono text-[10px] text-[#A69F95]">{o.paymentMode}</td>
                    <td className="py-3 px-4">
                      <select
                        disabled={updatingId === o.id}
                        value={o.status}
                        onChange={(e) => handleStatusChange(o, e.target.value as OrderRecord['status'])}
                        className="bg-[#0A0A0C] border border-[#F5EFE6]/15 rounded px-2 py-1 text-[11px] text-[#F5EFE6]"
                      >
                        <option value="pending_payment">pending_payment</option>
                        <option value="confirmed">confirmed</option>
                        <option value="crafting">crafting</option>
                        <option value="shipped">shipped</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
