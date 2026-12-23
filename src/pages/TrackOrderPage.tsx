import {useState} from 'react';
import type {FormEvent} from 'react';
import {api, formatBdt} from '../lib/api';

export function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    orderNumber: string;
    status: string;
    shipmentStatus: string;
    courier: string;
    trackingNumber: string | null;
    grandTotal: number;
    hasPrescription: boolean;
    itemCount: number;
    division: string;
    district: string;
  } | null>(null);

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await api.trackOrder(orderNumber.trim(), phone.trim());
      setResult(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to locate order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-16">
      <h1 className="font-serif text-4xl sm:text-5xl text-obsidian">Track Your Order</h1>
      <p className="mt-3 text-sm text-muted">
        Enter the order number from your confirmation receipt and the phone number used at checkout.
      </p>

      <form onSubmit={handleTrack} className="mt-8 space-y-4 border border-line p-6 sm:p-8 bg-sand">
        <div>
          <label className="block text-xs text-muted mb-1">Order Number</label>
          <input required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="FO-2026-1001" className="w-full px-3.5 py-2.5 border border-line bg-ivory text-sm" />
        </div>
        <div>
          <label className="block text-xs text-muted mb-1">Phone Number</label>
          <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" className="w-full px-3.5 py-2.5 border border-line bg-ivory text-sm" />
        </div>
        <button type="submit" disabled={loading} className="px-7 py-3 bg-obsidian text-ivory text-xs uppercase tracking-[0.12em] hover:bg-forest cursor-pointer">
          {loading ? 'Checking…' : 'Track Order'}
        </button>
        {error && <p className="text-xs text-red-700">{error}</p>}
      </form>

      {result && (
        <div className="mt-8 border border-line p-6 bg-ivory space-y-3 text-sm">
          <div className="flex justify-between pb-3 border-b border-line">
            <span className="font-serif text-2xl">{result.orderNumber}</span>
            <span className="text-xs uppercase tracking-wider text-forest font-semibold self-center">{result.status}</span>
          </div>
          <div className="flex justify-between"><span className="text-muted">Shipment Status</span><span>{result.shipmentStatus}</span></div>
          <div className="flex justify-between"><span className="text-muted">Courier</span><span>{result.courier}</span></div>
          <div className="flex justify-between"><span className="text-muted">Tracking Number</span><span className="tabular-nums">{result.trackingNumber || 'Pending assignment'}</span></div>
          <div className="flex justify-between"><span className="text-muted">Destination</span><span>{result.district}, {result.division}</span></div>
          <div className="flex justify-between"><span className="text-muted">Items</span><span className="tabular-nums">{result.itemCount}</span></div>
          <div className="flex justify-between pt-3 border-t border-line font-medium"><span>Total</span><span className="tabular-nums">{formatBdt(result.grandTotal)}</span></div>
        </div>
      )}
    </div>
  );
}
