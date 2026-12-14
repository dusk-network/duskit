<script lang="ts">
  import Icon from "../icon/Icon.svelte";

  import type { IconOptions, IconSize } from "./types.js";

  interface Props {
    icon?: IconOptions;
    iconClass?: string;
    size?: IconSize;
    text?: string;
    textClass: string;
  }

  let { icon, iconClass, size, text, textClass }: Props = $props();
</script>

{#snippet label()}
  {#if text}
    <span class={textClass}>{text}</span>
  {/if}
{/snippet}

{#if icon?.position === "after"}
  {@render label()}
  <Icon className={iconClass} path={icon.path} {size} />
{:else if icon}
  <Icon className={iconClass} path={icon.path} {size} />
  {@render label()}
{:else}
  {@render label()}
{/if}
