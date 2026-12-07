/** @param {any} value */
const typeOf = (value) => Object.prototype.toString.call(value).slice(8, -1);

/** @param {any} value */
const isString = (value) => typeOf(value) === "String";

/** @type {import("..").getErrorFrom} */
function getErrorFrom(value) {
  if (typeOf(value) === "Error") {
    return value;
  }

  if (value === null || value === undefined) {
    return new Error("Unknown error");
  }

  if (isString(value)) {
    return new Error(value);
  }

  if (isString(value.message)) {
    const error = new Error(value.message);

    if (isString(value.name)) {
      error.name = value.name;
    }

    return error;
  }

  try {
    return new Error(JSON.stringify(value));
  } catch {
    return new Error("Unknown error");
  }
}

export default getErrorFrom;
