import type { VisualCell } from "@brain-brawl/shared";
import { useId } from "react";

function SingleShapeSvg({
  shape,
  color,
  fill,
  rotationDeg,
  size,
  patternId,
}: {
  shape: VisualCell["shape"];
  color: string;
  fill: VisualCell["fill"];
  rotationDeg: number;
  size: number;
  patternId: string;
}) {
  const fillAttr =
    fill === "solid" ? color : fill === "striped" ? `url(#${patternId})` : "transparent";
  const strokeWidth = fill === "outline" ? 3.2 : 2.2;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      style={{ transform: `rotate(${rotationDeg}deg)` }}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <pattern
          id={patternId}
          width="6"
          height="6"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke={color} strokeWidth="3" />
        </pattern>
      </defs>

      {shape === "circle" && (
        <circle cx="20" cy="20" r="14" fill={fillAttr} stroke={color} strokeWidth={strokeWidth} />
      )}
      {shape === "square" && (
        <rect
          x="7"
          y="7"
          width="26"
          height="26"
          rx="4"
          fill={fillAttr}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      )}
      {shape === "triangle" && (
        <polygon
          points="20,5 35,33 5,33"
          strokeLinejoin="round"
          fill={fillAttr}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      )}
      {shape === "diamond" && (
        <polygon
          points="20,4 35,20 20,36 5,20"
          strokeLinejoin="round"
          fill={fillAttr}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      )}
      {shape === "hexagon" && (
        <polygon
          points="20,4 34,12 34,28 20,36 6,28 6,12"
          strokeLinejoin="round"
          fill={fillAttr}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      )}
      {shape === "star" && (
        <polygon
          points="20,4 24.5,14 35.5,15.5 27.5,23 29.5,34 20,28.5 10.5,34 12.5,23 4.5,15.5 15.5,14"
          strokeLinejoin="round"
          fill={fillAttr}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      )}
    </svg>
  );
}

export function VisualShapeCell({
  cell,
  compact = false,
}: {
  cell: VisualCell;
  compact?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const count = Math.max(1, Math.min(4, cell.count || 1));
  const size =
    count === 1 ? (compact ? 30 : 38) : count === 2 ? (compact ? 20 : 24) : compact ? 16 : 20;

  return (
    <div
      className={
        count === 1
          ? "flex items-center justify-center"
          : count === 2
          ? "flex items-center justify-center gap-1.5"
          : "grid grid-cols-2 place-items-center gap-1"
      }
      aria-label={`${count} ${cell.fill} ${cell.shape}`}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <SingleShapeSvg
          key={idx}
          shape={cell.shape}
          color={cell.color}
          fill={cell.fill}
          rotationDeg={cell.rotationDeg}
          size={size}
          patternId={`pat-${uid}-${idx}`}
        />
      ))}
    </div>
  );
}
