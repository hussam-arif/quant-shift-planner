// Red below the minimum, yellow when it is close, green when there is room.
export const spareColor = (spare: number) =>
  spare < 0
    ? "bg-short text-night"
    : spare <= 2
      ? "bg-tight-lit text-night"
      : "bg-ok/20 text-ok";
export const spareText = (spare: number) =>
  spare < 0 ? `${-spare} too few` : String(spare);
