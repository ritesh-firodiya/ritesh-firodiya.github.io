import { Forward, forwardMetadata } from "@/components/forward";

/* A case study used to live at /work/<slug>, apart from its product page. They
   are one page now. Only the address that was ever published is kept; its
   product (Chitragupt) is archived, so it opens the project list. */
const PUBLISHED = ["chitragupt"];

export function generateStaticParams() {
  return PUBLISHED.map((slug) => ({ slug }));
}

export const metadata = forwardMetadata("/#work");

export default function OldCaseStudy() {
  return <Forward to="/#work" />;
}
