import { useState, useId } from 'react'
import { TrendingUp, Dumbbell } from 'lucide-react'
import type { ChartDataPoint, ProgressMetric } from '../types'

interface ProgressLineChartProps {
  data: ChartDataPoint[]
  metric: ProgressMetric
  unit: string
  exerciseName?: string
}

export const ProgressLineChart = ({
  data,
  metric,
  unit,
  exerciseName = 'Exercise',
}: ProgressLineChartProps) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const gradientId = useId()

  // ─── Empty State ─────────────────────────────────────────────────────────────
  if (!data || data.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-8 text-center backdrop-blur-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800/60 border border-zinc-700/60 text-zinc-400 mb-3">
          <Dumbbell className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-semibold text-zinc-200">No workout history in this period</h3>
        <p className="mt-1 text-xs text-zinc-500 max-w-sm mx-auto">
          Complete workouts with {exerciseName} to track progressive overload charts and metrics.
        </p>
      </div>
    )
  }

  // ─── Single Data Point State ────────────────────────────────────────────────
  // Avoids misleading straight horizontal or diagonal lines
  if (data.length === 1) {
    const pt = data[0]
    return (
      <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-6 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            {metric === 'estimated1rm' ? 'Estimated 1RM' : metric.toUpperCase()} Trend
          </span>
          <span className="text-[11px] font-medium text-zinc-500">1 completed workout</span>
        </div>

        <div className="flex flex-col items-center justify-center py-8">
          <div className="relative flex items-center justify-center">
            {/* Pulsing ring */}
            <span className="absolute h-16 w-16 rounded-full bg-emerald-500/10 animate-ping" />
            <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 shadow-lg shadow-emerald-950/50">
              <TrendingUp className="h-6 w-6" />
            </div>
          </div>

          <div className="mt-4 text-center">
            <span className="text-3xl font-extrabold text-zinc-100 font-mono tracking-tight">
              {pt.formattedValue}
            </span>
            <p className="text-xs text-emerald-400 font-medium mt-1">
              Baseline recorded on {pt.displayDate}
            </p>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              {pt.workoutName} · {pt.bestSetSummary}
            </p>
          </div>
          <p className="text-[11px] text-zinc-500 mt-4 max-w-xs text-center">
            Log another workout to see your progress curve and trends unfold.
          </p>
        </div>
      </div>
    )
  }

  // ─── Multiple Points Chart Calculations ─────────────────────────────────────
  const width = 600
  const height = 240
  const paddingLeft = 45
  const paddingRight = 20
  const paddingTop = 25
  const paddingBottom = 35

  const chartWidth = width - paddingLeft - paddingRight
  const chartHeight = height - paddingTop - paddingBottom

  const values = data.map((d) => d.value)
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)

  // Add 10% breathing room to min and max
  const range = rawMax - rawMin || 1
  const yMin = Math.max(0, Math.floor(rawMin - range * 0.1))
  const yMax = Math.ceil(rawMax + range * 0.1)
  const ySpan = yMax - yMin || 1

  // Compute (x, y) coordinates for each point
  const points = data.map((d, i) => {
    const x = paddingLeft + (i / (data.length - 1)) * chartWidth
    const y = paddingTop + chartHeight - ((d.value - yMin) / ySpan) * chartHeight
    return { x, y, dataPoint: d }
  })

  // Build SVG path strings
  // Line path
  const linePath = points.reduce((acc, pt, i) => {
    return i === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`
  }, '')

  // Area under line
  const areaPath = `
    ${linePath}
    L ${points[points.length - 1].x},${paddingTop + chartHeight}
    L ${points[0].x},${paddingTop + chartHeight}
    Z
  `

  // 3 horizontal gridlines (min, mid, max)
  const yMid = Math.round((yMin + yMax) / 2)
  const gridLines = [
    { val: yMax, y: paddingTop },
    { val: yMid, y: paddingTop + chartHeight / 2 },
    { val: yMin, y: paddingTop + chartHeight },
  ]

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 sm:p-5 backdrop-blur-sm relative">
      {/* Header with Title and Unit */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            {metric === 'estimated1rm' ? 'Estimated 1RM' : metric.toUpperCase()} Trend
          </span>
          <span className="text-[10px] text-zinc-500 font-mono">({unit})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-medium text-zinc-400">
            {data.length} sessions
          </span>
        </div>
      </div>

      {/* SVG Chart */}
      <div className="w-full aspect-[2.5/1] sm:aspect-[2.8/1] relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
              <stop offset="85%" stopColor="#10b981" stopOpacity="0.02" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </linearGradient>
            <filter id={`glow-${gradientId}`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Grid lines and Y labels */}
          {gridLines.map((gl, i) => (
            <g key={i}>
              <line
                x1={paddingLeft}
                y1={gl.y}
                x2={width - paddingRight}
                y2={gl.y}
                stroke="#27272a"
                strokeDasharray={i === 1 ? '4 4' : undefined}
                strokeWidth={1}
              />
              <text
                x={paddingLeft - 8}
                y={gl.y + 3}
                textAnchor="end"
                className="text-[9px] fill-zinc-500 font-mono select-none"
              >
                {gl.val >= 1000 ? `${(gl.val / 1000).toFixed(1)}k` : gl.val}
              </text>
            </g>
          ))}

          {/* Area fill */}
          <path d={areaPath} fill={`url(#${gradientId})`} />

          {/* Line stroke */}
          <path
            d={linePath}
            fill="none"
            stroke="#10b981"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data Points & Interactive Touch/Click Targets */}
          {points.map((pt, i) => {
            const isHovered = hoveredIdx === i
            return (
              <g
                key={i}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onClick={() => setHoveredIdx(i)}
              >
                {/* Large transparent hover target */}
                <circle cx={pt.x} cy={pt.y} r={16} fill="transparent" />

                {/* Point circle */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 3.5}
                  fill={isHovered ? '#10b981' : '#047857'}
                  stroke="#18181b"
                  strokeWidth={isHovered ? 3 : 2}
                  className="transition-all duration-150"
                  filter={isHovered ? `url(#glow-${gradientId})` : undefined}
                />
              </g>
            )
          })}

          {/* X Axis Date Labels */}
          {points.map((pt, i) => {
            // Show dates with intelligent density: first, last, and evenly spaced
            const total = points.length
            const shouldShow =
              i === 0 ||
              i === total - 1 ||
              (total <= 8 && i % 2 === 0) ||
              (total > 8 && i % Math.ceil(total / 5) === 0)

            if (!shouldShow) return null

            return (
              <text
                key={i}
                x={pt.x}
                y={paddingTop + chartHeight + 18}
                textAnchor="middle"
                className="text-[10px] fill-zinc-500 font-medium select-none"
              >
                {pt.dataPoint.displayDate}
              </text>
            )
          })}
        </svg>
      </div>

      {/* Floating Active Tooltip */}
      {activePoint && (
        <div
          className="absolute z-20 pointer-events-none -translate-x-1/2 rounded-lg border border-zinc-700/80 bg-zinc-900/95 px-3 py-2 shadow-xl shadow-black/60 backdrop-blur-md transition-all duration-75"
          style={{
            left: `${(activePoint.x / width) * 100}%`,
            top: `${Math.max(10, (activePoint.y / height) * 100 - 32)}%`,
          }}
        >
          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-400">
            <span>{activePoint.dataPoint.displayDate}</span>
            <span className="text-zinc-600">•</span>
            <span className="text-zinc-300 truncate max-w-[120px]">
              {activePoint.dataPoint.workoutName}
            </span>
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-sm font-bold text-emerald-400 font-mono">
              {activePoint.dataPoint.formattedValue}
            </span>
          </div>
          <p className="text-[10px] text-zinc-400 mt-0.5">
            Best set: {activePoint.dataPoint.bestSetSummary}
          </p>
        </div>
      )}
    </div>
  )
}
