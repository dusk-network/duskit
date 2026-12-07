import { afterEach, describe, expect, it, vi } from "vitest";

import { shuffle } from "../..";

describe("shuffle", () => {
  const array = [1, 2, 3, 4, 5];

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should shuffle the array elements with the Fisher-Yates algorithm", () => {
    const random = vi
      .spyOn(Math, "random")
      .mockReturnValueOnce(0.7) // i = 4, j = 3
      .mockReturnValueOnce(0) // i = 3, j = 0
      .mockReturnValueOnce(0.99) // i = 2, j = 2
      .mockReturnValueOnce(0.5); // i = 1, j = 1

    expect(shuffle(array)).toStrictEqual([5, 2, 3, 1, 4]);
    expect(random).toHaveBeenCalledTimes(array.length - 1);
  });

  it("should not mutate the original array", () => {
    const copy = [...array];
    const shuffled = shuffle(array);

    expect(shuffled).not.toBe(array);
    expect(array).toStrictEqual(copy);
  });

  it("should handle empty arrays and arrays with a single element", () => {
    expect(shuffle([])).toStrictEqual([]);
    expect(shuffle([1])).toStrictEqual([1]);
  });
});
