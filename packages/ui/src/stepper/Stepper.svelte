<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import { getUniqueId } from "../__shared__/getUniqueId.js";
  import type { ElementProps } from "../__shared__/types.js";
  import Icon from "../icon/Icon.svelte";

  import "./Stepper.css";

  type StepperStep = {
    iconPath?: string;
    label: string;
  };

  interface Props extends ElementProps<HTMLAttributes<HTMLDivElement>> {
    /**
     * The current active step.
     * The value starts from zero as it refers
     * to the `steps` array elements.
     */
    activeStep: number;
    /** Whether to show the step label when the step is inactive. */
    showStepLabelWhenInactive?: boolean;
    /** Whether to show step numbers or not. */
    showStepNumbers?: boolean;
    /**
     * The number of steps, greater or equal to two,
     * if a number is passed.
     * An array of `StepperStep` objects otherwise.
     */
    steps: StepperStep[] | number;
  }

  let {
    activeStep,
    className,
    showStepLabelWhenInactive = false,
    showStepNumbers = true,
    steps,
    ...rest
  }: Props = $props();

  let rootElement: HTMLDivElement | null = $state(null);

  export const getRootElement = () => rootElement;

  const baseId = getUniqueId("dusk-stepper");

  const labelledSteps = $derived(Array.isArray(steps) ? steps : undefined);
  const stepsAmount = $derived(labelledSteps?.length ?? (steps as number));

  /**
   * The size (percentage) of the bar connecting the steps, based on
   * the active step and on the amount of steps.
   * As the steps are in a grid and centered in the containing
   * cell, the size doesn't represent the actual progress percentage.
   *
   * @example
   *
   * With 2 steps, if the active step is 1 the size will be 80%.
   * The remaining 20% is the blank space before and after the steps.
   *
   * If there are 5 steps in total and the active step is 2,
   * the size will be 40%.
   */
  const progressSize = $derived(`${(100 * activeStep) / stepsAmount}%`);
</script>

{#if stepsAmount >= 2}
  <div
    bind:this={rootElement}
    {...rest}
    class={["dusk-stepper", className]}
    style:--_stepper-columns={stepsAmount}
    style:--_stepper-progress-size={progressSize}
  >
    {#each { length: stepsAmount } as _, idx (labelledSteps?.[idx] ?? idx)}
      {@const step = labelledSteps?.[idx]}
      {@const id = `${baseId}-step-${idx}`}
      <span
        class={[
          "dusk-stepper__step",
          idx <= activeStep && "dusk-stepper__step--processed",
        ]}
        aria-current={idx === activeStep ? "step" : undefined}
        aria-labelledby={step ? id : undefined}
      >
        {#if step?.iconPath}
          <Icon path={step.iconPath} size="small" />
        {:else}
          {showStepNumbers ? idx + 1 : ""}
        {/if}
      </span>

      {#if step}
        <span
          class={[
            "dusk-stepper__step-label",
            !showStepLabelWhenInactive &&
              idx !== activeStep &&
              "dusk-stepper__step-label--invisible",
          ]}
          {id}
        >
          {step.label}
        </span>
      {/if}
    {/each}
  </div>
{/if}
