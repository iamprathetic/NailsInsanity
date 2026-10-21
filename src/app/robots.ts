import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

// /robots.txt — lets search engines crawl the shop, keeps them out of private
// or personal pages, and points them at the sitemap.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/cart", "/checkout", "/order/"],
      },
    ],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
