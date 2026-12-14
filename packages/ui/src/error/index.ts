const typeOf = (value: any) =>
  Object.prototype.toString.call(value).slice(8, -1);

const isString = (value: any) => typeOf(value) === "String";

/**
 * Builds an {@link Error | `Error`} object out of any value.
 * If the received value is already an instance of {@link Error | `Error`},
 * it will be returned as it is.
 * If the received value is an object with a `message` string property,
 * an {@link Error | `Error`} with that message will be built.
 * If the object also features a `name` string property, the resulting
 * {@link Error | `Error`} will preserve that custom name.
 *
 * @example
 * getErrorFrom(new TypeError("some message")) // => TypeError: some message
 * getErrorFrom(null) // => Error: Unknown error
 * getErrorFrom("some message") // => Error: some message
 * getErrorFrom({ message: "some message" }) // => Error: some message
 * getErrorFrom({ message: "some message", name: "CustomError" }) // => CustomError: some message
 * getErrorFrom({ foo: "bar" }) // => Error: { foo: "bar" }
 *
 */
export function getErrorFrom(value: any): Error {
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
