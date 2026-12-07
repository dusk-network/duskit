/** @type {import("..").maxByKey} */
const maxByKey = (key) => (arrayLike) =>
  Array.from(arrayLike).reduce((r, c) => (r[key] > c[key] ? r : c))[key];

export default maxByKey;
