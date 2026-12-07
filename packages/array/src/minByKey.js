/** @type {import("..").minByKey} */
const minByKey = (key) => (arrayLike) =>
  Array.from(arrayLike).reduce((r, c) => (r[key] < c[key] ? r : c))[key];

export default minByKey;
