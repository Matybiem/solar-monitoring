export interface Point {
  x: number;
  y: number;
}

/**
 * Curva suave que no sobrepasa los datos (interpolación monótona en x, Fritsch–Carlson):
 * evita los "rebotes" de una spline normal entre horas con temperaturas parecidas.
 */
export function monotonePath(points: readonly Point[]): string {
  const n = points.length;
  const first = points[0];
  if (!first) return '';
  if (n === 1) return `M${first.x},${first.y}`;

  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const a = points[i] as Point;
    const b = points[i + 1] as Point;
    dx.push(b.x - a.x);
    slope.push((b.y - a.y) / (b.x - a.x));
  }

  const tangent: number[] = new Array<number>(n).fill(0);
  tangent[0] = slope[0] as number;
  tangent[n - 1] = slope[n - 2] as number;
  for (let i = 1; i < n - 1; i++) {
    const m0 = slope[i - 1] as number;
    const m1 = slope[i] as number;
    if (m0 * m1 <= 0) {
      tangent[i] = 0;
    } else {
      const w0 = (dx[i - 1] as number) + 2 * (dx[i] as number);
      const w1 = 2 * (dx[i - 1] as number) + (dx[i] as number);
      tangent[i] = (w0 + w1) / (w0 / m0 + w1 / m1);
    }
  }

  let d = `M${first.x},${first.y}`;
  for (let i = 0; i < n - 1; i++) {
    const a = points[i] as Point;
    const b = points[i + 1] as Point;
    const h = (dx[i] as number) / 3;
    d += `C${a.x + h},${a.y + h * (tangent[i] as number)},${b.x - h},${b.y - h * (tangent[i + 1] as number)},${b.x},${b.y}`;
  }
  return d;
}
