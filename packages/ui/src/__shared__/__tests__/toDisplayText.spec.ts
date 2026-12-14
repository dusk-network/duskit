import { describe, expect, it } from "vitest";

import { toDisplayText } from "../toDisplayText.js";

describe("toDisplayText", () => {
  it.each([
    "",
    "Transaction failed: gas limit 1,000 < 21,000 (code 42).",
    "line 1\nline 2\r\nline 3\r",
    // emoji, emoji variation selectors and keycaps
    "ok \u{1f600} ❤️ ©︎ 1️⃣ #️⃣ *️⃣",
  ])("should leave %j untouched", (text) => {
    expect(toDisplayText(text)).toBe(text);
  });

  it.each([
    ["bidi controls", "refused ‮0001‬", "refused \\u202e0001\\u202c"],
    [
      "bidi controls",
      "؜‎‏‪⁦⁧⁨⁩",
      "\\u061c\\u200e\\u200f\\u202a\\u2066\\u2067\\u2068\\u2069",
    ],
    [
      "control characters",
      "a\u0000b\u0007c\td\u001be\u007ff\u0085g",
      "a\\u0000b\\u0007c\\u0009d\\u001be\\u007ff\\u0085g",
    ],
    ["line and paragraph separators", "a b c", "a\\u2028b\\u2029c"],
    [
      "format controls and default ignorable code points",
      "a​b­c‍d﻿e͏fㅤgᅟh",
      "a\\u200bb\\u00adc\\u200dd\\ufeffe\\u034ff\\u3164g\\u115fh",
    ],
    [
      "astral characters one UTF-16 code unit at a time",
      "x\u{e0041}y\u{e0100}z",
      "x\\udb40\\udc41y\\udb40\\udd00z",
    ],
    ["a variation selector after plain text", "x️", "x\\ufe0f"],
    ["a variation selector not forming a keycap", "1️", "1\\ufe0f"],
    ["a lone variation selector", "︎", "\\ufe0e"],
    ["a repeated variation selector", "\u{1f600}️️", "\u{1f600}️\\ufe0f"],
    ["a non-emoji variation selector", "a︀", "a\\ufe00"],
  ])("should escape %s as lowercase code units", (_, text, expected) => {
    expect(toDisplayText(text)).toBe(expected);
  });

  it("should replace lone surrogates with U+FFFD", () => {
    expect(toDisplayText("a\ud800b\udc00c\udbff")).toBe("a�b�c�");
  });
});
