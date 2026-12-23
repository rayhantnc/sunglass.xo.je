import {ArrowLeft, ArrowRight, Check, ShieldAlert} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {useNavigate, useSearchParams} from 'react-router-dom';
import {useStore} from '../context/StoreContext';
import {api, formatBdt} from '../lib/api';
import type {LensConfig, Product} from '../types/store';

const STEPS = [
  'Frame',
  'Vision Type',
  'Prescription',
  'Lens Brand',
  'Lens Index',
  'Options',
  'Review',
];

export function PrescriptionPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {bootstrap, addToCart, authToken, showToast} = useStore();

  const [step, setStep] = useState(0);
  const [frames, setFrames] = useState<Product[]>([]);
  const [selectedFrame, setSelectedFrame] = useState<Product | null>(null);
  const [visionTypeSlug, setVisionTypeSlug] = useState(searchParams.get('type') || 'single-vision');
  const [method, setMethod] = useState<'MANUAL' | 'UPLOAD' | 'LATER'>('MANUAL');
  const [lensBrandSlug, setLensBrandSlug] = useState('focus-standard');
  const [lensIndexCode, setLensIndexCode] = useState(searchParams.get('index') || 'idx-156');
  const [optionCodes, setOptionCodes] = useState<string[]>(() => {
    const pre = searchParams.get('coating');
    return pre ? [pre] : ['coat-ar'];
  });

  const [od, setOd] = useState({sph: '0.00', cyl: '0.00', axis: '0', add: '0.00'});
  const [os, setOs] = useState({sph: '0.00', cyl: '0.00', axis: '0', add: '0.00'});
  const [pd, setPd] = useState('63');
  const [fileName, setFileName] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    api
      .products(new URLSearchParams({rxCompatible: 'true', perPage: '24'}))
      .then((res) => {
        setFrames(res.products);
        const preSlug = searchParams.get('product');
        const found = preSlug ? res.products.find((p) => p.slug === preSlug) : res.products[0];
        if (found) {
          setSelectedFrame(found);
          if (preSlug) setStep(1);
        }
      })
      .catch(() => {});
  }, [searchParams]);

  const lensCatalog = bootstrap?.lensCatalog;
  const pricing = useMemo(() => {
    const vt = lensCatalog?.types.find((t) => t.slug === visionTypeSlug);
    const lb = lensCatalog?.brands.find((b) => b.slug === lensBrandSlug);
    const idx = lensCatalog?.options.find((o) => o.category === 'index' && o.code === lensIndexCode);
    const coats = (lensCatalog?.options || []).filter((o) => o.category === 'coating' && optionCodes.includes(o.code));
    const lensPrice = (vt?.basePrice || 0) + (lb?.priceAddon || 0) + (idx?.priceAddon || 0);
    const coatingPrice = coats.reduce((s, c) => s + c.priceAddon, 0);
    const framePrice = selectedFrame ? selectedFrame.salePrice ?? selectedFrame.price : 0;
    const delivery = framePrice + lensPrice + coatingPrice >= (bootstrap?.settings.freeShippingThreshold ?? 15000) ? 0 : (bootstrap?.settings.insideDhakaShipping ?? 80);
    return {vt, lb, idx, coats, framePrice, lensPrice, coatingPrice, delivery, total: framePrice + lensPrice + coatingPrice + delivery};
  }, [lensCatalog, visionTypeSlug, lensBrandSlug, lensIndexCode, optionCodes, selectedFrame, bootstrap?.settings]);

  const toggleOption = (code: string) => {
    setOptionCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const buildConfig = (): LensConfig => ({
    visionTypeSlug,
    visionTypeName: pricing.vt?.name || visionTypeSlug,
    method,
    lensBrandSlug,
    lensBrandName: pricing.lb?.name || lensBrandSlug,
    lensIndexCode,
    lensIndexLabel: pricing.idx?.name || lensIndexCode,
    optionCodes,
    optionNames: pricing.coats.map((c) => c.name),
    od: method === 'MANUAL' ? od : undefined,
    os: method === 'MANUAL' ? os : undefined,
    pd: method === 'MANUAL' ? pd : undefined,
    prescriptionFileName: method === 'UPLOAD' ? fileName || 'pending-private-upload' : undefined,
    notes,
    computedAddonPrice: pricing.lensPrice + pricing.coatingPrice,
  });

  const handleAddConfigured = async () => {
    if (!selectedFrame) return;
    const config = buildConfig();
    if (authToken) {
      try {
        await api.savePrescription({label: `${selectedFrame.brandName} ${config.visionTypeName}`, config}, authToken);
      } catch {
        // non-blocking save to account
      }
    }
    addToCart(selectedFrame, selectedFrame.variants[0] || null, 1, config);
    showToast('Configured eyewear added to bag.');
    navigate('/cart');
  };

  return (
    <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-12">
      <header className="pb-8 border-b border-line max-w-3xl">
        <p className="text-[11px] uppercase tracking-[0.16em] text-forest mb-2">7-Step Optical Configurator</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-obsidian">Prescription Lens Studio</h1>
        <p className="mt-3 text-sm text-muted leading-relaxed">
          Pair any compatible frame with precision prescription lenses. A qualified optical professional verifies every prescription and measurement before fulfillment.
        </p>
      </header>

      {/* Privacy Notice */}
      <div className="mt-6 p-4 bg-sand/60 border border-line flex items-start gap-3 text-xs text-obsidian/85">
        <ShieldAlert className="w-4 h-4 text-forest shrink-0 mt-0.5" />
        <p>
          <strong>Demo Privacy Notice:</strong> Do not enter or upload real patient medical prescriptions in preview/demo mode. In production, prescriptions are stored privately behind strict access controls and never exposed via public URLs.
        </p>
      </div>

      {/* Stepper */}
      <div className="mt-8 flex items-center gap-2 overflow-x-auto pb-2 border-b border-line">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`px-3 py-2 text-xs whitespace-nowrap shrink-0 flex items-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
              idx === step
                ? 'border-forest text-obsidian font-semibold'
                : idx < step
                  ? 'border-gold text-obsidian/80'
                  : 'border-transparent text-muted'
            }`}
          >
            <span className="tabular-nums">{idx + 1}.</span>
            <span>{label}</span>
            {idx < step && <Check className="w-3 h-3 text-forest" />}
          </button>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-8">
          {/* Step 1: Frame */}
          {step === 0 && (
            <div>
              <h2 className="font-serif text-3xl mb-6">Step 1: Select a Frame</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {frames.map((frame) => {
                  const active = selectedFrame?.id === frame.id;
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      onClick={() => setSelectedFrame(frame)}
                      className={`text-left border p-3 transition-colors cursor-pointer ${
                        active ? 'border-forest bg-sand/50' : 'border-line hover:border-obsidian/40'
                      }`}
                    >
                      <img src={frame.images[0]?.url} alt={frame.title} className="w-full aspect-[4/3] object-cover bg-sand mb-3" />
                      <p className="text-[10px] uppercase tracking-wider text-muted">{frame.brandName}</p>
                      <p className="text-sm font-medium text-obsidian">{frame.title}</p>
                      <p className="mt-1 text-sm tabular-nums text-obsidian">{formatBdt(frame.salePrice ?? frame.price)}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 2: Vision Type */}
          {step === 1 && (
            <div>
              <h2 className="font-serif text-3xl mb-6">Step 2: Select Vision Type</h2>
              <div className="space-y-3">
                {(lensCatalog?.types || []).map((t) => (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => setVisionTypeSlug(t.slug)}
                    className={`w-full text-left p-5 border flex items-center justify-between gap-4 cursor-pointer ${
                      visionTypeSlug === t.slug ? 'border-forest bg-sand/50' : 'border-line hover:border-obsidian/40'
                    }`}
                  >
                    <div>
                      <p className="font-serif text-2xl text-obsidian">{t.name}</p>
                      <p className="text-xs text-muted mt-1">{t.description}</p>
                    </div>
                    <span className="text-sm font-medium tabular-nums">+{formatBdt(t.basePrice)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Prescription Method */}
          {step === 2 && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl">Step 3: Prescription Method</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {id: 'MANUAL', label: 'Enter Manually', desc: 'OD / OS power values'},
                  {id: 'UPLOAD', label: 'Upload Later / Demo', desc: 'Attach filename reference'},
                  {id: 'LATER', label: 'Provide Later', desc: 'Send via WhatsApp after order'},
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id as 'MANUAL' | 'UPLOAD' | 'LATER')}
                    className={`p-4 border text-left cursor-pointer ${
                      method === m.id ? 'border-forest bg-sand/50' : 'border-line'
                    }`}
                  >
                    <p className="font-medium text-sm text-obsidian">{m.label}</p>
                    <p className="text-xs text-muted mt-1">{m.desc}</p>
                  </button>
                ))}
              </div>

              {method === 'MANUAL' && (
                <div className="space-y-5 pt-4 border-t border-line">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                          <th className="py-2 pr-3">Eye</th>
                          <th className="py-2 px-2">SPH</th>
                          <th className="py-2 px-2">CYL</th>
                          <th className="py-2 px-2">AXIS</th>
                          <th className="py-2 px-2">ADD</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-line">
                          <td className="py-3 pr-3 font-medium">OD (Right)</td>
                          {(['sph', 'cyl', 'axis', 'add'] as const).map((field) => (
                            <td key={field} className="py-2 px-1">
                              <input
                                type="text"
                                value={od[field]}
                                onChange={(e) => setOd({...od, [field]: e.target.value})}
                                className="w-20 px-2 py-1.5 border border-line bg-ivory text-xs tabular-nums"
                              />
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-3 pr-3 font-medium">OS (Left)</td>
                          {(['sph', 'cyl', 'axis', 'add'] as const).map((field) => (
                            <td key={field} className="py-2 px-1">
                              <input
                                type="text"
                                value={os[field]}
                                onChange={(e) => setOs({...os, [field]: e.target.value})}
                                className="w-20 px-2 py-1.5 border border-line bg-ivory text-xs tabular-nums"
                              />
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div className="max-w-xs">
                    <label className="block text-xs text-muted mb-1">Pupillary Distance (PD mm)</label>
                    <input
                      type="text"
                      value={pd}
                      onChange={(e) => setPd(e.target.value)}
                      placeholder="e.g., 63"
                      className="w-full px-3 py-2 border border-line bg-ivory text-sm tabular-nums"
                    />
                  </div>
                </div>
              )}

              {method === 'UPLOAD' && (
                <div className="p-6 border border-dashed border-line bg-sand/30 space-y-3">
                  <p className="text-sm text-obsidian font-medium">Private Prescription Reference (Demo Mode)</p>
                  <p className="text-xs text-muted">
                    Real file uploads are disabled in preview to protect medical privacy. Enter a placeholder filename below to test the order workflow.
                  </p>
                  <input
                    type="text"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="sample-prescription-demo.pdf"
                    className="w-full max-w-md px-3 py-2 border border-line bg-ivory text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs text-muted mb-1">Optometrist notes (optional)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-line bg-ivory text-sm"
                  placeholder="Optional frame fit or lens preference note"
                />
              </div>
            </div>
          )}

          {/* Step 4: Lens Brand */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-serif text-3xl mb-6">Step 4: Select Lens Brand</h2>
              {(lensCatalog?.brands || []).map((lb) => (
                <button
                  key={lb.slug}
                  type="button"
                  onClick={() => setLensBrandSlug(lb.slug)}
                  className={`w-full text-left p-5 border flex items-center justify-between cursor-pointer ${
                    lensBrandSlug === lb.slug ? 'border-forest bg-sand/50' : 'border-line'
                  }`}
                >
                  <div>
                    <p className="font-serif text-2xl text-obsidian">{lb.name} <span className="text-xs font-sans text-muted">· {lb.origin}</span></p>
                    <p className="text-xs text-muted mt-1">{lb.description}</p>
                  </div>
                  <span className="text-sm font-medium tabular-nums">
                    {lb.priceAddon === 0 ? 'Included' : `+${formatBdt(lb.priceAddon)}`}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Step 5: Lens Index */}
          {step === 4 && (
            <div className="space-y-3">
              <h2 className="font-serif text-3xl mb-6">Step 5: Select Lens Index</h2>
              {(lensCatalog?.options || [])
                .filter((o) => o.category === 'index')
                .map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLensIndexCode(opt.code)}
                    className={`w-full text-left p-4 border flex items-center justify-between cursor-pointer ${
                      lensIndexCode === opt.code ? 'border-forest bg-sand/50' : 'border-line'
                    }`}
                  >
                    <span className="text-sm font-medium text-obsidian">{opt.name}</span>
                    <span className="text-sm tabular-nums">{opt.priceAddon === 0 ? 'Included' : `+${formatBdt(opt.priceAddon)}`}</span>
                  </button>
                ))}
            </div>
          )}

          {/* Step 6: Coatings & Options */}
          {step === 5 && (
            <div className="space-y-3">
              <h2 className="font-serif text-3xl mb-6">Step 6: Lens Coatings & Treatments</h2>
              {(lensCatalog?.options || [])
                .filter((o) => o.category === 'coating')
                .map((opt) => {
                  const selected = optionCodes.includes(opt.code);
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => toggleOption(opt.code)}
                      className={`w-full text-left p-4 border flex items-center justify-between cursor-pointer ${
                        selected ? 'border-forest bg-sand/50' : 'border-line'
                      }`}
                    >
                      <span className="text-sm font-medium text-obsidian">{opt.name}</span>
                      <span className="text-sm tabular-nums">{opt.priceAddon === 0 ? 'Included' : `+${formatBdt(opt.priceAddon)}`}</span>
                    </button>
                  );
                })}
            </div>
          )}

          {/* Step 7: Review */}
          {step === 6 && (
            <div className="space-y-6 border border-line p-6 sm:p-8 bg-ivory">
              <h2 className="font-serif text-3xl text-obsidian">Step 7: Review Your Prescription Order</h2>
              <dl className="divide-y divide-line text-sm">
                <div className="py-3 flex justify-between"><dt className="text-muted">Frame</dt><dd className="font-medium">{selectedFrame?.title || 'None selected'}</dd></div>
                <div className="py-3 flex justify-between"><dt className="text-muted">Vision Type</dt><dd>{pricing.vt?.name}</dd></div>
                <div className="py-3 flex justify-between"><dt className="text-muted">Prescription Method</dt><dd>{method}</dd></div>
                <div className="py-3 flex justify-between"><dt className="text-muted">Lens Brand</dt><dd>{pricing.lb?.name}</dd></div>
                <div className="py-3 flex justify-between"><dt className="text-muted">Lens Index</dt><dd>{pricing.idx?.name}</dd></div>
                <div className="py-3 flex justify-between"><dt className="text-muted">Options</dt><dd className="text-right">{pricing.coats.map((c) => c.name).join(', ') || 'None'}</dd></div>
                {method === 'MANUAL' && (
                  <div className="py-3 flex justify-between">
                    <dt className="text-muted">Power Summary</dt>
                    <dd className="text-right tabular-nums text-xs">OD {od.sph}/{od.cyl}×{od.axis} · OS {os.sph}/{os.cyl}×{os.axis} · PD {pd}</dd>
                  </div>
                )}
              </dl>
              <button
                type="button"
                disabled={!selectedFrame}
                onClick={handleAddConfigured}
                className="w-full py-3.5 text-xs font-medium uppercase tracking-[0.14em] bg-forest text-ivory hover:bg-obsidian transition-colors cursor-pointer disabled:opacity-40"
              >
                Add Custom Glasses to Bag · {formatBdt(pricing.framePrice + pricing.lensPrice + pricing.coatingPrice)}
              </button>
            </div>
          )}

          {/* Step Navigation */}
          <div className="mt-8 flex items-center justify-between pt-6 border-t border-line">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs uppercase tracking-[0.1em] border border-line text-obsidian hover:bg-sand disabled:opacity-35 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
            {step < STEPS.length - 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-xs uppercase tracking-[0.1em] bg-obsidian text-ivory hover:bg-forest cursor-pointer"
              >
                <span>Next Step</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Sticky Live Price Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-28 border border-line p-6 bg-sand">
          <h3 className="font-serif text-2xl text-obsidian pb-4 border-b border-line">Live Estimate</h3>
          {selectedFrame && (
            <div className="py-4 border-b border-line flex gap-3 items-center">
              <img src={selectedFrame.images[0]?.url} alt={selectedFrame.title} className="w-16 h-12 object-cover bg-sand" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-muted">{selectedFrame.brandName}</p>
                <p className="text-sm font-medium">{selectedFrame.title}</p>
              </div>
            </div>
          )}
          <dl className="py-4 space-y-2.5 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Frame Price</dt><dd className="tabular-nums">{formatBdt(pricing.framePrice)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Lens + Brand + Index</dt><dd className="tabular-nums">{formatBdt(pricing.lensPrice)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Coatings & Options</dt><dd className="tabular-nums">{formatBdt(pricing.coatingPrice)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Delivery (Inside Dhaka)</dt><dd className="tabular-nums">{pricing.delivery === 0 ? 'Free' : formatBdt(pricing.delivery)}</dd></div>
          </dl>
          <div className="pt-4 border-t border-line flex justify-between items-baseline">
            <span className="font-medium text-obsidian">Total</span>
            <span className="font-serif text-2xl text-obsidian tabular-nums">{formatBdt(pricing.total)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
