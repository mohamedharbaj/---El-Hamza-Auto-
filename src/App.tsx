import { Plus } from 'lucide-react';
import React from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AppProvider, useApp } from './context/AppContext';
import { AdminPage } from './pages/AdminPage';
import { HomePage } from './pages/HomePage';
import { ListingDetailPage } from './pages/ListingDetailPage';
import { ListingsPage } from './pages/ListingsPage';
import { ManageAdPage } from './pages/ManageAdPage';
import { PostAdPage } from './pages/PostAdPage';
import { AboutPage, ContactPage, PrivacyPage, TermsPage } from './pages/StaticPages';

function AppShell() {
  const { path, navigate, t } = useApp();
  const pathname = path.split('?')[0] || '/';

  let content: React.ReactNode;
  if (pathname === '/' || pathname === '') {
    content = <HomePage />;
  } else if (pathname === '/cars' || pathname === '/listings') {
    content = <ListingsPage />;
  } else if (pathname.startsWith('/cars/')) {
    const id = pathname.replace('/cars/', '').split('/')[0];
    content = <ListingDetailPage listingId={id} />;
  } else if (pathname === '/post') {
    content = <PostAdPage />;
  } else if (pathname === '/manage') {
    content = <ManageAdPage />;
  } else if (pathname === '/about') {
    content = <AboutPage />;
  } else if (pathname === '/contact') {
    content = <ContactPage />;
  } else if (pathname === '/terms') {
    content = <TermsPage />;
  } else if (pathname === '/privacy') {
    content = <PrivacyPage />;
  } else if (pathname === '/admin') {
    content = <AdminPage />;
  } else {
    content = <HomePage />;
  }

  const showFloatingSellCta = pathname !== '/post' && pathname !== '/admin';

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Navbar />
      <main className="flex-1">{content}</main>
      <Footer />

      {/* Mobile Floating "Sell Your Car" CTA (within 15% sticky cap alongside compact header) */}
      {showFloatingSellCta && (
        <button
          type="button"
          onClick={() => navigate('/post')}
          className="sm:hidden fixed bottom-4 end-4 z-30 h-11 px-4 rounded-full bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary font-extrabold text-sm shadow-lg border border-brand-secondary/15 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">{t.nav.postAd}</span>
        </button>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
