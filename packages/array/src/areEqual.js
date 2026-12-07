/** @type {import("..").areEqual} */
function areEqual(a, b) {
  const lenA = a.length;

  if (lenA !== b.length) {
    return false;
  }

  for (let i = 0; i < lenA; i++) {
    // SameValueZero
    if (!Object.is(a[i], b[i]) && a[i] !== b[i]) {
      return false;
    }
  }

  return true;
}

export default areEqual;
