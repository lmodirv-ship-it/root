import { Helmet } from "react-helmet-async";

interface SEOProps {
  title: string;
  description?: string;
  image?: string;
  canonical?: string;
  type?: "website" | "product" | "article";
  jsonLd?: Record<string, any> | Record<string, any>[];
  noindex?: boolean;
}

const SITE_NAME = "SOUK-HN";
const SITE_URL = "https://souk-hn.lovable.app";
const DEFAULT_IMAGE =
  "https://storage.googleapis.com/gpt-engineer-file-uploads/g9dYUUMiwpd1WQjB2jpPGmqKT172/social-images/social-1773565092576-LOGO_SK.webp";

const truncate = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

const SEO = ({ title, description, image, canonical, type = "website", jsonLd, noindex }: SEOProps) => {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const safeTitle = truncate(fullTitle, 60);
  const safeDesc = description ? truncate(description, 160) : undefined;
  const url = canonical
    ? canonical.startsWith("http") ? canonical : `${SITE_URL}${canonical}`
    : typeof window !== "undefined" ? window.location.href : SITE_URL;
  const img = image || DEFAULT_IMAGE;
  const ldArray = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];

  return (
    <Helmet>
      <title>{safeTitle}</title>
      {safeDesc && <meta name="description" content={safeDesc} />}
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      <link rel="canonical" href={url} />

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={safeTitle} />
      {safeDesc && <meta property="og:description" content={safeDesc} />}
      <meta property="og:url" content={url} />
      <meta property="og:image" content={img} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={safeTitle} />
      {safeDesc && <meta name="twitter:description" content={safeDesc} />}
      <meta name="twitter:image" content={img} />

      {ldArray.map((ld, i) => (
        <script key={i} type="application/ld+json">{JSON.stringify(ld)}</script>
      ))}
    </Helmet>
  );
};

export default SEO;
export { SITE_URL, SITE_NAME };
