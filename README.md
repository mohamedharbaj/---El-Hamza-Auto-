# El Hamza Auto (الهمزة أوطو)

A fast, mobile-first Moroccan car classifieds marketplace built with **React + Vite + TypeScript + Tailwind CSS**, backed by **Supabase (Free Tier)** for PostgreSQL and image storage.

- **Default language**: Arabic (`RTL`) with Darija-friendly wording + instant **French** and **English** (`LTR`) switcher.
- **No user accounts**: Visitors browse, post, edit, renew, and delete ads using a Moroccan phone number (`06`/`07`) and a 6-digit secret code.
- **7-day auto-expiry**: Listings stay active for 7 days (renewable once) so sold cars never clutter the marketplace.
- **Browser-side image compression**: Photos are resized to max `1200px` and converted to `WebP` before upload.
- **Anti-spam & anti-scraping**: Max 3 active ads per phone number, rate limiting, honeypot field, and on-demand phone reveal via Postgres RPC.

---

## 1. Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

> **Note:** Without Supabase environment variables configured, the app automatically runs in **local preview mode** (using `localStorage` and demo Moroccan listings) so you can test every feature immediately.

---

## 2. Set Up Supabase (100% Free Tier)

1. Go to [supabase.com](https://supabase.com) and create a new free project (choose **EU West** such as Frankfurt or Paris for lowest latency to Morocco).
2. Open **SQL Editor** in your Supabase dashboard, paste the entire contents of `schema.sql`, and click **Run**.
   - This creates:
     - `listings`, `listing_contacts` (protected from bulk scraping), `listing_secrets` (bcrypt-hashed 6-digit codes), `reports`, and `app_settings`
     - All Row Level Security (RLS) policies and indexes
     - `SECURITY DEFINER` RPC functions for creating, revealing contacts, managing, and moderating ads
     - The public `car-images` Storage bucket (3 MB per file, WebP/JPEG/PNG)
3. Go to **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / public key** → `VITE_SUPABASE_ANON_KEY`
4. Set your Admin Password:
   - Visit `/admin` in your deployed app to set your admin password on first launch (locks automatically once saved), **or** run in Supabase SQL Editor:
     ```sql
     insert into public.app_settings (key, value)
     values ('admin_password_hash', crypt('YOUR_STRONG_PASSWORD', gen_salt('bf')))
     on conflict (key) do update set value = excluded.value;
     ```

---

## 3. Automatic 7-Day Expiry Cleanup

`schema.sql` includes `public.cleanup_expired_listings()` which deletes expired ads (`expires_at <= now()`) and returns the deleted image URLs.

- **Manual cleanup**: Click **"Delete Expired Ads"** inside `/admin` (cleans both database rows and Storage images).
- **Scheduled cleanup (`pg_cron`)**: In Supabase **Database → Extensions**, enable `pg_cron`, then run:
  ```sql
  select cron.schedule(
    'elhamza-cleanup-expired-ads',
    '0 3 * * *',
    $$select public.cleanup_expired_listings();$$
  );
  ```

---

## 4. Customizing Brand Colors & Garage Info

- **Colors**: Edit the CSS variables at the top of `src/index.css` (`--brand-primary`, `--brand-secondary`, `--brand-accent`).
- **Garage Info**: Set `VITE_GARAGE_PHONE`, `VITE_GARAGE_WHATSAPP`, and `VITE_GARAGE_MAPS_URL` in your `.env` / hosting environment variables.

---

## 5. Deploy for Free (Cloudflare Pages or Vercel)

### Option A: Cloudflare Pages
1. Push this repository to GitHub.
2. In Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Configure:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Add environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, plus optional `VITE_GARAGE_*`).
5. `public/_redirects` is already included so all SPA routes (`/cars/:id`, `/post`, `/manage`, `/admin`) work seamlessly.

### Option B: Vercel
1. Push this repository to GitHub and import it at [vercel.com/new](https://vercel.com/new).
2. Add the same `VITE_*` environment variables in Project Settings.
3. `vercel.json` is already included for SPA routing. Deploy!
