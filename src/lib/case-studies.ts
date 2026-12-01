/** Long-form writeups. One for now; the template is the point. `/work` links
 *  to a study only where one exists, so this never advertises an empty page. */
export type CaseStudy = {
  slug: string;
  /** The page's opening line, where the product's tagline is not enough. */
  lead?: string;
  product: string;
  title: string;
  status: string;
  period: string;
  facts: { k: string; v: string }[];
  sections: { h: string; p?: string[]; list?: { t: string; b: string }[] }[];
  stack: string[];
  link?: { label: string; url: string };
};

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: "askcal",
    product: "AskCal",
    title: "A calorie counter that admits what it cannot see",
    lead: "An AI calorie counter that admits what it cannot see. Photograph a meal, get an honest estimate, and answer at most two questions the camera could not.",
    status: "In review",
    period: "2026",
    facts: [
      { k: "Role", v: "Everything — product, design, app, backend, release" },
      { k: "Platforms", v: "iOS and Android, one Expo codebase" },
      { k: "Backend", v: "A Firebase Cloud Function holding the model and the food-data keys" },
      { k: "Measured", v: "A 120-meal accuracy harness gates every estimator change" },
    ],
    sections: [
      { h: "The idea", p: [
        "Every camera-first calorie app turns a photo into one confident number. A photo cannot show the oil a dish was cooked in, cannot separate a sandwich's layers, and gives a different answer from a different angle. Those failures cluster on mixed, sauced, oil-cooked, shared-serving food — which is most of what the world actually eats, and almost everything cooked at home.",
        "Asking is friction, and frictionlessness is what the incumbents sell. That is precisely why they will not copy it.",
      ]},
      { h: "What it does", list: [
        { t: "Estimates from a photo", b: "and marks every value Seen, Label, Guessed or Unknown." },
        { t: "Asks one or two questions", b: "— how many pieces, which oil, your share or the whole dish." },
        { t: "Resolves the answer against USDA FoodData Central", b: "rather than the model's recall." },
        { t: "Shows a range", b: "where a single number would be false." },
        { t: "Keeps totals honest", b: "— a total always equals the sum of its rows." },
      ]},
      { h: "Decisions worth defending", list: [
        { t: "The estimator is a config value, not an import", b: "One file per vision provider behind a single interface. Quota, caching and the app never know which one ran, so swapping the model is one line." },
        { t: "Accuracy is the product, so it is measured", b: "A harness answers whether asking beats guessing. It imports the same prompts the server sends, so it measures the estimator that ships, and a change is not done until it has run." },
        { t: "Grams are the quantity of record", b: "A unit a person would say out loud — two eggs, a glass of juice — is only how the amount is spoken. Macros scale from grams, and a measure that disagrees is dropped, not repaired." },
        { t: "“We could not check” is not “you have not paid”", b: "The entitlement check returns three values. Collapsing unknown into false once metered a paying subscriber against the free allowance; unknown now touches no counter." },
      ]},
    ],
    stack: ["Expo SDK 57", "React Native", "expo-router", "UniWind", "Zustand", "MMKV", "RevenueCat", "Firebase Functions", "Zod", "Turborepo"],
  },
];

export const studyBySlug = (s: string) => CASE_STUDIES.find((c) => c.slug === s);
