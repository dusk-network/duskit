/**
 * Allowed variation selectors come first so they win over the unsafe class:
 * one right after an emoji, or one between a keycap base and U+20E3.
 * Then lone surrogates, then every character that can reorder, hide or
 * break displayed text.
 */
const DISPLAY_TEXT_PATTERN =
  /(?<=\p{Extended_Pictographic})[\ufe0e\ufe0f]|(?<=[0-9#*])[\ufe0e\ufe0f](?=\u20e3)|(\p{Cs})|([\p{Bidi_Control}\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2028\u2029])/gu;

/** @param {string} character */
const escapeCodeUnits = (character) =>
  Array.from(
    { length: character.length },
    (_, index) =>
      `\\u${character.charCodeAt(index).toString(16).padStart(4, "0")}`,
  ).join("");

/**
 * Makes untrusted text safe to display, keeping `\n` and `\r` line breaks.
 *
 * Lone surrogates become U+FFFD. Bidi controls, other control characters,
 * line and paragraph separators, format controls and default-ignorable code
 * points are shown as `\uXXXX` escapes (one per UTF-16 code unit) instead of
 * being dropped, so spoofed text stays visible. Emoji variation selectors and
 * keycap sequences are kept.
 *
 * @param {string} text
 * @returns {string}
 */
const toDisplayText = (text) =>
  text.replace(DISPLAY_TEXT_PATTERN, (match, surrogate, unsafe) => {
    if (surrogate) {
      return "\ufffd";
    }

    if (!unsafe || unsafe === "\n" || unsafe === "\r") {
      return match;
    }

    return escapeCodeUnits(unsafe);
  });

export default toDisplayText;
