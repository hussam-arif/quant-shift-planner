// Each browser gets its own random number, so every visitor sees only
// their own changes. It is not a name, an email or a login.
const KEY = "quant-shift-planner-visitor";
let visitor: string | null = null;

export function getVisitor() {
  if (visitor) return visitor;
  try {
    visitor = localStorage.getItem(KEY);
    if (!visitor) {
      visitor = crypto.randomUUID();
      localStorage.setItem(KEY, visitor);
    }
  } catch {
    // The browser does not allow storage: the number lasts until the reload.
    visitor ??= crypto.randomUUID();
  }
  return visitor;
}
