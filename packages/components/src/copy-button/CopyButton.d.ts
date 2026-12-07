import type { SvelteComponent } from "svelte";

import type { ButtonProps } from "../button/Button";

export interface CopyButtonProps extends Omit<
  ButtonProps,
  "aria-label" | "icon" | "pressed" | "text" | "type"
> {
  /** Shown in place of `label`, and announced, for a moment after copying. */
  copiedLabel?: string;
  /** A word shown beside the icon. Without one, the button is the icon alone. */
  label?: string;
  /** What it copies, as in "Copy transaction ID": the button's name. */
  name: string;
  /** Called after `rawValue` is on the clipboard. */
  onCopy?: () => void;
  rawValue: string;
}

export default class CopyButton extends SvelteComponent<CopyButtonProps> {}
