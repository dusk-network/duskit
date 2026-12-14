import { expect, it, vi } from "vitest";

import getUniqueId from "../getUniqueId";

vi.mock("@duskit/string", () => ({
  randomUUID: () => "mocked-uuid-1234",
}));

it("should append a random UUID to the component prefix", () => {
  expect(getUniqueId("dusk-checkbox")).toBe("dusk-checkbox-mocked-uuid-1234");
});
