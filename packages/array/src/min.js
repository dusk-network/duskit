/** @type {import("..").min} */
const min = (arrayLike) =>
  Array.from(arrayLike).reduce((r, c) => (r < c ? r : c));

export default min;
