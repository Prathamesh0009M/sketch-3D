import { Shape, type Point2D } from "../shapes/Shape";
import { Rectangle } from "../shapes/Rectangle";
import { Square } from "../shapes/Square";
import { Circle } from "../shapes/Circle";

export const PROJECT_EXTENSION = "pra";

function formatNumber(value: number): string {
  return value.toFixed(2);
}

function parseNumber(value: string): number {
  return Number.parseFloat(value);
}

function createPoint(x: number, y: number): Point2D {
  return { x, y };
}

export function serializeProject(shapes: Shape[]): string {
  return shapes
    .map((shape) => {
      if (shape instanceof Rectangle) {
        const pts = shape.getControlPoints();
        return `RECTANGLE ${formatNumber(pts[0].x)} ${formatNumber(pts[0].y)} ${formatNumber(pts[2].x)} ${formatNumber(pts[2].y)}`;
      }

      if (shape instanceof Square) {
        const pts = shape.getControlPoints();
        return `SQUARE ${formatNumber(pts[0].x)} ${formatNumber(pts[0].y)} ${formatNumber(pts[2].x)} ${formatNumber(pts[2].y)}`;
      }

      if (shape instanceof Circle) {
        const pts = shape.getControlPoints();
        const center = pts[0];
        const radiusPoint = pts[1];
        const radius = Math.max(1, Math.round(Math.sqrt((radiusPoint.x - center.x) ** 2 + (radiusPoint.y - center.y) ** 2)));
        return `CIRCLE ${formatNumber(center.x)} ${formatNumber(center.y)} ${radius}`;
      }

      return "";
    })
    .filter(Boolean)
    .join("\n");
}

export function deserializeProject(content: string): Shape[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map(parseShapeLine)
    .filter((shape): shape is Shape => shape !== null);
}

function parseShapeLine(line: string): Shape | null {
  const parts = line.split(/\s+/);
  const type = parts[0].toUpperCase();

  if (type === "RECTANGLE" && parts.length === 5) {
    const [_, x1, y1, x2, y2] = parts;
    return new Rectangle(createPoint(parseNumber(x1), parseNumber(y1)), createPoint(parseNumber(x2), parseNumber(y2)));
  }

  if (type === "SQUARE" && parts.length === 5) {
    const [_, x1, y1, x2, y2] = parts;
    return new Square(createPoint(parseNumber(x1), parseNumber(y1)), createPoint(parseNumber(x2), parseNumber(y2)));
  }

  if (type === "CIRCLE" && parts.length === 4) {
    const [_, cx, cy, radius] = parts;
    const center = createPoint(parseNumber(cx), parseNumber(cy));
    const radiusPoint = createPoint(center.x + parseNumber(radius), center.y);
    return new Circle(center, radiusPoint);
  }

  return null;
}
