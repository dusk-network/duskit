<svelte:options immutable={true} />

<script>
  /** @typedef {import("../dusk.components").OptionItem} OptionItem */

  /** @type {(v: any) => v is string} */
  const isString = (v) => typeof v === "string";

  /** @type {OptionItem[] | string[]} */
  export let options;
</script>

{#each options as option (isString(option) ? option : option.value)}
  {@const isStringOption = isString(option)}
  <option
    disabled={isStringOption ? false : option.disabled}
    value={isStringOption ? option : option.value}
  >
    {isStringOption ? option : (option.label ?? option.value)}
  </option>
{/each}
