import { expect, it } from "vitest";

import { getUniqueId } from "../getUniqueId.js";

it("should append a different random UUID to the component prefix on each call", () => {
  const ids = [getUniqueId("dusk-checkbox"), getUniqueId("dusk-checkbox")];

  expect(ids[0]).toMatch(
    /^dusk-checkbox-[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/,
  );
  expect(ids[0]).not.toBe(ids[1]);
});
