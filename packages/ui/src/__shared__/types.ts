import type { Component } from "svelte";
import type { ClassValue } from "svelte/elements";

/**
 * The attributes of the element a component renders that its consumer may
 * set: everything but the ones the component controls, `class` (replaced
 * by `className`) and the directive-only keys.
 */
export type ElementProps<
  Attributes extends Record<string, any>,
  ControlledKeys extends keyof Attributes = never,
> = Omit<
  Attributes,
  `bind:${string}` | "class" | "className" | ControlledKeys | `on:${string}`
> & { className?: ClassValue };

/** Any component, whatever its props. */
export type AnyComponent = Component<any, any, any>;

export type GapSize = "small" | "medium" | "large";

export type IconOptions = {
  path: string;
  position?: "after" | "before";
};

export type IconSize = "small" | "default" | "large";

export type OptionItem = {
  disabled?: boolean;
  label?: string;
  value: string;
};

export type StatusType = "error" | "info" | "success" | "warning";

export type SurfaceVariant = "layer" | "surface";

export type TabItem = {
  icon?: IconOptions;
  id: string;
  label?: string;
};
