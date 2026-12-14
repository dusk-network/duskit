import { derived, get, type Readable } from "svelte/store";

import { resolveAfter } from "../promise/index.js";

import { createDataStore, type DataStoreContent } from "./createDataStore.js";

/**
 * A readable store that manages periodic data fetching (polling).
 * It automatically pauses when the browser tab is hidden to save resources
 * and permanently stops if a fetch operation results in an error.
 */
export type PollingDataStore<A extends any[], R> = Readable<
  DataStoreContent<R>
> & {
  /** Resets the store to its initial empty state and stops any active polling. */
  reset(): void;

  /**
   * Starts the polling process.
   * If called while polling is already active, it aborts the current cycle
   * and starts a new one with the newly provided arguments.
   *
   * @param args - The arguments passed to the data retriever on every tick.
   */
  start(...args: A): void;

  /** Manually stops the active polling process. */
  stop(): void;
};

const isBrowser = "document" in globalThis;

/**
 * Factory function to create a `PollingDataStore`.
 *
 * @param dataRetriever - An asynchronous function called at each interval.
 * @param fetchInterval - The time in milliseconds between each fetch.
 */
export function createPollingDataStore<
  F extends (...args: any) => Promise<any>,
>(
  dataRetriever: F,
  fetchInterval: number,
): PollingDataStore<Parameters<F>, Awaited<ReturnType<F>>> {
  let currentPollId = 0;
  let resumeArgs: Parameters<F> | null = null;

  function visibilityChangeHandler() {
    if (document.hidden && resumeArgs) {
      currentPollId++;
    } else {
      /* istanbul ignore else `resumeArgs` is never `null` here */
      if (resumeArgs) {
        start(...resumeArgs);
      }
    }
  }

  const dataStore = createDataStore(dataRetriever);

  const poll = (pollId: number, args: Parameters<F>) => {
    if (pollId === currentPollId) {
      dataStore
        .getData(...args)
        .then((store) =>
          store.error === null
            ? resolveAfter(fetchInterval, undefined).then(() =>
                poll(pollId, args),
              )
            : stop(),
        )
        .catch(stop);
    }
  };

  const reset = () => {
    stop();
    dataStore.reset();
  };

  const stop = () => {
    if (isBrowser) {
      document.removeEventListener("visibilitychange", visibilityChangeHandler);
    }
    resumeArgs = null;
    currentPollId++;
  };

  const start = (...args: Parameters<F>) => {
    if (!isBrowser) {
      return;
    }

    document.addEventListener("visibilitychange", visibilityChangeHandler);
    resumeArgs = args;
    poll(++currentPollId, args);
  };

  const pollingDataStore = derived(
    dataStore,
    ($dataStore, set) => {
      set($dataStore);
    },
    get(dataStore),
  );

  return { reset, start, stop, subscribe: pollingDataStore.subscribe };
}
