import { palette } from './tokens'

/**
 * Thème Recharts aligné sur le design system. S'utilise par décomposition :
 *
 *   <BarChart data={…}>
 *     {chartDefs()}
 *     <CartesianGrid {...chartTheme.grid} />
 *     <XAxis dataKey="week" {...chartTheme.axis} />
 *     <YAxis {...chartTheme.axis} />
 *     <Tooltip {...chartTheme.tooltip} cursor={chartTheme.cursorBar} />
 *     <Bar dataKey="n" fill={chartFill.bar} {...chartTheme.bar} />
 *   </BarChart>
 *
 * Règles : grille horizontale seule, axes sans trait, chiffres en texte
 * secondaire, une seule couleur de marque par série (dégradé discret),
 * pas d'effet décoratif à l'intérieur des graphiques.
 */

/** Séries successives d'un graphique multi-séries. */
export const chartSeries = [palette.primary, palette.primaryLight, palette.info, palette.success, palette.warning] as const

/** Entrée des séries : montée douce, désactivée si l'OS demande moins d'animations. */
const prefersReducedMotion =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const chartAnimation = {
  isAnimationActive: !prefersReducedMotion,
  animationDuration: 750,
  animationEasing: 'ease-out' as const,
}

export const chartTheme = {
  grid: { stroke: palette.line, strokeDasharray: '4 4', vertical: false },
  axis: {
    tick: { fontSize: 11, fill: palette.muted },
    axisLine: false,
    tickLine: false,
    tickMargin: 8,
  },
  tooltip: {
    contentStyle: {
      borderRadius: 12,
      border: `1px solid ${palette.line}`,
      boxShadow: '0 18px 40px -12px rgb(23 32 51 / 0.16)',
      fontSize: 12,
      padding: '8px 12px',
    },
    labelStyle: { color: palette.ink, fontWeight: 600, marginBottom: 2 },
    itemStyle: { color: palette.primary, padding: 0 },
  },
  cursorBar: { fill: palette.primarySoft, opacity: 0.7 },
  cursorLine: { stroke: palette.lineStrong, strokeWidth: 1 },
  bar: { radius: [6, 6, 0, 0] as [number, number, number, number], maxBarSize: 40, ...chartAnimation },
  area: {
    type: 'monotone' as const,
    stroke: palette.primary,
    strokeWidth: 2.5,
    dot: false,
    activeDot: { r: 5, strokeWidth: 2, stroke: '#FFFFFF', fill: palette.primary },
    ...chartAnimation,
  },
} as const

/** Références des dégradés déclarés par chartDefs(). */
export const chartFill = {
  bar: 'url(#ce-chart-bar)',
  area: 'url(#ce-chart-area)',
} as const

/** Dégradés à placer comme premier enfant du graphique. */
export function chartDefs() {
  return (
    <defs>
      <linearGradient id="ce-chart-bar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={palette.primaryLight} />
        <stop offset="100%" stopColor={palette.primary} />
      </linearGradient>
      <linearGradient id="ce-chart-area" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={palette.primary} stopOpacity={0.28} />
        <stop offset="100%" stopColor={palette.primary} stopOpacity={0} />
      </linearGradient>
    </defs>
  )
}
