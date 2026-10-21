import type { Metadata } from "next";

// The page itself is a client component, so its metadata lives here.
// Kept out of search results — it's personal to each shopper.
export const metadata: Metadata = {
  title: "Your Cart",
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
