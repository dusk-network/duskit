/**
 * Creates a promise that rejects after the desired
 * time with the given error.
 */
export const rejectAfter = (delay: number, error: Error): Promise<never> =>
  new Promise((_, reject) => {
    setTimeout(() => reject(error), delay);
  });

/**
 * Creates a promise that resolves after the desired
 * time with the given value.
 */
export const resolveAfter = <T>(delay: number, value: T): Promise<T> =>
  new Promise((resolve) => {
    setTimeout(() => resolve(value), delay);
  });
