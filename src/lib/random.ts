// A random number generator that always gives the same series for the same start number.
// So the invented data is the same for every visitor.
export function createRandom(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}
