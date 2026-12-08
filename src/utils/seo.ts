interface SeoMetaOptions {
  title: string;
  description: string;
  image?: string;
}

export function updateSeoMeta({ title, description, image }: SeoMetaOptions): void {
  document.title = title;

  setMetaTag('name', 'description', description);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);

  if (image) {
    const absoluteImage = image.startsWith('http')
      ? image
      : `${window.location.origin}${image.startsWith('/') ? '' : '/'}${image}`;
    setMetaTag('property', 'og:image', absoluteImage);
  }
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}
