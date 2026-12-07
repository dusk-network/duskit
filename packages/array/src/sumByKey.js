import sum from "./sum";

/** @type {import("..").sumByKey} */
const sumByKey = (key) => (source) => sum(Array.from(source, (o) => o[key]));

export default sumByKey;
