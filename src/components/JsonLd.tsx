// Renders structured data (schema.org JSON-LD) for search engines. It's a
// data block, not executable script. "<" is escaped so product text can
// never close the tag early.
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
