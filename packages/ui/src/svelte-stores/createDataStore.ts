import { get, writable, type Readable } from "svelte/store";

import { getErrorFrom } from "../error/index.js";

/**
 * Represents the internal state of a data-fetching store.
 */
export type DataStoreContent<T> = {
  /**
   * The data returned by the last successful fetch operation.
   * It is `null` initially and is reset to `null` if a fetch fails.
   * Note that it retains its previous value while a new fetch is in progress.
   */
  data: T | null;

  /** The error object if the last fetch operation failed. */
  error: Error | null;

  /** Indicates whether a fetch operation is currently in progress. */
  isLoading: boolean;
};

/**
 * A readable store designed for manual asynchronous data retrieval.
 */
export type DataStore<A extends any[], R> = Readable<DataStoreContent<R>> & {
  /**
   * Triggers the data retrieval process.
   *
   * @param args - The arguments required by the data retriever function.
   */
  getData(...args: A): Promise<DataStoreContent<R>>;

  /** Resets the store to its initial empty and idle state. */
  reset(): void;
};

/**
 * Factory function to create a `DataStore`.
 * @param dataRetriever - An asynchronous function that fetches the data.
 */
export function createDataStore<F extends (...args: any) => Promise<any>>(
  dataRetriever: F,
): DataStore<Parameters<F>, Awaited<ReturnType<F>>> {
  type Content = DataStoreContent<Awaited<ReturnType<F>>>;

  const initialState: Content = { data: null, error: null, isLoading: false };
  const dataStore = writable(initialState);
  const { set, subscribe, update } = dataStore;

  let currentRetrieveId = 0;

  const getData = (...args: Parameters<F>): Promise<Content> => {
    const retrieveId = ++currentRetrieveId;

    /** Stale results are dropped in favour of the current content. */
    const settle = (content: Content) => {
      if (retrieveId !== currentRetrieveId) {
        return get(dataStore);
      }

      set(content);

      return content;
    };

    update((store) => ({ ...store, error: null, isLoading: true }));

    return dataRetriever(...args)
      .then((data) => settle({ data, error: null, isLoading: false }))
      .catch((error) =>
        settle({ data: null, error: getErrorFrom(error), isLoading: false }),
      );
  };

  const reset = () => {
    /**
     * We don't want pending promises to be written
     * in the store, and we don't want id clashes
     * if `getData` is called immediately after `reset`.
     */
    currentRetrieveId++;
    set(initialState);
  };

  return { getData, reset, subscribe };
}
