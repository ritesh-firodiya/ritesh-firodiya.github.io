import { z } from "zod";

/**
 * The shape of products.json and profile.json, checked when the site builds.
 * A cast would let a typo or a missing field through to a page; a parse stops
 * the build and names the field. Objects are strict, so an unknown key is an
 * error too: a misspelt optional field would otherwise vanish silently.
 *
 * This file imports nothing but zod, so tests/schema.test.mjs can load it.
 */

export const modelSchema = z.enum(["free", "free-ads", "one-time", "subscription", "per-period", "undecided"]);

/** `closed` and `none` both mean "you cannot install this", and both must
 *  render disabled WITH the reason rather than hidden. */
export const platformStateSchema = z.enum(["live", "beta", "closed", "none"]);

export const platformSchema = z.strictObject({
  state: platformStateSchema,
  label: z.string(),
  url: z.url().nullable(),
  note: z.string(),
  /** For a `closed` platform: where a tester goes to install — the Play
   *  opt-in page, or a public TestFlight link. */
  testUrl: z.url().optional(),
  /** For a closed Android track that admits a Google Group: the group anyone
   *  can join without asking. */
  groupUrl: z.url().optional(),
});

export const productSchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(1),
  /** How far along it is, in two or three words. */
  stageLabel: z.string(),
  /** A design screen to show instead of a screenshot: "web/tax/tax.html". */
  embed: z.string().optional(),
  /** A phone screen shown beside the web one: "mobile/home/home.html". */
  embedMobile: z.string().optional(),
  /** Store screenshots to show, best first, by file name without extension. */
  shots: z.array(z.string()).optional(),
  /** The brand colour the card draws behind a bare store screenshot. */
  shotTint: z.string().optional(),
  fullName: z.string(),
  tagline: z.string().min(1),
  blurb: z.string().min(1),
  sourceOfTruth: z.string(),
  model: modelSchema,
  price: z.string().nullable(),
  priceNote: z.string().nullable(),
  modelDetail: z.string(),
  tiers: z.array(z.strictObject({ label: z.string(), amount: z.string(), unit: z.string(), note: z.string() })).optional(),
  ads: z.string().nullable(),
  adSurfaces: z.array(z.strictObject({ kind: z.string(), where: z.string(), absent: z.boolean().optional() })),
  offline: z.string().nullable(),
  analytics: z.string().nullable(),
  analyticsNote: z.string().optional(),
  version: z.string().nullable(),
  notBuilt: z.boolean().optional(),
  unreleasedNote: z.string().optional(),
  platforms: z.strictObject({
    web: platformSchema.optional(),
    ios: platformSchema.optional(),
    android: platformSchema.optional(),
    mac: platformSchema.optional(),
  }),
  stack: z.array(z.string()),
  features: z.array(z.strictObject({ icon: z.string(), title: z.string(), body: z.string() })),
  permissions: z.array(z.strictObject({ name: z.string(), why: z.string(), absent: z.boolean().optional() })),
  screens: z.array(z.string()),
  /** Consumer apps versus platforms and tools. Stored, never inferred. */
  kind: z.enum(["app", "platform"]),
  /** Public source, where one exists. Null while a product is commercial. */
  repo: z.string().nullable(),
  legal: z.strictObject({ privacy: z.string().nullable(), delete: z.string().nullable(), privacyNote: z.string().optional() }),
});

export const productsFileSchema = z.strictObject({
  $comment: z.string(),
  /** The day a person last checked every fact against the stores. */
  verifiedOn: z.iso.date(),
  products: z.array(productSchema).min(1),
  /** Archived apps: not products any more, but a store listing or a shipped
   *  build may still link their legal documents, so /legal keeps them. */
  archived: z.array(
    z.strictObject({ name: z.string().min(1), legal: z.strictObject({ privacy: z.string().nullable(), delete: z.string().nullable() }) }),
  ),
});

export const experienceSchema = z.strictObject({
  company: z.string(),
  position: z.string(),
  from: z.string(),
  to: z.string(),
  companyLink: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
});

export const projectSchema = z.strictObject({
  name: z.string(),
  tagline: z.string(),
  description: z.string(),
  stack: z.array(z.string()),
  status: z.string(),
  link: z.string().optional(),
  links: z.array(z.strictObject({ label: z.string(), url: z.string() })).optional(),
  private: z.boolean().optional(),
});

export const profileSchema = z.strictObject({
  name: z.string().min(1),
  title: z.string(),
  github: z.string(),
  linkedin: z.string(),
  website: z.url(),
  email: z.email(),
  location: z.string(),
  avatar: z.url(),
  headline: z.string(),
  tagline: z.string(),
  about: z.array(z.string()),
  currently: z.string(),
  summary: z.string(),
  skills: z.record(z.string(), z.array(z.string())),
  workedAt: z.array(z.string()),
  experiences: z.array(experienceSchema),
  projects: z.array(projectSchema),
  education: z.array(z.strictObject({ institution: z.string(), degree: z.string(), from: z.string(), to: z.string() })),
});
