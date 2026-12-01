import Link from "next/link";
import { site, footerPolicies } from "@/lib/site";
import { Logo } from "@/components/Logo";
import { DoomDivider } from "@/components/doom/DoomDivider";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer mt-10 border-t border-line bg-mist">
      {/* DOOM theme extras (hidden unless SiteChrome adds .doom-chrome) */}
      <span className="chrome-smoke" aria-hidden />
      <div className="footer-doom-divider">
        <DoomDivider className="mx-auto max-w-6xl px-5" />
      </div>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Logo className="site-logo" />
        </div>

        <div>
          <h4 className="eyebrow text-navy">Information</h4>
          <ul className="mt-4 space-y-2.5 text-sm">
            {footerPolicies.map((p) => (
              <li key={p.href}>
                <Link
                  href={p.href}
                  className="text-ink/70 transition-colors hover:text-royal"
                >
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="eyebrow text-navy">Get in touch</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-ink/70">
            {site.contact.email && (
              <li>
                <a
                  href={`mailto:${site.contact.email}`}
                  className="transition-colors hover:text-royal"
                >
                  {site.contact.email}
                </a>
              </li>
            )}
            {site.contact.phone && (
              <li>
                <a
                  href={`tel:${site.contact.phoneE164}`}
                  className="transition-colors hover:text-royal"
                >
                  {site.contact.phoneDisplay}
                </a>
              </li>
            )}
            {site.contact.instagram && (
              <li>
                <a
                  href={site.contact.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-royal"
                >
                  Instagram
                </a>
              </li>
            )}
            {site.contact.address && (
              <li>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(
                    site.contact.address
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-royal"
                >
                  {site.contact.address}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-ink/50 sm:flex-row">
          <p>
            © {year} {site.name}. All rights reserved.
          </p>
          <p>Free pan-India shipping on every order.</p>
        </div>
      </div>
    </footer>
  );
}
