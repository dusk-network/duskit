/** @type {import("..").max} */
const max = (arrayLike) =>
  Array.from(arrayLike).reduce((r, c) => (r > c ? r : c));

export default max;
