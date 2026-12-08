import { Menu, Plus, X } from 'lucide-react';
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Language } from '../types/listing';

export const LOGO_PATH = '/assets/aistudio/CutoutPro_1796701872850_11c9086c.png';

export function Navbar() {
  const { lang, setLang, t, path, navigate } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentPathname = path.split('?')[0];

  const navItems = [
    { label: t.nav.home, href: '/' },
    { label: t.nav.cars, href: '/cars' },
    { label: t.nav.manage, href: '/manage' },
    { label: t.nav.contact, href: '/contact' },
  ];

  const handleLinkClick = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    navigate(href);
  };

  return (
    <header className="sticky top-0 z-40 bg-brand-secondary text-white border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand Logo & Wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-brand-primary rounded-lg"
        >
          <img
            src={LOGO_PATH}
            alt="El Hamza Auto"
            className="w-9 h-9 md:w-10 md:h-10 rounded-full object-cover shrink-0"
          />
          <span className="text-base md:text-lg font-bold tracking-tight text-white">
            {t.brandName}
          </span>
        </a>

        {/* Zone 2: Primary Nav Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-white/80">
          {navItems.map((item) => {
            const isActive =
              item.href === '/'
                ? currentPathname === '/'
                : currentPathname.startsWith(item.href);
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  isActive
                    ? 'text-brand-primary border-brand-primary'
                    : 'border-transparent hover:text-white hover:border-white/30'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Language Switcher + Primary Action CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Language"
            className="flex items-center bg-brand-secondary-surface rounded-lg p-0.5 border border-white/10"
          >
            {(['ar', 'fr', 'en'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`min-h-[34px] px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === code
                    ? 'bg-brand-primary text-brand-secondary'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {code === 'ar' ? 'عربي' : code.toUpperCase()}
              </button>
            ))}
          </div>

          <a
            href="/post"
            onClick={(e) => handleLinkClick(e, '/post')}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary text-sm font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t.nav.postAd}</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-brand-secondary-surface border-t border-white/10 px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.href === '/'
                ? currentPathname === '/'
                : currentPathname.startsWith(item.href);
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                className={`flex items-center min-h-[44px] px-3 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-brand-primary/15 text-brand-primary'
                    : 'text-white/85 hover:bg-white/5'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <a
            href="/about"
            onClick={(e) => handleLinkClick(e, '/about')}
            className="flex items-center min-h-[44px] px-3 rounded-xl text-sm font-medium text-white/85 hover:bg-white/5"
          >
            {t.nav.about}
          </a>
          <a
            href="/post"
            onClick={(e) => handleLinkClick(e, '/post')}
            className="flex items-center justify-center gap-2 min-h-[44px] mt-2 px-4 rounded-xl bg-brand-primary text-brand-secondary font-bold text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{t.nav.postAd}</span>
          </a>
        </div>
      )}
    </header>
  );
}
