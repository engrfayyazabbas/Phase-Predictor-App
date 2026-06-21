import React, { useRef, useState, useEffect } from 'react';
import { PhaseRegion, Point } from '../types';

interface PhaseDiagramProps {
  elementA: string;
  elementB: string;
  compositionB: number;
  temperature: number;
  temperatureRange: { min: number; max: number };
  regions: PhaseRegion[];
  onChangePoint: (compB: number, temp: number) => void;
}

// Ray-casting point-in-polygon algorithm for finding the current active region on client
function isPointInPolygon(p: Point, polygon: Point[]): boolean {
  let isInside = false;
  const n = polygon.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y;
    const xj = polygon[j].x, yj = polygon[j].y;
    
    const intersect = ((yi > p.y) !== (yj > p.y)) &&
      (p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi);
    if (intersect) isInside = !isInside;
  }
  return isInside;
}

export function PhaseDiagram({
  elementA,
  elementB,
  compositionB,
  temperature,
  temperatureRange,
  regions,
  onChangePoint,
}: PhaseDiagramProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoverRegion, setHoverRegion] = useState<PhaseRegion | null>(null);
  const [currentActiveRegion, setCurrentActiveRegion] = useState<PhaseRegion | null>(null);

  const minTemp = temperatureRange.min;
  const maxTemp = temperatureRange.max;

  // SVG Size Definitions
  const viewBoxWidth = 600;
  const viewBoxHeight = 400;
  const padding = { top: 30, right: 40, bottom: 50, left: 60 };
  const chartWidth = viewBoxWidth - padding.left - padding.right;
  const chartHeight = viewBoxHeight - padding.top - padding.bottom;

  // Convert logical units (composition %, temp °C) to SVG viewport coordinates
  const toSvgCoords = (comp: number, temp: number) => {
    const x = padding.left + (comp / 100) * chartWidth;
    // Y is inverted in SVG (0 is top)
    const tempPercent = (temp - minTemp) / (maxTemp - minTemp);
    const y = padding.top + (1 - tempPercent) * chartHeight;
    return { x, y };
  };

  // Convert SVG client coords to logical units
  const handleSvgInteraction = (clientX: number, clientY: number) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    
    // Scale client coords to viewBox coordinate space
    const scaleX = viewBoxWidth / rect.width;
    const scaleY = viewBoxHeight / rect.height;
    
    const vx = (clientX - rect.left) * scaleX;
    const vy = (clientY - rect.top) * scaleY;

    // Convert from pixel space to mathematical properties
    let comp = ((vx - padding.left) / chartWidth) * 100;
    let temp = minTemp + (1 - (vy - padding.top) / chartHeight) * (maxTemp - minTemp);

    // Closures and clamping
    comp = Math.max(0, Math.min(100, Math.round(comp * 10) / 10));
    temp = Math.max(minTemp, Math.min(maxTemp, Math.round(temp)));

    onChangePoint(comp, temp);
  };

  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    setIsDragging(true);
    handleSvgInteraction(e.clientX, e.clientY);
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isDragging) {
      handleSvgInteraction(e.clientX, e.clientY);
    }
    // Update hover region
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = viewBoxWidth / rect.width;
    const scaleY = viewBoxHeight / rect.height;
    const vx = (e.clientX - rect.left) * scaleX;
    const vy = (e.clientY - rect.top) * scaleY;
    
    const comp = ((vx - padding.left) / chartWidth) * 100;
    const temp = minTemp + (1 - (vy - padding.top) / chartHeight) * (maxTemp - minTemp);

    const found = regions.find(r => isPointInPolygon({ x: comp, y: temp }, r.points));
    setHoverRegion(found || null);
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent<SVGSVGElement>) => {
    setIsDragging(true);
    if (e.touches[0]) {
      handleSvgInteraction(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<SVGSVGElement>) => {
    if (isDragging && e.touches[0]) {
      handleSvgInteraction(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  // Determine which region contains the current crosshair coordinates
  useEffect(() => {
    const found = regions.find(r => isPointInPolygon({ x: compositionB, y: temperature }, r.points));
    setCurrentActiveRegion(found || null);
  }, [compositionB, temperature, regions]);

  // Generate color palette based on label
  const getColorForLabel = (label: string) => {
    const cleaned = label.toLowerCase();
    if (cleaned.includes('l') && !cleaned.includes('+') && !cleaned.includes('solid')) {
      // Liquid phase
      return { fill: 'rgba(56, 189, 248, 0.25)', stroke: '#0284c7' }; // sky blue
    }
    if (cleaned.includes('α') || cleaned.includes('alpha')) {
      return { fill: 'rgba(45, 212, 191, 0.25)', stroke: '#0d9488' }; // teal
    }
    if (cleaned.includes('β') || cleaned.includes('beta')) {
      return { fill: 'rgba(251, 146, 60, 0.25)', stroke: '#ea580c' }; // orange
    }
    if (cleaned.includes('γ') || cleaned.includes('gamma')) {
      return { fill: 'rgba(167, 139, 250, 0.25)', stroke: '#7c3aed' }; // purple
    }
    if (cleaned.includes('ϵ') || cleaned.includes('epsilon') || cleaned.includes('ε')) {
      return { fill: 'rgba(236, 72, 153, 0.25)', stroke: '#db2777' }; // pink
    }
    if (cleaned.includes('+')) {
      // Two phase fields are hatched or represented in neutral cool slates
      return { fill: 'rgba(148, 163, 184, 0.15)', stroke: '#64748b' }; // slate
    }
    // Default distinct colors
    return { fill: 'rgba(234, 179, 8, 0.2)', stroke: '#ca8a04' }; // yellow
  };

  // Grid Ticks
  const xTicks = [0, 20, 40, 60, 80, 100];
  const yTicks = Array.from({ length: 6 }, (_, i) => minTemp + (i * (maxTemp - minTemp)) / 5);

  const crosshair = toSvgCoords(compositionB, temperature);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-lg font-medium font-title text-gray-900">
            Interactive Phase Diagram
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Drag on the chart or use sliders to explore phases. Click to set analyzer pin.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="bg-gray-55 px-2.5 py-1 rounded-md text-gray-700 flex items-center gap-1.5 border border-gray-100">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Position: {(100 - compositionB).toFixed(1)}% {elementA} - {compositionB}% {elementB}</span>
          </div>
          <div className="bg-gray-55 px-2.5 py-1 rounded-md text-gray-700 border border-gray-100">
            Temp: {temperature}°C
          </div>
        </div>
      </div>

      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
          className="w-full h-auto cursor-crosshair select-none bg-slate-50/30 rounded-xl border border-gray-100"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleMouseUpOrLeave}
          id="phase-diagram-svg"
        >
          {/* Grid lines - X axis */}
          {xTicks.map((tick) => {
            const coord = toSvgCoords(tick, minTemp);
            return (
              <g key={`x-grid-${tick}`}>
                <line
                  x1={coord.x}
                  y1={padding.top}
                  x2={coord.x}
                  y2={padding.top + chartHeight}
                  stroke="#e2e8f0"
                  strokeDasharray="4,4"
                  strokeWidth={1}
                />
                <text
                  x={coord.x}
                  y={padding.top + chartHeight + 20}
                  textAnchor="middle"
                  className="fill-gray-400 text-[10px] font-mono"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Grid lines - Y axis */}
          {yTicks.map((tick) => {
            const coord = toSvgCoords(0, tick);
            return (
              <g key={`y-grid-${tick}`}>
                <line
                  x1={padding.left}
                  y1={coord.y}
                  x2={padding.left + chartWidth}
                  y2={coord.y}
                  stroke="#e2e8f0"
                  strokeDasharray="4,4"
                  strokeWidth={1}
                />
                <text
                  x={padding.left - 10}
                  y={coord.y + 4}
                  textAnchor="end"
                  className="fill-gray-400 text-[10px] font-mono"
                >
                  {Math.round(tick)}
                </text>
              </g>
            );
          })}

          {/* Phase Regions (Polygons) */}
          {regions.map((region, i) => {
            const color = getColorForLabel(region.label);
            const isHovered = hoverRegion?.label === region.label;
            const isActive = currentActiveRegion?.label === region.label;

            // Generate polygon point string
            const pointsStr = region.points
              .map((p) => {
                const c = toSvgCoords(p.x, p.y);
                return `${c.x},${c.y}`;
              })
              .join(' ');

            return (
              <g key={`region-${region.label}-${i}`}>
                <polygon
                  points={pointsStr}
                  fill={color.fill}
                  stroke={color.stroke}
                  strokeWidth={isHovered || isActive ? 2 : 1.2}
                  className="transition-all duration-155"
                  style={{
                    opacity: isHovered ? 0.9 : isActive ? 0.8 : 0.65,
                    cursor: 'pointer',
                  }}
                />
                {/* Center Label for the Region */}
                {region.points.length > 2 && (() => {
                  // Basic centroid calculation
                  let sumX = 0;
                  let sumY = 0;
                  region.points.forEach((p) => {
                    sumX += p.x;
                    sumY += p.y;
                  });
                  const centroid = toSvgCoords(sumX / region.points.length, sumY / region.points.length);
                  return (
                    <text
                      x={centroid.x}
                      y={centroid.y + 4}
                      textAnchor="middle"
                      className="text-[11px] font-bold fill-slate-700 pointer-events-none drop-shadow-sm select-none"
                    >
                      {region.label}
                    </text>
                  );
                })()}
              </g>
            );
          })}

          {/* Main Axes Lines */}
          <line
            x1={padding.left}
            y1={padding.top}
            x2={padding.left}
            y2={padding.top + chartHeight}
            stroke="#94a3b8"
            strokeWidth={1.5}
          />
          <line
            x1={padding.left}
            y1={padding.top + chartHeight}
            x2={padding.left + chartWidth}
            y2={padding.top + chartHeight}
            stroke="#94a3b8"
            strokeWidth={1.5}
          />
          <line
            x1={padding.left + chartWidth}
            y1={padding.top}
            x2={padding.left + chartWidth}
            y2={padding.top + chartHeight}
            stroke="#94a3b8"
            strokeWidth={1.5}
          />

          {/* Axis Labels */}
          <text
            x={padding.left + chartWidth / 2}
            y={padding.top + chartHeight + 38}
            textAnchor="middle"
            className="fill-gray-650 text-[11px] font-medium tracking-wide"
          >
            Composition (Atomic % of {elementB})
          </text>
          <text
            x={35}
            y={padding.top + chartHeight / 2}
            textAnchor="middle"
            transform={`rotate(-90 20 ${padding.top + chartHeight / 2})`}
            className="fill-gray-650 text-[11px] font-medium tracking-wide"
          >
            Temperature (°C)
          </text>

          {/* Crosshair lines for currently analyze pin */}
          {crosshair.x >= padding.left &&
            crosshair.x <= padding.left + chartWidth &&
            crosshair.y >= padding.top &&
            crosshair.y <= padding.top + chartHeight && (
              <g>
                <line
                  x1={padding.left}
                  y1={crosshair.y}
                  x2={padding.left + chartWidth}
                  y2={crosshair.y}
                  stroke="#ef4444"
                  strokeWidth={1}
                  strokeDasharray="2,2"
                  className="opacity-60"
                />
                <line
                  x1={crosshair.x}
                  y1={padding.top}
                  x2={crosshair.x}
                  y2={padding.top + chartHeight}
                  stroke="#ef4444"
                  strokeWidth={1}
                  strokeDasharray="2,2"
                  className="opacity-60"
                />
                {/* Active Pin Dot */}
                <circle
                  cx={crosshair.x}
                  cy={crosshair.y}
                  r={5}
                  fill="#ef4444"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                  className="shadow-md drop-shadow-sm pointer-events-none"
                />
                <circle
                  cx={crosshair.x}
                  cy={crosshair.y}
                  r={10}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth={1}
                  className="animate-ping opacity-30 pointer-events-none"
                />
              </g>
            )}
        </svg>

        {/* Floating Tooltips or Real-time info card */}
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-100">
          <div>
            <span className="text-gray-500 font-medium">Crosshair Phase Field:</span>{' '}
            <span className="font-bold text-gray-800">
              {currentActiveRegion ? `${currentActiveRegion.label} — ${currentActiveRegion.description}` : 'Undefined or boundary state'}
            </span>
          </div>
          {hoverRegion && hoverRegion.label !== currentActiveRegion?.label && (
            <div className="text-gray-660 italic">
              Hovered Zone:{' '}
              <span className="font-bold text-slate-600">
                {hoverRegion.label} ({hoverRegion.description})
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
