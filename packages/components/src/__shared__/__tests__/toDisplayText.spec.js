import { describe, expect, it } from "vitest";

import toDisplayText from "../toDisplayText";

describe("toDisplayText", () => {
  it("should leave ordinary text untouched", () => {
    const text = "Transaction failed: gas limit 1,000 < 21,000 (code 42).";

    expect(toDisplayText(text)).toBe(text);
    expect(toDisplayText("")).toBe("");
  });

  it("should escape bidi controls as lowercase code units", () => {
    expect(toDisplayText("refused \u202e0001\u202c")).toBe(
      "refused \\u202e0001\\u202c",
    );
    expect(
      toDisplayText("\u061c\u200e\u200f\u202a\u2066\u2067\u2068\u2069"),
    ).toBe("\\u061c\\u200e\\u200f\\u202a\\u2066\\u2067\\u2068\\u2069");
  });

  it("should escape control characters but keep \\n and \\r", () => {
    expect(toDisplayText("a\u0000b\u0007c\td\u001be\u007ff\u0085g")).toBe(
      "a\\u0000b\\u0007c\\u0009d\\u001be\\u007ff\\u0085g",
    );
    expect(toDisplayText("line 1\nline 2\r\nline 3\r")).toBe(
      "line 1\nline 2\r\nline 3\r",
    );
  });

  it("should escape line and paragraph separators", () => {
    expect(toDisplayText("a\u2028b\u2029c")).toBe("a\\u2028b\\u2029c");
  });

  it("should escape format controls and default ignorable code points", () => {
    expect(
      toDisplayText("a\u200bb\u00adc\u200dd\ufeffe\u034ff\u3164g\u115fh"),
    ).toBe("a\\u200bb\\u00adc\\u200dd\\ufeffe\\u034ff\\u3164g\\u115fh");
  });

  it("should escape astral characters one UTF-16 code unit at a time", () => {
    expect(toDisplayText("x\u{e0041}y\u{e0100}z")).toBe(
      "x\\udb40\\udc41y\\udb40\\udd00z",
    );
  });

  it("should replace lone surrogates with U+FFFD", () => {
    expect(toDisplayText("a\ud800b\udc00c\udbff")).toBe(
      "a\ufffdb\ufffdc\ufffd",
    );
  });

  it("should keep emoji, emoji variation selectors and keycaps", () => {
    const text =
      "ok \u{1f600} \u2764\ufe0f \u00a9\ufe0e 1\ufe0f\u20e3 #\ufe0f\u20e3 *\ufe0f\u20e3";

    expect(toDisplayText(text)).toBe(text);
  });

  it("should escape variation selectors that do not follow an emoji or form a keycap", () => {
    expect(toDisplayText("x\ufe0f")).toBe("x\\ufe0f");
    expect(toDisplayText("1\ufe0f")).toBe("1\\ufe0f");
    expect(toDisplayText("\ufe0e")).toBe("\\ufe0e");
    expect(toDisplayText("\u{1f600}\ufe0f\ufe0f")).toBe(
      "\u{1f600}\ufe0f\\ufe0f",
    );
    expect(toDisplayText("a\ufe00")).toBe("a\\ufe00");
  });
});
