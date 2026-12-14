import { randomUUID } from "@duskit/string";

/**
 * @param {string} componentPrefix
 * @returns {string}
 */
const getUniqueId = (componentPrefix) => `${componentPrefix}-${randomUUID()}`;

export default getUniqueId;
