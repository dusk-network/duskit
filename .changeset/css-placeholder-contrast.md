---
"@duskit/css": patch
---

Text field placeholders, including those of `@duskit/ui`'s `Textbox`, take the subtle text colour at full opacity through the new `--interactive-field-placeholder-text-color` contract. The text colour at half opacity they had fell below 4.5:1 in the light theme and on invalid fields.
