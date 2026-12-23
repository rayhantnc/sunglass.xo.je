import {Mail, MapPin, Phone} from 'lucide-react';
import {Link} from 'react-router-dom';
import {useStore} from '../context/StoreContext';

const DEFAULT_WHATSAPP = '+8801733808686';

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="w-9 h-9 rounded-lg border border-line bg-white hover:border-forest hover:bg-forest text-obsidian/75 hover:text-ivory flex items-center justify-center transition-colors"
    >
      {children}
    </a>
  );
}

export function Footer() {
  const {bootstrap, language} = useStore();
  const rawPhone = bootstrap?.settings.whatsapp || DEFAULT_WHATSAPP;
  const phoneDigits = rawPhone.replace(/\D/g, '') || '8801733808686';
  const displayPhone = rawPhone.startsWith('+') ? rawPhone : `+${phoneDigits}`;
  const supportEmail = bootstrap?.settings.supportEmail || 'concierge@focusopticsbd.com';
  const domain = bootstrap?.settings.domain || 'focusopticsbd.com';

  return (
    <footer className="bg-white text-obsidian border-t border-line">
      <div className="max-w-[1380px] mx-auto px-6 sm:px-8 pt-14 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12">
          {/* Column 1: Showroom & Contact */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-[15px] font-semibold text-obsidian mb-4">
              {language === 'bn' ? 'শোরুম ও যোগাযোগ' : 'Showroom & Contact'}
            </h3>
            <div className="flex items-start gap-2.5 text-[13.5px] text-muted leading-relaxed">
              <MapPin className="w-4 h-4 text-forest shrink-0 mt-1" strokeWidth={1.8} />
              <span>Dhaka, Bangladesh</span>
            </div>
            <div className="flex items-center gap-2.5 text-[13.5px] text-muted">
              <Phone className="w-4 h-4 text-forest shrink-0" strokeWidth={1.8} />
              <a
                href={`tel:${displayPhone}`}
                className="hover:text-forest transition-colors tabular-nums"
              >
                {displayPhone}
              </a>
            </div>
            <div className="flex items-center gap-2.5 text-[13.5px] text-muted">
              <Mail className="w-4 h-4 text-forest shrink-0" strokeWidth={1.8} />
              <a
                href={`mailto:${supportEmail}`}
                className="hover:text-forest transition-colors break-all"
              >
                {supportEmail}
              </a>
            </div>
            <p className="pt-1 text-[13.5px]">
              <a
                href={`https://wa.me/${phoneDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-forest hover:text-gold-dark transition-colors tabular-nums"
              >
                WhatsApp: {displayPhone}
              </a>
            </p>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="text-[15px] font-semibold text-obsidian mb-4">
              {language === 'bn' ? 'কুইক লিংক' : 'Quick Links'}
            </h3>
            <ul className="space-y-2.5 text-[13.5px] text-muted">
              <li>
                <Link to="/" className="hover:text-forest transition-colors">
                  {language === 'bn' ? 'হোম' : 'Home'}
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-forest transition-colors">
                  {language === 'bn' ? 'অর্ডার ট্র্যাক' : 'Track Order'}
                </Link>
              </li>
              <li>
                <Link to="/guides" className="hover:text-forest transition-colors">
                  {language === 'bn' ? 'অথেনটিসিটি ও ওয়ারেন্টি' : 'Authenticity & Warranty'}
                </Link>
              </li>
              <li>
                <Link to="/brands" className="hover:text-forest transition-colors">
                  {language === 'bn' ? 'সব ব্র্যান্ড' : 'All Brands'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Policies (2-column sub-grid) */}
          <div className="lg:col-span-3">
            <h3 className="text-[15px] font-semibold text-obsidian mb-4">
              {language === 'bn' ? 'পলিসিসমূহ' : 'Policies'}
            </h3>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13.5px] text-muted">
              <Link to="/guides" className="hover:text-forest transition-colors">
                Privacy Policy
              </Link>
              <Link to="/guides" className="hover:text-forest transition-colors">
                Delivery
              </Link>
              <Link to="/guides" className="hover:text-forest transition-colors">
                EMI Policy
              </Link>
              <Link to="/guides" className="hover:text-forest transition-colors">
                Pre-Order
              </Link>
              <Link to="/guides" className="hover:text-forest transition-colors">
                Warranty
              </Link>
              <Link to="/guides" className="hover:text-forest transition-colors">
                Refund
              </Link>
              <Link to="/guides" className="hover:text-forest transition-colors">
                Exchange
              </Link>
              <Link to="/guides" className="hover:text-forest transition-colors">
                Return
              </Link>
            </div>
          </div>

          {/* Column 4: Payment & Social */}
          <div className="lg:col-span-3">
            <h3 className="text-[15px] font-semibold text-obsidian mb-4">
              {language === 'bn' ? 'পেমেন্ট ও সোশ্যাল' : 'Payment & Social'}
            </h3>
            <p className="text-[13.5px] text-muted leading-relaxed">
              Pay with Cash on Delivery after inspection, or via bKash and Nagad.
            </p>
            <p className="mt-3 text-[13px] font-medium text-obsidian/80">
              bKash <span className="text-muted mx-1">·</span> Nagad{' '}
              <span className="text-muted mx-1">·</span> Cash on Delivery
            </p>

            <div className="mt-5 flex items-center gap-2.5">
              <SocialLink href="https://facebook.com" label="Facebook">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-current">
                  <path d="M13.5 9H16V6h-2.5C11.57 6 10 7.57 10 9.5V11H8v3h2v7h3v-7h2.5l.5-3H13V9.5c0-.28.22-.5.5-.5z" />
                </svg>
              </SocialLink>
              <SocialLink href="https://youtube.com" label="YouTube">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-current">
                  <path d="M21.58 7.19a2.51 2.51 0 00-1.77-1.77C18.25 5 12 5 12 5s-6.25 0-7.81.42a2.51 2.51 0 00-1.77 1.77C2 8.75 2 12 2 12s0 3.25.42 4.81a2.51 2.51 0 001.77 1.77C5.75 19 12 19 12 19s6.25 0 7.81-.42a2.51 2.51 0 001.77-1.77C22 15.25 22 12 22 12s0-3.25-.42-4.81zM10 15V9l5.2 3L10 15z" />
                </svg>
              </SocialLink>
              <SocialLink href="https://instagram.com" label="Instagram">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="w-4 h-4 fill-none stroke-current"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.8" className="fill-current stroke-none" />
                </svg>
              </SocialLink>
              <SocialLink href="https://x.com" label="X">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="w-3.5 h-3.5 fill-current">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </SocialLink>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Tagline Bar */}
        <div className="pt-6 border-t border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12.5px] text-muted">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/Focusopticsbd-3_c0316f03.webp"
              alt="Focus Optics BD mark"
              className="h-7 w-7 object-contain mix-blend-multiply shrink-0"
            />
            <p>
              © {new Date().getFullYear()} {domain}. All Rights Reserved.
            </p>
          </div>
          <p className="text-muted/90">
            See the World in Style – Premium Sunglasses for Every Look.
          </p>
        </div>
      </div>
    </footer>
  );
}
