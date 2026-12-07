/** @type {import("..").makeClassName} */
const makeClassName = (source) =>
  (Array.isArray(source)
    ? [...new Set(source.filter(Boolean))]
    : Object.keys(source).filter((key) => source[key])
  ).join(" ");

export default makeClassName;
