/** Fisher–Yates keverés, az eredeti tömböt nem módosítja. */
export function kever<T>(t: readonly T[], veletlen: () => number = Math.random): T[] {
  const a = [...t];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(veletlen() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
