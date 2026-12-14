/**
 * Utility function to build a CSS class name string.<br/>
 * The function accepts either an Object or an Array.<br/>
 * If you pass an object, then it should have the class names as keys. The resulting class names will be
 * the keys holding "truthy" values.<br/>
 * "Falsy" values are <code>""</code>, <code>0</code>, <code>-0</code>, <code>0n</code>,
 * <code>false</code>, <code>null</code>, <code>NaN</code> and <code>undefined</code>.
 *
 * @example
 * const obj = { foo: true, bar: false, baz: true };
 * const arr = ["foo", undefined, "", "foo", "baz"];
 *
 * makeClassName(obj) // => "foo baz"
 * makeClassName(arr) // => "foo baz"
 * makeClassName({}) // => ""
 * makeClassName([]) // => ""
 */
export const makeClassName = (
  source: Record<string, any> | Array<any>,
): string =>
  (Array.isArray(source)
    ? [...new Set(source.filter(Boolean))]
    : Object.keys(source).filter((key) => source[key])
  ).join(" ");

/**
 * Generates a random v4 UUID using the
 * {@link https://developer.mozilla.org/en-US/docs/Web/API/Crypto | Crypto API}
 * when available.
 */
export const randomUUID: () => string = crypto?.randomUUID
  ? () => crypto.randomUUID()
  : () =>
      "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === "x" ? r : (r & 0x3) | 0x8;

        return v.toString(16);
      });
