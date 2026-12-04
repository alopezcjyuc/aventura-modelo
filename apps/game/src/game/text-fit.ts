/**
 * Ajuste de tipografía para que un texto nunca tape otros controles.
 *
 * `fitFontSize` reduce el tamaño de letra hasta que el texto quepa en la altura
 * disponible. La medición se inyecta para poder probar la lógica sin Phaser.
 */
export function fitFontSize(
  measure: (size: number) => number,
  maxHeight: number,
  startSize: number,
  minSize = 12,
): number {
  if (maxHeight <= 0) return minSize;
  if (startSize <= minSize) return minSize;
  let size = Math.round(startSize);
  while (size > minSize && measure(size) > maxHeight) {
    size -= 1;
  }
  return size;
}
