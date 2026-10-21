import { site } from "@/lib/site";
import { cloudinaryUrl } from "@/lib/cloudinaryUrl";
import type { ProductView } from "@/lib/products";

// Helpers for search engines and link previews (WhatsApp, Instagram,
// Facebook, X, Google).

// Full https URL for a site path, e.g. "/shop" -> "https://nailsinsanity.com/shop".
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${site.url}${path.startsWith("/") ? path : `/${path}`}`;
}

// Turn free text (e.g. a product description with line breaks) into a single
// meta-description line of at most `max` characters, cut on a word boundary.
export function metaDescription(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 60 ? cut.slice(0, lastSpace) : cut).replace(/[,.;:\s]+$/, "")}…`;
}

// A product/collection photo sized for link previews (1200×630, the size
// WhatsApp/Facebook/X expect). Cloudinary crops it around the subject.
// Forced to JPEG: some preview crawlers (WhatsApp, Facebook) don't handle the
// WebP/AVIF that Cloudinary's f_auto may pick.
export function socialImage(src: string): string {
  return absoluteUrl(cloudinaryUrl(src, 1200, 1200 / 630).replace("/upload/f_auto,", "/upload/f_jpg,"));
}

// Square version, used in Google's product rich results.
export function squareImage(src: string): string {
  return absoluteUrl(cloudinaryUrl(src, 1200, 1));
}

// Default description for a product page when the owner hasn't written one.
export function productMetaDescription(p: ProductView): string {
  const base = p.description?.trim()
    ? p.description
    : `${p.name} — hand-painted, reusable press-on nails. 24 nails in every set.`;
  return metaDescription(`${base} Free pan-India shipping.`);
}

// schema.org Product data so Google can show price and stock in results.
export function productJsonLd(p: ProductView) {
  const url = absoluteUrl(`/product/${p.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: metaDescription(p.description || `${p.name} — hand-painted press-on nails.`, 500),
    image: p.images.slice(0, 6).map(squareImage),
    sku: p.id,
    url,
    brand: { "@type": "Brand", name: site.name },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: site.currency.code,
      price: p.price,
      availability:
        p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: site.name },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: 0,
          currency: site.currency.code,
        },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 7, maxValue: 14, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: 3, maxValue: 7, unitCode: "DAY" },
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "IN",
        returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
      },
    },
  };
}

// schema.org breadcrumb trail, e.g. Home › Shop › Pearl Shine.
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}

// Business + website data for the homepage (brand name, logo, socials, and a
// search box Google can show under the site in results).
export function siteJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: site.name,
      url: site.url,
      logo: absoluteUrl("/logo.png"),
      email: site.contact.email,
      telephone: site.contact.phoneE164,
      sameAs: [site.contact.instagram],
      address: {
        "@type": "PostalAddress",
        streetAddress: "BE-15-B Hari Nagar",
        addressLocality: "New Delhi",
        postalCode: "110064",
        addressCountry: "IN",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: site.name,
      url: site.url,
      potentialAction: {
        "@type": "SearchAction",
        target: `${site.url}/shop?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

const DEFAULT_SOCIAL_IMAGE = absoluteUrl("/opengraph-image");

// Full metadata for a page: title, description, canonical URL and link
// previews. (Next.js replaces — rather than merges — a page's `openGraph`
// with the layout's, so every page needs the complete set.)
export function pageMetadata(opts: {
  title?: string;
  description?: string;
  path: string;
  images?: string[]; // absolute URLs; omit to use the site's default preview
  type?: "website" | "article";
  noIndex?: boolean;
}) {
  const description = opts.description ?? site.description;
  const fullTitle = opts.title ? `${opts.title} — ${site.name}` : `${site.name} — ${site.tagline}`;
  // Fall back to the branded default preview (src/app/opengraph-image.tsx).
  // Next.js drops the file-based image when a page sets its own openGraph,
  // so it has to be referenced explicitly here.
  const images = opts.images?.length ? opts.images : [DEFAULT_SOCIAL_IMAGE];
  return {
    ...(opts.title ? { title: opts.title } : {}),
    description,
    alternates: { canonical: opts.path },
    openGraph: {
      type: opts.type ?? "website",
      siteName: site.name,
      locale: "en_IN",
      url: opts.path,
      title: fullTitle,
      description,
      images: images.map((url) => ({ url, width: 1200, height: 630 })),
    },
    twitter: {
      card: "summary_large_image" as const,
      title: fullTitle,
      description,
      images,
    },
    ...(opts.noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}
