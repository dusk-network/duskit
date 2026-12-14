<script lang="ts" generics="T = any">
  import { untrack, type Snippet } from "svelte";

  interface Props {
    /** Receives the generated value, replacing its plain rendering. */
    children?: Snippet<[T | undefined]>;
    /**
     * If a function is passed the generated value
     * will be used as the key for the update and as
     * the default content.
     * Re-renders won't happen when the new value is
     * equal to the previous one using the
     * [SameValueZero comparison]{@link https://262.ecma-international.org/15.0/#sec-samevaluezero}.
     *
     * If no function is passed the `updateFlag`
     * will be used as key and re-renders will
     * happen every time at the specified interval.
     */
    generateValue?: () => T;
    interval?: number | (() => number);
  }

  let { children, generateValue, interval = 1000 }: Props = $props();

  let lastGenerator = untrack(() => generateValue);
  let value: T | undefined = $state.raw(untrack(() => lastGenerator?.()));
  let updateFlag = $state(0);

  function updateValueIfNeeded(generator: Props["generateValue"]) {
    if (generator) {
      const newValue = untrack(generator);

      // SameValueZero
      if (!Object.is(value, newValue) && value !== newValue) {
        value = newValue;
      }
    }
  }

  $effect.pre(() => {
    const generator = generateValue;

    if (generator !== lastGenerator) {
      lastGenerator = generator;
      untrack(() => updateValueIfNeeded(generator));
    }
  });

  /**
   * `setTimeout` only runs once, so every tick mutates `updateFlag`
   * to run this effect again. This allows us to dynamically re-evaluate
   * the `interval` function at every single tick, keeping the
   * internal metronome alive without breaking reactivity when
   * external prop references change.
   */
  $effect.pre(() => {
    void updateFlag;

    const generator = generateValue;
    const getDelay = interval;
    const timeoutId = window.setTimeout(
      () => {
        updateValueIfNeeded(generator);
        updateFlag ^= 1;
      },
      typeof getDelay === "function" ? untrack(getDelay) : getDelay,
    );

    return () => clearTimeout(timeoutId);
  });
</script>

{#key generateValue ? value : updateFlag}
  {#if children}
    {@render children(value)}
  {:else}
    {value}
  {/if}
{/key}
