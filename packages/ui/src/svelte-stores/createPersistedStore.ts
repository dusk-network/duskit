import { get, writable, type Writable } from "svelte/store";

import { getErrorFrom } from "../error/index.js";

/**
 * Configuration options for the persisted store.
 */
export interface PersistedStoreOptions<T> {
  /**
   * Returns the synchronous storage used by the store. The function is called
   * when the store is created, avoiding browser-global access during module loading.
   * Defaults to `globalThis.localStorage` when available.
   */
  getStorage?: () => Storage;

  /**
   * A fallback function invoked when parsing the stored value fails.
   * It provides the parsing error and the raw string retrieved from storage.
   *
   * @param error - The error thrown during parsing.
   * @param rawValue - The unparsed string from storage, or null if missing.
   * @returns The fallback value to use, or `undefined` to default to the initial value.
   */
  getLoadErrorFallback?: (
    error: Error,
    rawValue: string | null,
  ) => T | undefined;

  /**
   * A callback executed when the store fails to serialize or save its value.
   *
   * @param error - The error thrown during the save operation.
   * @param value - The value that failed to be saved.
   */
  onSaveError?: (error: Error, value: T) => void;

  /**
   * A function that transforms the value before it is stringified for storage.
   * Useful for serializing complex types like `Date`, `BigInt`, `Set` or `Map`.
   *
   * @param key - The property key being stringified.
   * @param value - The property value being stringified.
   * @returns The transformed value.
   */
  replacer?: (key: string, value: any) => any;

  /**
   * A function that transforms the parsed value before it is returned.
   * Useful for restoring complex types like `Date`, `BigInt`, `Set` or `Map`.
   *
   * @param key - The property key being parsed.
   * @param value - The property value being parsed.
   * @returns The transformed value.
   */
  reviver?: (key: string, value: any) => any;

  /**
   * Validates a parsed value before it is used. By default, the parsed value
   * must have the same runtime type as the initial value.
   *
   * @param value - The parsed value retrieved from storage.
   * @param initialValue - The store's configured initial value.
   * @returns Whether the parsed value is valid for this store.
   */
  validate?: (value: unknown, initialValue: T) => value is T;
}

/**
 * Configuration options for the rebind operation.
 */
export interface PersistedStoreRebindOptions<T> {
  /**
   * Determines whether the data associated with the old key should be
   * permanently removed from storage when rebinding to the new key.
   */
  clearOldKey?: boolean;

  /**
   * A strategy to resolve the final state when transitioning to the new key.
   * It receives the current state from the old key and the existing state
   * (if any) from the new key.
   * If omitted, the state from the old key is discarded, and the store
   * completely adopts the state retrieved from the new key.
   *
   * @param oldValue - The state associated with the old key.
   * @param newValue - The state retrieved from the new key.
   * @returns The merged state to be stored and broadcasted.
   */
  merger?: (oldValue: T, newValue: T) => T;
}

/**
 * A Svelte writable store tied to a persistent storage, equipped with the ability
 * to safely change the underlying storage key dynamically.
 */
export type PersistedStore<T> = Writable<T> & {
  /**
   * Points the store to a new storage key while maintaining the Svelte store reference.
   *
   * @param newKey - The new key to persist data under.
   * @param options - Configuration for the data transition process.
   */
  rebind(newKey: string, options?: PersistedStoreRebindOptions<T>): void;
};

type StorageContext = {
  isRebinding: boolean;
  key: string;
  storage: Storage | undefined;
};

const type = (value: any) => Object.prototype.toString.call(value).slice(8, -1);

/**
 * Resolves the storage used by a persisted store without accessing browser
 * globals during module evaluation.
 */
function getStorage<T>(options: PersistedStoreOptions<T>): Storage | undefined {
  if (!options.getStorage && !("localStorage" in globalThis)) {
    return undefined;
  }

  try {
    return options.getStorage ? options.getStorage() : globalThis.localStorage;
  } catch (reason) {
    console.error(
      "Error while accessing persisted store storage:",
      getErrorFrom(reason),
    );

    return undefined;
  }
}

/**
 * Safely serializes and saves a value to storage.
 *
 * @returns True if the save was successful, false otherwise.
 */
function safeSaveToStorage<T>(
  storage: Storage,
  key: string,
  value: any,
  options: PersistedStoreOptions<T>,
): boolean {
  try {
    storage.setItem(key, JSON.stringify(value, options.replacer));

    return true;
  } catch (reason) {
    const error = getErrorFrom(reason);
    const { onSaveError } = options;

    console.error(`Error while serializing store "${key}":`, error);

    if (onSaveError) {
      onSaveError(error, value);
    }

    return false;
  }
}

/**
 * Removes a value from storage without allowing a storage error to interrupt
 * a successful rebind.
 */
