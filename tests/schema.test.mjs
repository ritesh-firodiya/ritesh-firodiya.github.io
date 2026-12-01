/**
 * products.json and profile.json are parsed with zod when the site builds
 * (src/lib/products.ts, src/lib/profile.ts). These tests run the same schemas
 * on the real files, and prove the schemas refuse the mistakes a cast let by.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { productsFileSchema, profileSchema } from "../src/lib/schema.ts";

const root = new URL("..", import.meta.url).pathname;
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const productsFile = read("src/data/products.json");
const profile = read("src/data/profile.json");
const clone = (v) => structuredClone(v);

test("products.json passes its schema", () => {
  const r = productsFileSchema.safeParse(productsFile);
  assert.ok(r.success, r.success ? "" : r.error.message);
});

test("profile.json passes its schema", () => {
  const r = profileSchema.safeParse(profile);
  assert.ok(r.success, r.success ? "" : r.error.message);
});

test("a product missing a field the pages read is refused", () => {
  const bad = clone(productsFile);
  delete bad.products[0].tagline;
  assert.equal(productsFileSchema.safeParse(bad).success, false);
});

test("an unknown model is refused", () => {
  const bad = clone(productsFile);
  bad.products[0].model = "freemium";
  assert.equal(productsFileSchema.safeParse(bad).success, false);
});

test("a misspelt optional field is refused, not dropped", () => {
  const bad = clone(productsFile);
  bad.products[0].shotsTint = "#000";
  assert.equal(productsFileSchema.safeParse(bad).success, false);
});

test("a platform state outside the four is refused", () => {
  const bad = clone(productsFile);
  const p = bad.products.find((x) => x.platforms.ios);
  p.platforms.ios.state = "soon";
  assert.equal(productsFileSchema.safeParse(bad).success, false);
});

test("verifiedOn must be a date", () => {
  const bad = clone(productsFile);
  bad.verifiedOn = "last week";
  assert.equal(productsFileSchema.safeParse(bad).success, false);
});

test("a profile with a broken email is refused", () => {
  const bad = clone(profile);
  bad.email = "not-an-email";
  assert.equal(profileSchema.safeParse(bad).success, false);
});
