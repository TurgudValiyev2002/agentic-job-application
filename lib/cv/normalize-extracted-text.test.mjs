import assert from "node:assert/strict";
import test from "node:test";

import { normalizeExtractedText } from "./normalize-extracted-text.ts";

test("repairs an extracted name artifact", () => {
  assert.equal(
    normalizeExtractedText("J ¨URGEN ALEX SAMPLE"),
    "JÜRGEN ALEX SAMPLE",
  );
});

test("repairs an extracted Universität artifact", () => {
  assert.equal(normalizeExtractedText("Universit¨at Musterstadt"), "Universität Musterstadt");
});

test("composes supported spacing diacritics before their base letters", () => {
  assert.equal(
    normalizeExtractedText("´e `a ˆo ˜n ¸c ˚a"),
    "é à ô ñ ç å",
  );
});

test("leaves already-correct Unicode text unchanged", () => {
  const correct = "JÜRGEN — Universität Musterstadt — déjà vu";
  assert.equal(normalizeExtractedText(correct), correct);
});