function safeRemoveFromStorage(storage: Storage, key: string): void {
  try {
    storage.removeItem(key);
  } catch (reason) {
    console.error(`Error while removing store "${key}":`, getErrorFrom(reason));
  }
}

function bindStorageContext<T>(
  store: Writable<T>,
  context: StorageContext,
  initialValue: T,
  options: PersistedStoreOptions<T>,
): PersistedStore<T>["rebind"] {
  return (newKey, rebindOptions = {}) => {
    if (!context.storage || context.key === newKey) {
      return;
    }

    const { clearOldKey, merger } = rebindOptions;
    const oldKey = context.key;
    const currentValue = get(store);
    const loadResult = loadFromStorage(
      context.storage,
      newKey,
      initialValue,
      options,
    );

    if (!loadResult.didRead) {
      return;
    }

    const newValueFromStorage = loadResult.value;

    const nextValue = merger
      ? merger(currentValue, newValueFromStorage)
      : newValueFromStorage;

    const isSaveSuccessful = safeSaveToStorage(
      context.storage,
      newKey,
      nextValue,
      options,
    );

    if (isSaveSuccessful) {
      context.isRebinding = true;
      context.key = newKey;

      if (clearOldKey) {
        safeRemoveFromStorage(context.storage, oldKey);
      }

      try {
        store.set(nextValue);
      } finally {
        context.isRebinding = false;
      }
    }
  };
}

/**
 * Reads the value persisted under `key`.
 * If a `reviver` is provided in the options, it will be used during
 * parsing to transform the stored value (e.g. to restore complex types like
 * `BigInt` or `Date`) before the merge takes place.
 *
 * It supports schema evolution by performing a shallow merge of the `initialValue`
 * with the stored data if both are plain objects.
 *
 * @remarks
 * The merge is not recursive: nested objects in the stored value will completely
 * overwrite the corresponding nested objects in the `initialValue`.
 */
function loadFromStorage<T>(
  storage: Storage,
  key: string,
  initialValue: T,
  options: PersistedStoreOptions<T>,
): { didRead: boolean; value: T } {
  const { getLoadErrorFallback, reviver, validate } = options;
  let didRead = false;
  let storedValue: string | null = null;

  try {
    storedValue = storage.getItem(key);
    didRead = true;

    if (storedValue !== null) {
      const parsed = JSON.parse(storedValue, reviver);
      const expectedType = type(initialValue);
      const parsedType = type(parsed);
      const isValid = validate
        ? validate(parsed, initialValue)
        : parsedType === expectedType;

      if (!isValid) {
        console.warn(
          validate
            ? `Validation failed for key "${key}". Reverting to initial value.`
            : `Type mismatch for key "${key}": expected "${expectedType}", but got "${parsedType}". Reverting to initial value.`,
        );

        return { didRead, value: initialValue };
      }

      if (expectedType === "Object" && parsedType === "Object") {
        return { didRead, value: { ...initialValue, ...parsed } };
      }

      return { didRead, value: parsed };
    }
  } catch (reason) {
    const error = getErrorFrom(reason);
    const message = `Error while parsing store "${key}":`;

    if (getLoadErrorFallback) {
      const fallbackValue = getLoadErrorFallback(error, storedValue);

      if (fallbackValue !== undefined) {
        console.warn(message, error);

        return { didRead, value: fallbackValue };
      }
    }

    console.error(message, error);
  }

  return { didRead, value: initialValue };
}

/**
 * Creates a writable store that automatically persists its state to a synchronous
 * `Storage`, using `localStorage` by default.
 * It handles serialization, basic schema merging for objects, and supports
 * dynamic key rebinding.
 *
 * @param initialKey - The initial storage key.
 * @param initialValue - The default value used if no data is found in storage.
 * @param options - Optional configuration for storage, validation, serialization,
 * and error handling.
 */
export function createPersistedStore<T>(
  initialKey: string,
  initialValue: T,
  options: PersistedStoreOptions<T> = {},
): PersistedStore<T> {
  const storage = getStorage(options);
  const context: StorageContext = {
    /**
     * Flag used to prevent the subscriber from performing a double I/O
     * operation when the Svelte store is updated after a successful
     * manual storage write during a rebind.
     */
    isRebinding: false,
    key: initialKey,
    storage,
  };

  const loadResult = storage
    ? loadFromStorage(storage, context.key, initialValue, options)
    : { didRead: false, value: initialValue };
  const store = writable(loadResult.value);
  let skipInitialSave = storage ? !loadResult.didRead : false;

  if (storage) {
    store.subscribe((value) => {
      if (skipInitialSave) {
        skipInitialSave = false;

        return;
      }

      if (context.isRebinding) {
        context.isRebinding = false;

        return;
      }

      safeSaveToStorage(storage, context.key, value, options);
    });
  }

  return {
    ...store,
    rebind: bindStorageContext(store, context, initialValue, options),
  };
}
