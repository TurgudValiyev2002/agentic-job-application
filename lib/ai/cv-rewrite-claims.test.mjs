import assert from "node:assert/strict";
import test from "node:test";

import {
  validateRewriteCompleteness,
  validateRewriteContacts,
  validateRewriteNumericClaims,
} from "./cv-rewrite-validation.ts";

// Sample source text for checking that a rewrite does not invent claims.
const SOURCE = `JÜRGEN ALEX SAMPLE
sample@example.com ⋄ linkedin.com ⋄ github.com
EDUCATION
B.S Computer Engineering, Example State University 2019 - 2022
EXPERIENCE
AI/Software Engineering Intern, Universität Musterstadt
SKILLS
Programming TypeScript, Java, JavaScript, SQL
PROJECTS
recipes.example.com — Recipe Planner
• Meal planning app that builds shopping lists in the browser
• Grew to 3,000-7,000 monthly visitors organically
Weather Station Alert Bot
• Automated alert bot for 10-minute and 30-minute rainfall forecasts`;

const base = {
  name: "Jürgen Alex Sample",
  contactLine: [{ text: "sample@example.com" }, { text: "github.com" }],
  skills: [],
  experience: [],
  projects: [],
  education: [],
};

const withBullets = (bullets) => ({
  ...base,
  projects: [{ title: "recipes.example.com", bullets }],
});

test("rejects an invented percentage", () => {
  const r = validateRewriteNumericClaims(
    withBullets(["Grew to 3,000–7,000 monthly visitors, achieving a 40% month-over-month increase"]),
    SOURCE,
  );
  assert.equal(r.ok, false);
  assert.equal(r.inventedClaim, "40%");
});

test("rejects an invented timeframe", () => {
  const r = validateRewriteNumericClaims(
    withBullets(["Grew to 3,000–7,000 monthly visitors within 3 months of launch"]),
    SOURCE,
  );
  assert.equal(r.ok, false);
  assert.equal(r.inventedClaim, "3 months");
});

test("accepts genuine figures reworded, including an en-dash swap", () => {
  const r = validateRewriteNumericClaims(
    withBullets([
      "Grew to 3,000–7,000 monthly visitors organically",
      "Built a bot for 10-minute and 30-minute rainfall forecasts",
    ]),
    SOURCE,
  );
  assert.equal(r.ok, true);
});

test("rejects an invented contact URL", () => {
  const r = validateRewriteContacts(
    { ...base, contactLine: [{ text: "github.com/your-username" }] },
    SOURCE,
  );
  assert.equal(r.ok, false);
  assert.equal(r.inventedClaim, "github.com/your-username");
});

test("accepts contacts copied from the source", () => {
  const r = validateRewriteContacts(base, SOURCE);
  assert.equal(r.ok, true);
});

test("accepts a bare domain that gained a scheme", () => {
  const r = validateRewriteContacts(
    { ...base, contactLine: [{ text: "linkedin.com", url: "https://linkedin.com" }] },
    SOURCE,
  );
  assert.equal(r.ok, true);
});

test("rejects a rewrite that dropped whole sections", () => {
  const r = validateRewriteCompleteness(
    { ...base, education: [{ school: "Example State", degree: "B.S", date: "2019" }] },
    SOURCE,
  );
  assert.equal(r.ok, false);
  assert.match(r.message, /dropped the/);
});

test("accepts a rewrite that kept every section", () => {
  const r = validateRewriteCompleteness(
    {
      ...base,
      skills: [{ category: "Languages", items: "TypeScript" }],
      experience: [{ jobTitle: "Intern", company: "X", location: null, dateRange: "2026", bullets: ["did work"] }],
      projects: [{ title: "recipes.example.com", bullets: ["shipped"] }],
      education: [{ school: "Example State", degree: "B.S", date: "2019" }],
    },
    SOURCE,
  );
  assert.equal(r.ok, true);
});

test("rejects an invented figure inside the summary", () => {
  const r = validateRewriteNumericClaims(
    { ...base, summary: "Engineer with 5 years experience building AI products." },
    SOURCE,
  );
  assert.equal(r.ok, false);
  assert.equal(r.inventedClaim, "5 years");
});

test("accepts a summary built only from source facts", () => {
  const r = validateRewriteNumericClaims(
    { ...base, summary: "Computer engineering student building AI products with TypeScript and Next.js." },
    SOURCE,
  );
  assert.equal(r.ok, true);
});
