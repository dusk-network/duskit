<script lang="ts">
  import type { HTMLAnchorAttributes } from "svelte/elements";

  import IconText from "../__shared__/IconText.svelte";
  import type { ElementProps, IconOptions } from "../__shared__/types.js";
  import Anchor from "../anchor/Anchor.svelte";

  import type { ButtonSize, ButtonVariant } from "./Button.svelte";

  import "@duskit/css/primitives/button.css";

  interface Props extends ElementProps<
    HTMLAnchorAttributes,
    "aria-disabled" | "href"
  > {
    disabled?: boolean;
    href: string;
    icon?: IconOptions;
    size?: ButtonSize;
    text?: string;
    variant?: ButtonVariant;
  }

  let {
    className,
    disabled = false,
    href,
    icon,
    size = "default",
    tabindex,
    text,
    variant = "primary",
    ...rest
  }: Props = $props();

  let rootElement: Anchor;

  export const getRootElement = (): Anchor => rootElement;
</script>

<Anchor
  bind:this={rootElement}
  {...rest}
  aria-disabled={disabled}
  className={[
    "dusk-anchor-button",
    `dusk-anchor-button--variant--${variant}`,
    `dusk-anchor-button--size--${size}`,
    disabled && "dusk-anchor-button--disabled",
    icon && (text ? "dusk-icon-button--labeled" : "dusk-icon-button"),
    className,
  ]}
  {href}
  tabindex={disabled ? -1 : tabindex}
>
  <IconText
    {icon}
    iconClass="dusk-anchor-button__icon"
    {size}
    {text}
    textClass="dusk-anchor-button__text"
  />
</Anchor>
