/** Volume goes down in quarters and wraps from silence to full. */
export function nextVolume(value: number): number {
  const step = Math.round(value * 4);
  return (step <= 0 ? 4 : step - 1) / 4;
}
