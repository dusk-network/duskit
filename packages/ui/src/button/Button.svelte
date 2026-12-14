<script lang="ts" module>
  import type { HTMLButtonAttributes } from "svelte/elements";

  import type { ElementProps, IconOptions } from "../__shared__/types.js";

  export type ButtonSize = "default" | "small";

  export type ButtonType = "button" | "reset" | "submit" | "toggle";

  export type ButtonVariant = "naked" | "primary" | "secondary" | "tertiary";

  export interface ButtonProps extends ElementProps<
    HTMLButtonAttributes,
    "aria-pressed" | "type"
  > {
    /**
     * Milliseconds after mounting during which clicks (and Enter) are
     * ignored, so a double click on a previous control can't confirm this
     * one. `0`, the default, disables the guard.
     */
    confirmDelay?: number;
    icon?: IconOptions;
    pressed?: boolean;
    size?: ButtonSize;
    text?: string;
    type?: ButtonType;
    variant?: ButtonVariant;
  }
</script>

<script lang="ts">
  import IconText from "../__shared__/IconText.svelte";

  import "@duskit/css/primitives/button.css";

  let {
    className,
    confirmDelay = 0,
    icon,
    pressed = false,
    size = "default",
    text,
    type = "button",
    variant = "primary",
    ...rest
  }: ButtonProps = $props();

  let rootElement: HTMLButtonElement;

  export const getRootElement = () => rootElement;

  const mountedAt = performance.now();

  function ignoreEarlyClick(event: MouseEvent) {
    if (confirmDelay && performance.now() - mountedAt < confirmDelay) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
</script>

<button
  bind:this={rootElement}
  {...rest}
  aria-pressed={type === "toggle" ? pressed : undefined}
  class={[
    "dusk-button",
    `dusk-button--type--${type}`,
    `dusk-button--variant--${variant}`,
    `dusk-button--size--${size}`,
    icon && (text ? "dusk-icon-button--labeled" : "dusk-icon-button"),
    type === "toggle" && pressed && "dusk-button--pressed",
    className,
  ]}
  onclickcapture={ignoreEarlyClick}
  type={type === "toggle" ? "button" : type}
>
  <IconText
    {icon}
    iconClass="dusk-button__icon"
    {size}
    {text}
    textClass="dusk-button__text"
  />
</button>
