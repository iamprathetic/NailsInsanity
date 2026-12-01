"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { nav } from "@/lib/site";
import { useCart } from "@/components/CartProvider";
import { Logo } from "@/components/Logo";
import { MiniCartDrawer } from "@/components/MiniCartDrawer";
import { SearchOverlay } from "@/components/SearchOverlay";

// Order: Home, Shop, Collections, Contact.
const home = nav.find((n) => n.label === "Home")!;
const shop = nav.find((n) => n.label === "Shop")!;
const contact = nav.find((n) => n.label === "Contact")!;

export function Nav() {
  const pathname = usePathname();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [collections, setCollections] = useState<
    { id: string; name: string; slug: string }[]
  >([]);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [mobileCollectionsOpen, setMobileCollectionsOpen] = useState(false);
  const collectionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadCollections() {
      try {
        const res = await fetch("/api/collections");
        if (!res.ok) return;
        const data = await res.json();
        setCollections(data);
      } catch {
        // Ignore network errors
      }
    }

    loadCollections();
  }, []);

  // Close the desktop Collections dropdown when clicking/tapping outside it.
  // Only listen while it's open, so it never interferes with opening.
  useEffect(() => {
    if (!collectionsOpen) return;
    function onDocClick(e: MouseEvent) {
      if (
        collectionsRef.current &&
        !collectionsRef.current.contains(e.target as Node)
      ) {
        setCollectionsOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [collectionsOpen]);

  // Skip opening the mini drawer if already on the full cart page.
  function handleCartClick() {
    if (pathname.startsWith("/cart")) return;
    setCartOpen(true);
  }

  function desktopLink(item: { label: string; href: string }) {
    const active =
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`text-sm tracking-wide transition-colors hover:text-royal ${
          active ? "text-navy font-semibold" : "text-ink/70"
        }`}
      >
        {item.label}
      </Link>
    );
  }

  return (
    <header className="site-header sticky top-0 z-50 border-b border-line bg-white/90 backdrop-blur-md">
      {/* DOOM theme smoke (hidden unless SiteChrome adds .doom-chrome) */}
      <span className="chrome-smoke" aria-hidden />
      <div className="site-bar mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Logo className="site-logo" />

        <nav className="hidden items-center gap-9 md:flex">
          {desktopLink(home)}
          {desktopLink(shop)}

          {/* Collections (click/tap to toggle — works on touch) */}
          <div className="relative" ref={collectionsRef}>
            <button
              type="button"
              onClick={() => setCollectionsOpen((v) => !v)}
              aria-expanded={collectionsOpen}
              className="flex items-center gap-1 text-sm tracking-wide text-ink/70 transition-colors hover:text-royal"
            >
              Collections
              <svg
                className={`h-4 w-4 transition-transform ${
                  collectionsOpen ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  d="M6 9l6 6 6-6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {collectionsOpen && (
              <div className="site-dropdown absolute left-0 mt-3 max-h-[70vh] w-60 overflow-y-auto rounded-2xl border border-line bg-white py-1 shadow-xl">
                <Link
                  href="/best-sellers"
                  onClick={() => setCollectionsOpen(false)}
                  className="block border-b border-line px-5 py-2.5 text-sm font-medium text-navy hover:bg-mist"
                >
                  Best sellers
                </Link>
                {collections.map((collection) => (
                  <Link
                    key={collection.id}
                    href={`/collection/${collection.slug}`}
                    onClick={() => setCollectionsOpen(false)}
                    className="block px-5 py-2.5 text-sm text-ink hover:bg-mist"
                  >
                    {collection.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {desktopLink(contact)}

          <SearchLink onClick={() => setSearchOpen(true)} />

          <CartLink count={count} onClick={handleCartClick} />
        </nav>

        {/* Mobile controls */}
        <div className="flex items-center gap-4 md:hidden">
          <SearchLink onClick={() => setSearchOpen(true)} />
          <CartLink count={count} onClick={handleCartClick} />
          <button
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
            className="text-navy"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d={open ? "M6 6l12 12M6 18L18 6" : "M4 7h16M4 12h16M4 17h16"}
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav className="site-menu max-h-[80vh] overflow-y-auto border-t border-line bg-white md:hidden">
          <Link
            href={home.href}
            onClick={() => setOpen(false)}
            className="block px-5 py-3 text-sm text-ink/80 hover:bg-mist"
          >
            {home.label}
          </Link>
          <Link
            href={shop.href}
            onClick={() => setOpen(false)}
            className="block px-5 py-3 text-sm text-ink/80 hover:bg-mist"
          >
            {shop.label}
          </Link>

          <div className="border-t border-line">
            <button
              type="button"
              onClick={() => setMobileCollectionsOpen((v) => !v)}
              aria-expanded={mobileCollectionsOpen}
              className="flex w-full items-center justify-between px-5 py-3 text-sm text-ink/80 hover:bg-mist"
            >
              Collections
              <svg
                className={`h-4 w-4 transition-transform ${
                  mobileCollectionsOpen ? "rotate-180" : ""
                }`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  d="M6 9l6 6 6-6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            {mobileCollectionsOpen && (
              <>
                <Link
                  href="/best-sellers"
                  onClick={() => setOpen(false)}
                  className="block bg-mist/40 px-8 py-3 text-sm font-medium text-navy hover:bg-mist"
                >
                  Best sellers
                </Link>
                {collections.map((collection) => (
                  <Link
                    key={collection.id}
                    href={`/collection/${collection.slug}`}
                    onClick={() => setOpen(false)}
                    className="block bg-mist/40 px-8 py-3 text-sm text-ink/70 hover:bg-mist"
                  >
                    {collection.name}
                  </Link>
                ))}
              </>
            )}
          </div>

          <Link
            href={contact.href}
            onClick={() => setOpen(false)}
            className="block border-t border-line px-5 py-3 text-sm text-ink/80 hover:bg-mist"
          >
            {contact.label}
          </Link>
        </nav>
      )}

      <MiniCartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}

function SearchLink({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Search"
      className="inline-flex items-center text-navy hover:text-royal"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
        <path
          d="M21 21l-4.3-4.3"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

function CartLink({
  count,
  onClick,
}: {
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Cart, ${count} items`}
      className="relative inline-flex items-center text-navy hover:text-royal"
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M6 7h12l-1 12H7L6 7zm3 0a3 3 0 0 1 6 0"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {count > 0 && (
        <span className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-royal px-1 text-[10px] font-semibold text-white">
          {count}
        </span>
      )}
    </button>
  );
}
