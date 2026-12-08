import React from 'react';
import { useApp } from '../context/AppContext';
import { LOGO_PATH } from './Navbar';

export function Footer() {
  const { t, navigate } = useApp();

  const go = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    navigate(to);
  };

  return (
    <footer className="bg-brand-secondary text-white border-t border-white/10 mt-16 pb-20 sm:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10">
        {/* Brand Column */}
        <div className="space-y-4">
          <a
            href="/"
            onClick={(e) => go(e, '/')}
            className="inline-flex items-center gap-3"
          >
            <img
              src={LOGO_PATH}
              alt="El Hamza Auto"
              className="w-12 h-12 rounded-full object-cover"
            />
            <div>
              <div className="text-lg font-bold text-white">{t.brandName}</div>
              <div className="text-xs text-brand-primary font-medium">{t.brandSub}</div>
            </div>
          </a>
          <p className="text-sm text-white/70 leading-relaxed max-w-xs">
            {t.footer.tagline}
          </p>
        </div>

        {/* Navigation Column */}
        <div>
          <h3 className="text-sm font-bold text-white mb-4">{t.footer.linksTitle}</h3>
          <ul className="space-y-2.5 text-sm text-white/75">
            <li>
              <a href="/cars" onClick={(e) => go(e, '/cars')} className="hover:text-brand-primary transition-colors">
                {t.nav.cars}
              </a>
            </li>
            <li>
              <a href="/post" onClick={(e) => go(e, '/post')} className="hover:text-brand-primary transition-colors">
                {t.nav.postAd}
              </a>
            </li>
            <li>
              <a href="/manage" onClick={(e) => go(e, '/manage')} className="hover:text-brand-primary transition-colors">
                {t.nav.manage}
              </a>
            </li>
            <li>
              <a href="/about" onClick={(e) => go(e, '/about')} className="hover:text-brand-primary transition-colors">
                {t.nav.about}
              </a>
            </li>
          </ul>
        </div>

        {/* Legal & Contact Column */}
        <div>
          <h3 className="text-sm font-bold text-white mb-4">{t.footer.legalTitle}</h3>
          <ul className="space-y-2.5 text-sm text-white/75">
            <li>
              <a href="/contact" onClick={(e) => go(e, '/contact')} className="hover:text-brand-primary transition-colors">
                {t.nav.contact}
              </a>
            </li>
            <li>
              <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-brand-primary transition-colors">
                {t.footer.terms}
              </a>
            </li>
            <li>
              <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="hover:text-brand-primary transition-colors">
                {t.footer.privacy}
              </a>
            </li>
            <li>
              <a href="/admin" onClick={(e) => go(e, '/admin')} className="hover:text-brand-primary transition-colors text-white/50">
                {t.footer.admin}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/55">
          <span>
            © {new Date().getFullYear()} {t.brandName} · {t.footer.rights}
          </span>
          <span>casablanca · rabat · marrakech · tanger · agadir</span>
        </div>
      </div>
    </footer>
  );
}
