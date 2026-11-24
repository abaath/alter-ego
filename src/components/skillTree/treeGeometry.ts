// Pure SVG geometry for organic, tapering tree limbs (no React).

export interface Point {
  x: number
  y: number
}

/** A cubic Bezier curve from p0 to p3 with control points p1 and p2. */
export interface Cubic {
  p0: Point
  p1: Point
  p2: Point
  p3: Point
}

const round = (value: number) => Number(value.toFixed(2))

export function pointAt({ p0, p1, p2, p3 }: Cubic, t: number): Point {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return {
    x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
  }
}

/** Direction of travel at t (unit length). Falls back to the p0 to p3 direction where the curve is degenerate. */
function directionAt({ p0, p1, p2, p3 }: Cubic, t: number): Point {
  const u = 1 - t
  const dx = 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x)
  const dy = 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y)
  const length = Math.hypot(dx, dy)
  if (length > 1e-6) return { x: dx / length, y: dy / length }
  const fx = p3.x - p0.x
  const fy = p3.y - p0.y
  const fallback = Math.hypot(fx, fy) || 1
  return { x: fx / fallback, y: fy / fallback }
}

/** steps + 1 evenly spaced (by t) points from p0 to p3. */
export function sampleCubic(curve: Cubic, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => pointAt(curve, i / steps))
}

/** Linear taper from startWidth (t = 0) to endWidth (t = 1). */
export function widthAt(t: number, startWidth: number, endWidth: number): number {
  return startWidth + (endWidth - startWidth) * t
}

/**
 * A filled shape around the curve whose width shrinks smoothly from startWidth to endWidth.
 * Left edge from p0 to p3, then the right edge back from p3 to p0, then closed.
 */
export function taperedRibbon(curve: Cubic, startWidth: number, endWidth: number, steps = 16): string {
  const left: Point[] = []
  const right: Point[] = []
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const point = pointAt(curve, t)
    const direction = directionAt(curve, t)
    const half = widthAt(t, startWidth, endWidth) / 2
    const normal = { x: -direction.y, y: direction.x }
    left.push({ x: point.x + normal.x * half, y: point.y + normal.y * half })
    right.push({ x: point.x - normal.x * half, y: point.y - normal.y * half })
  }
  const outline = [...left, ...right.reverse()].map((p) => `${round(p.x)} ${round(p.y)}`)
  return `M ${outline[0]} L ${outline.slice(1).join(' L ')} Z`
}

/** The curve's centre line as an SVG path (used for the bright inner vein). */
export function cubicPath({ p0, p1, p2, p3 }: Cubic): string {
  const f = (p: Point) => `${round(p.x)} ${round(p.y)}`
  return `M ${f(p0)} C ${f(p1)}, ${f(p2)}, ${f(p3)}`
}
