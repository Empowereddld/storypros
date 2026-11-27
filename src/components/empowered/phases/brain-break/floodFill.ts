export type Rgba = readonly [number, number, number, number];

export function fillRegion(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  lineMask: Uint8Array,
  startX: number,
  startY: number,
  fill: Rgba,
): boolean {
  if (startX < 0 || startY < 0 || startX >= width || startY >= height) return false;
  const startIndex = startY * width + startX;
  if (lineMask[startIndex]) return false;
  const startOffset = startIndex * 4;
  const target: Rgba = [pixels[startOffset], pixels[startOffset + 1], pixels[startOffset + 2], pixels[startOffset + 3]];
  if (target.every((channel, index) => channel === fill[index])) return false;

  const isTarget = (x: number, y: number) => {
    const index = y * width + x;
    if (lineMask[index]) return false;
    const offset = index * 4;
    return pixels[offset] === target[0] && pixels[offset + 1] === target[1] && pixels[offset + 2] === target[2] && pixels[offset + 3] === target[3];
  };
  const stack: [number, number][] = [[startX, startY]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    if (!isTarget(x, y)) continue;
    let left = x;
    while (left > 0 && isTarget(left - 1, y)) left -= 1;
    let right = x;
    while (right < width - 1 && isTarget(right + 1, y)) right += 1;

    let aboveOpen = false;
    let belowOpen = false;
    for (let scanX = left; scanX <= right; scanX += 1) {
      const offset = (y * width + scanX) * 4;
      pixels[offset] = fill[0];
      pixels[offset + 1] = fill[1];
      pixels[offset + 2] = fill[2];
      pixels[offset + 3] = fill[3];

      if (y > 0) {
        const canFillAbove = isTarget(scanX, y - 1);
        if (canFillAbove && !aboveOpen) stack.push([scanX, y - 1]);
        aboveOpen = canFillAbove;
      }
      if (y < height - 1) {
        const canFillBelow = isTarget(scanX, y + 1);
        if (canFillBelow && !belowOpen) stack.push([scanX, y + 1]);
        belowOpen = canFillBelow;
      }
    }
  }
  return true;
}
