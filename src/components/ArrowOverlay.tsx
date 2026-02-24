import { useMemo } from "react";

export interface CardPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DependencyConnection {
  fromId: string;
  toId: string;
  color: string;
}

interface ArrowOverlayProps {
  width: number;
  height: number;
  positions: Record<string, CardPosition>;
  connections: DependencyConnection[];
  hoveredId: string | null;
}

const getPath = (from: CardPosition, to: CardPosition) => {
  const startX = from.x + from.width / 2;
  const startY = from.y + from.height;
  const endX = to.x + to.width / 2;
  const endY = to.y;
  const distanceY = Math.max(36, Math.abs(endY - startY) * 0.45);
  const controlY1 = startY + distanceY;
  const controlY2 = endY - distanceY;

  return `M ${startX} ${startY} C ${startX} ${controlY1}, ${endX} ${controlY2}, ${endX} ${endY}`;
};

const DIMMED_COLOR = "#2a3144";
const DIMMED_OPACITY = 0.5;

export function ArrowOverlay({
  width,
  height,
  positions,
  connections,
  hoveredId,
}: ArrowOverlayProps) {
  const visibleConnections = useMemo(
    () =>
      connections.filter(
        (connection) =>
          positions[connection.fromId] && positions[connection.toId],
      ),
    [connections, positions],
  );

  if (visibleConnections.length === 0) {
    return null;
  }

  return (
    <svg
      className="pointer-events-none absolute inset-0 z-0"
      width={Math.max(width, 1)}
      height={Math.max(height, 1)}
    >
      <defs />

      {visibleConnections.map((connection) => {
        const from = positions[connection.fromId];
        const to = positions[connection.toId];
        const startX = from.x + from.width / 2;
        const startY = from.y + from.height;
        const endX = to.x + to.width / 2;
        const endY = to.y;

        const isActive =
          hoveredId !== null &&
          (connection.fromId === hoveredId || connection.toId === hoveredId);

        const colorName = getColorName(connection.color);
        const activeColor = getActiveColor(connection.color);

        return (
          <g
            key={`${connection.fromId}-${connection.toId}`}
            style={{
              transition: "opacity 0.35s ease, filter 0.35s ease",
              opacity: isActive ? 1 : DIMMED_OPACITY,
            }}
          >
            <path
              d={getPath(from, to)}
              stroke={isActive ? activeColor : DIMMED_COLOR}
              strokeWidth={isActive ? 2.5 : 1.5}
              fill="none"
              markerEnd={
                isActive
                  ? `url(#arrowhead-${colorName})`
                  : "url(#arrowhead-dimmed)"
              }
              style={{
                transition:
                  "stroke 0.35s ease, stroke-width 0.35s ease, filter 0.35s ease",
                filter: isActive
                  ? `drop-shadow(0 0 6px ${activeColor})`
                  : undefined,
              }}
            />
            <circle
              cx={startX}
              cy={startY}
              r={isActive ? 3 : 2}
              fill={isActive ? activeColor : DIMMED_COLOR}
              style={{ transition: "fill 0.35s ease, r 0.35s ease" }}
            />
            <circle
              cx={endX}
              cy={endY}
              r={isActive ? 3 : 2}
              fill={isActive ? activeColor : DIMMED_COLOR}
              style={{ transition: "fill 0.35s ease, r 0.35s ease" }}
            />
          </g>
        );
      })}
    </svg>
  );
}

function getColorName(hex: string): string {
  if (hex === "#10b981" || hex === "#34d399") return "emerald";
  if (hex === "#3b82f6" || hex === "#60a5fa") return "blue";
  if (hex === "#f59e0b" || hex === "#fbbf24") return "amber";
  return "slate";
}

function getActiveColor(hex: string): string {
  if (hex === "#10b981" || hex === "#34d399") return "#34d399";
  if (hex === "#3b82f6" || hex === "#60a5fa") return "#60a5fa";
  if (hex === "#f59e0b" || hex === "#fbbf24") return "#fbbf24";
  return "#94a3b8";
}
