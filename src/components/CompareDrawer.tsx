import {X} from 'lucide-react';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useStore} from '../context/StoreContext';
import {formatBdt} from '../lib/api';

export function CompareDrawer() {
  const {compareList, toggleCompare} = useStore();
  const [open, setOpen] = useState(false);

  if (compareList.length === 0) return null;

  return (
    <>
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-obsidian text-ivory px-5 py-3 shadow-xl flex items-center gap-5 max-w-[95vw]">
        <span className="text-xs whitespace-nowrap tabular-nums">Compare ({compareList.length}/3)</span>
        <div className="hidden sm:flex items-center gap-2">
          {compareList.map((p) => (
            <span key={p.id} className="text-xs text-ivory/80 flex items-center gap-1">
              <span>{p.brandName}</span>
              <button type="button" onClick={() => toggleCompare(p)} className="text-ivory/60 hover:text-ivory cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.1em] bg-gold text-obsidian hover:bg-ivory cursor-pointer whitespace-nowrap"
        >
          Compare Now
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/55 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-4xl bg-ivory border border-line p-6 sm:p-8 max-h-[85vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-line">
              <h2 className="font-serif text-3xl text-obsidian">Frame Comparison</h2>
              <button type="button" onClick={() => setOpen(false)} className="p-1 text-muted hover:text-obsidian cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-line">
                  <th className="py-3 pr-4 text-left text-xs uppercase tracking-wider text-muted w-36">Attribute</th>
                  {compareList.map((p) => (
                    <th key={p.id} className="py-3 px-4 text-left align-top">
                      <img src={p.images[0]?.url} alt={p.title} className="w-40 aspect-[4/3] object-cover bg-sand mb-2" />
                      <p className="text-[11px] uppercase tracking-wider text-muted">{p.brandName}</p>
                      <Link to={`/product/${p.slug}`} onClick={() => setOpen(false)} className="font-medium text-obsidian hover:text-forest">
                        {p.title}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <td className="py-3 text-muted">Price</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="py-3 px-4 tabular-nums font-medium">{formatBdt(p.salePrice ?? p.price)}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 text-muted">Shape</td>
                  {compareList.map((p) => <td key={p.id} className="py-3 px-4">{p.frameShape}</td>)}
                </tr>
                <tr>
                  <td className="py-3 text-muted">Material</td>
                  {compareList.map((p) => <td key={p.id} className="py-3 px-4">{p.frameMaterial}</td>)}
                </tr>
                <tr>
                  <td className="py-3 text-muted">Dimensions</td>
                  {compareList.map((p) => (
                    <td key={p.id} className="py-3 px-4 tabular-nums">{p.lensWidthMm}-{p.bridgeWidthMm}-{p.templeLengthMm} mm</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 text-muted">Polarized</td>
                  {compareList.map((p) => <td key={p.id} className="py-3 px-4">{p.polarized ? 'Yes' : 'No'}</td>)}
                </tr>
                <tr>
                  <td className="py-3 text-muted">Rx Compatible</td>
                  {compareList.map((p) => <td key={p.id} className="py-3 px-4">{p.rxCompatible ? 'Yes' : 'No'}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
