import { randomUUID } from "../string/index.js";

export const getUniqueId = (componentPrefix: string): string =>
  `${componentPrefix}-${randomUUID()}`;
