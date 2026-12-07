/** @type {import("..").sum} */
const sum = (/** @type {ArrayLike<any>} */ arrayLike) =>
  Array.from(arrayLike).reduce((r, c) => r + c);

export default sum;
