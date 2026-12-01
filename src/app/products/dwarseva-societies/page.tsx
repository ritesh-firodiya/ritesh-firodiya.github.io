import { Forward, forwardMetadata } from "@/components/forward";

/* Listed as "DwarSeva Societies" until 2026-10-05, when the property app
   stopped sharing the name. The old address was public, so it forwards;
   DwarSeva is archived, so it opens the project list. */
export const metadata = forwardMetadata("/#work");

export default function Renamed() {
  return <Forward to="/#work" />;
}
