import { jsonLdString } from "@/lib/seo";

/** Renders schema.org structured data. Only pass facts that are visible on the page. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />;
}
