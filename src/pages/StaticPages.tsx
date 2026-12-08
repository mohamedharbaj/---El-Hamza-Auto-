import { Clock, ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import React, { useEffect } from 'react';
import { LOGO_PATH } from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { updateSeoMeta } from '../utils/seo';

const GARAGE_PHONE = (import.meta.env.VITE_GARAGE_PHONE as string) || '+212 600-000000';
const GARAGE_WHATSAPP = (import.meta.env.VITE_GARAGE_WHATSAPP as string) || '212600000000';
const GARAGE_MAPS_URL =
  (import.meta.env.VITE_GARAGE_MAPS_URL as string) || 'https://maps.google.com/?q=Casablanca,Morocco';

export function AboutPage() {
  const { t, navigate } = useApp();

  useEffect(() => {
    updateSeoMeta({
      title: `${t.staticPages.aboutTitle} | ${t.brandName}`,
      description: t.staticPages.aboutBody,
    });
  }, [t]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="bg-card rounded-2xl border border-hairline p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-4">
          <img
            src={LOGO_PATH}
            alt="El Hamza Auto"
            className="w-16 h-16 rounded-full object-cover"
          />
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
            {t.staticPages.aboutTitle}
          </h1>
        </div>

        <p className="text-base text-ink-muted leading-relaxed">
          {t.staticPages.aboutBody}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-hairline">
          <div className="p-4 rounded-xl bg-muted">
            <div className="text-sm font-bold text-ink">{t.hero.trust1}</div>
          </div>
          <div className="p-4 rounded-xl bg-muted">
            <div className="text-sm font-bold text-ink">{t.hero.trust2}</div>
          </div>
          <div className="p-4 rounded-xl bg-muted">
            <div className="text-sm font-bold text-ink">{t.hero.trust3}</div>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('/post')}
            className="min-h-[46px] px-6 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-brand-secondary font-bold text-sm cursor-pointer"
          >
            {t.hero.postCta}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { t } = useApp();

  useEffect(() => {
    updateSeoMeta({
      title: `${t.staticPages.contactTitle} | ${t.brandName}`,
      description: t.staticPages.contactSubtitle,
    });
  }, [t]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="bg-card rounded-2xl border border-hairline p-6 sm:p-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
            {t.staticPages.contactTitle}
          </h1>
          <p className="text-base text-ink-muted">{t.staticPages.contactSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-brand-primary-hover shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-ink-muted">
                  {t.staticPages.addressLabel}
                </div>
                <div className="text-sm font-semibold text-ink mt-0.5">
                  {t.staticPages.addressValue}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-brand-primary-hover shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-ink-muted">
                  {t.staticPages.phoneLabel}
                </div>
                <a
                  href={`tel:${GARAGE_PHONE.replace(/\s+/g, '')}`}
                  dir="ltr"
                  className="text-sm font-bold text-ink hover:text-brand-primary-hover mt-0.5 inline-block tabular-nums"
                >
                  {GARAGE_PHONE}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-brand-primary-hover shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-ink-muted">
                  {t.staticPages.hoursLabel}
                </div>
                <div className="text-sm font-semibold text-ink mt-0.5">
                  {t.staticPages.hoursValue}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`https://wa.me/${GARAGE_WHATSAPP}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
              <a
                href={GARAGE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-5 rounded-xl bg-brand-secondary text-white font-bold text-sm inline-flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{t.staticPages.openMaps}</span>
              </a>
            </div>
          </div>

          <div className="rounded-2xl bg-muted border border-hairline p-6 flex flex-col items-center justify-center text-center gap-3">
            <img
              src={LOGO_PATH}
              alt="El Hamza Auto Garage"
              className="w-20 h-20 rounded-full object-cover"
            />
            <div className="text-base font-extrabold text-ink">{t.brandName}</div>
            <p className="text-xs text-ink-muted max-w-xs">
              {t.staticPages.addressValue}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  const { lang, t } = useApp();

  useEffect(() => {
    updateSeoMeta({
      title: `${t.staticPages.termsTitle} | ${t.brandName}`,
      description: t.staticPages.termsTitle,
    });
  }, [t]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-card rounded-2xl border border-hairline p-6 sm:p-10 space-y-5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
          {t.staticPages.termsTitle}
        </h1>
        {lang === 'ar' ? (
          <div className="space-y-3 text-sm sm:text-base text-ink-muted leading-relaxed">
            <p>1. منصة الهمزة أوطو هي وسيلة لنشر إعلانات بيع السيارات بالمغرب مجاناً، ولا تتدخل في عمليات البيع أو الفحص الميكانيكي.</p>
            <p>2. يتحمل البائع المسؤولية الكاملة عن صحة المعلومات والصور المنشورة ورقم الهاتف.</p>
            <p>3. كل إعلان كيبقى منشور لمدة 7 أيام فقط، ويمكن تمديده مرة واحدة عبر صفحة إدارة الإعلان.</p>
            <p>4. يمنع نشر إعلانات وهمية أو مكررة (الحد الأقصى 3 إعلانات نشطة لكل رقم هاتف).</p>
          </div>
        ) : lang === 'fr' ? (
          <div className="space-y-3 text-sm sm:text-base text-ink-muted leading-relaxed">
            <p>1. El Hamza Auto est une plateforme gratuite de petites annonces automobiles au Maroc et n’agit pas comme intermédiaire financier.</p>
            <p>2. Le vendeur est seul responsable de l’exactitude des informations, du prix et des photos publiées.</p>
            <p>3. Chaque annonce expire automatiquement après 7 jours (renouvelable une fois via votre code secret).</p>
            <p>4. Les annonces abusives ou en double sont interdites (maximum 3 annonces actives par numéro).</p>
          </div>
        ) : (
          <div className="space-y-3 text-sm sm:text-base text-ink-muted leading-relaxed">
            <p>1. El Hamza Auto is a free Moroccan automotive classifieds platform and does not act as a broker or escrow party.</p>
            <p>2. Sellers are solely responsible for the accuracy of vehicle details, pricing, and uploaded photos.</p>
            <p>3. Every listing remains active for 7 days and may be renewed once via the Manage My Ad page.</p>
            <p>4. Spam, duplicate listings, or misleading prices are strictly prohibited (max 3 active ads per phone number).</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function PrivacyPage() {
  const { lang, t } = useApp();

  useEffect(() => {
    updateSeoMeta({
      title: `${t.staticPages.privacyTitle} | ${t.brandName}`,
      description: t.staticPages.privacyTitle,
    });
  }, [t]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-card rounded-2xl border border-hairline p-6 sm:p-10 space-y-5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
          {t.staticPages.privacyTitle}
        </h1>
        {lang === 'ar' ? (
          <div className="space-y-3 text-sm sm:text-base text-ink-muted leading-relaxed">
            <p>1. لا نطلب من الزوار إنشاء حسابات أو مشاركة البريد الإلكتروني لتصفح أو نشر الإعلانات.</p>
            <p>2. يتم حفظ رقم الهاتف فقط للتواصل مع المشترين وإدارة الإعلان، ويتم إخفاؤه عن محركات السحب الآلي حتى يضغط الزائر على زر الاتصال.</p>
            <p>3. يتم تشفير الكود السري (6 أرقام) ولا يمكن لأي شخص آخر الوصول إليه.</p>
            <p>4. عند انتهاء مدة 7 أيام أو عند حذف الإعلان، يتم حذف البيانات والصور بشكل نهائي.</p>
          </div>
        ) : lang === 'fr' ? (
          <div className="space-y-3 text-sm sm:text-base text-ink-muted leading-relaxed">
            <p>1. Aucun compte utilisateur ni adresse email n’est requis pour publier ou consulter des annonces.</p>
            <p>2. Votre numéro de téléphone est protégé contre le scraping et n’est affiché qu’à la demande des acheteurs.</p>
            <p>3. Votre code secret à 6 chiffres est haché de manière sécurisée dans notre base de données.</p>
            <p>4. Toutes les annonces expirées et leurs photos sont automatiquement supprimées.</p>
          </div>
        ) : (
          <div className="space-y-3 text-sm sm:text-base text-ink-muted leading-relaxed">
            <p>1. No user registration, passwords, or email addresses are required to browse or post listings.</p>
            <p>2. Seller phone numbers are protected from page-source scraping and only revealed on buyer interaction.</p>
            <p>3. Your 6-digit management secret code is securely hashed and never exposed publicly.</p>
            <p>4. Expired listings and their uploaded images are permanently deleted after 7 days.</p>
          </div>
        )}
      </div>
    </div>
  );
}
