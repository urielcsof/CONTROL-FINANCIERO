/**
 * ============================================================================
 * SIMULADOR INTERACTIVO DE ESCENARIOS CON CONTROLES DESLIZABLES EN TIEMPO REAL
 * ============================================================================
 * Permite mover sliders de precio, volumen, costo de ventas (COGS), gastos
 * operativos (OpEx), tasa fiscal y crecimiento mensual compuesto para ver al
 * instante cómo cambian la utilidad, márgenes, punto de equilibrio y caja final.
 */

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DEFAULT_SCENARIO_PARAMS } from '../data/initialData';
import {
  CurrencyCode,
  FinancialSummary,
  ScenarioParams,
  ScenarioResult,
} from '../types/finance';
import { formatCurrency, formatPercent } from '../utils/financeCalculations';

interface SimulatorViewProps {
  summary: FinancialSummary;
  params: ScenarioParams;
  result: ScenarioResult;
  currency: CurrencyCode;
  onChangeParams: (next: ScenarioParams) => void;
}

/** Escenarios preconfigurados de 1 clic para pruebas de estrés o expansión */
const SCENARIO_PRESETS: { name: string; description: string; params: ScenarioParams }[] = [
  {
    name: 'Base actual',
    description: 'Mantiene tu operación promedio sin ajustes extraordinarios',
    params: { ...DEFAULT_SCENARIO_PARAMS, monthlyGrowthPct: 0 },
  },
  {
    name: 'Optimización de margen',
    description: '+6% precio, -8% COGS y -10% en gastos operativos',
    params: {
      priceChangePct: 6,
      volumeChangePct: 0,
      cogsChangePct: -8,
      opexChangePct: -10,
      taxRatePct: 22,
      monthlyGrowthPct: 4,
      horizonMonths: 12,
    },
  },
  {
    name: 'Crecimiento agresivo',
    description: '+30% volumen con mayor inversión operativa (+20% OpEx)',
    params: {
      priceChangePct: 4,
      volumeChangePct: 30,
      cogsChangePct: -5,
      opexChangePct: 20,
      taxRatePct: 24,
      monthlyGrowthPct: 7,
      horizonMonths: 12,
    },
  },
  {
    name: 'Prueba de crisis (-30%)',
    description: 'Caída de 30% en volumen para medir resistencia de caja',
    params: {
      priceChangePct: -5,
      volumeChangePct: -30,
      cogsChangePct: 5,
      opexChangePct: -12,
      taxRatePct: 20,
      monthlyGrowthPct: -1,
      horizonMonths: 12,
    },
  },
];

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  summary,
  params,
  result,
  currency,
  onChangeParams,
}) => {
  const [simChartTab, setSimChartTab] = useState<'cash' | 'profit'>('cash');

  const updateParam = <K extends keyof ScenarioParams>(key: K, value: ScenarioParams[K]) => {
    onChangeParams({ ...params, [key]: value });
  };

  // Diferencias instantáneas entre escenario simulado y promedio real actual
  const profitDelta = result.monthlyNetProfit - summary.avgMonthlyNetProfit;
  const grossMarginDelta = result.grossMarginPct - summary.grossMarginPct;
  const netMarginDelta = result.netMarginPct - summary.netMarginPct;

  return (
    <div className="space-y-8">
      {/* Cabecera */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            Proyección interactiva en tiempo real · Base mensual promedio:{' '}
            <span className="font-mono font-medium text-slate-700 tabular-nums">
              {formatCurrency(summary.avgMonthlyRevenue, currency)}
            </span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Simulador de Escenarios y Proyecciones
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onChangeParams(DEFAULT_SCENARIO_PARAMS)}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap lg:self-auto"
        >
          <RotateCcw className="h-4 w-4" />
          Restablecer controles
        </button>
      </div>

      {/* Presets rápidos de escenarios */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SCENARIO_PRESETS.map((preset) => (
          <button
            key={preset.name}
            type="button"
            onClick={() => onChangeParams(preset.params)}
            className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-teal-600 hover:bg-teal-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <p className="text-sm font-semibold text-slate-900">{preset.name}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {preset.description}
            </p>
          </button>
        ))}
      </div>

      {/* Layout principal: Panel izquierdo de sliders + Panel derecho de impacto y gráficas */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Controles deslizables (5 columnas en escritorio) */}
        <section
          aria-label="Controles del Simulador"
          className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5"
        >
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Palancas financieras interactivas
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Desliza cada variable para observar el efecto inmediato en rentabilidad y caja.
            </p>
          </div>

          {/* Slider 1: Precio */}
          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="sl-price" className="font-medium text-slate-800">
                Variación de precio / ticket
              </label>
              <span className="font-mono text-sm font-semibold text-teal-800 tabular-nums">
                {params.priceChangePct > 0 ? '+' : ''}
                {params.priceChangePct}%
              </span>
            </div>
            <input
              id="sl-price"
              type="range"
              min={-30}
              max={50}
              step={1}
              value={params.priceChangePct}
              onChange={(e) => updateParam('priceChangePct', Number(e.target.value))}
              className="caudal-slider mt-2.5"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
              <span>-30%</span>
              <span>0%</span>
              <span>+50%</span>
            </div>
          </div>

          {/* Slider 2: Volumen */}
          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="sl-volume" className="font-medium text-slate-800">
                Volumen de ventas (unidades)
              </label>
              <span className="font-mono text-sm font-semibold text-teal-800 tabular-nums">
                {params.volumeChangePct > 0 ? '+' : ''}
                {params.volumeChangePct}%
              </span>
            </div>
            <input
              id="sl-volume"
              type="range"
              min={-40}
              max={100}
              step={1}
              value={params.volumeChangePct}
              onChange={(e) => updateParam('volumeChangePct', Number(e.target.value))}
              className="caudal-slider mt-2.5"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
              <span>-40%</span>
              <span>0%</span>
              <span>+100%</span>
            </div>
          </div>

          {/* Slider 3: Costo de Ventas COGS */}
          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="sl-cogs" className="font-medium text-slate-800">
                Costo unitario de ventas (COGS)
              </label>
              <span className="font-mono text-sm font-semibold text-teal-800 tabular-nums">
                {params.cogsChangePct > 0 ? '+' : ''}
                {params.cogsChangePct}%
              </span>
            </div>
            <input
              id="sl-cogs"
              type="range"
              min={-30}
              max={30}
              step={1}
              value={params.cogsChangePct}
              onChange={(e) => updateParam('cogsChangePct', Number(e.target.value))}
              className="caudal-slider mt-2.5"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
              <span>-30% (ahorro)</span>
              <span>0%</span>
              <span>+30%</span>
            </div>
          </div>

          {/* Slider 4: Gastos Operativos OpEx */}
          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="sl-opex" className="font-medium text-slate-800">
                Gastos operativos fijos (OpEx)
              </label>
              <span className="font-mono text-sm font-semibold text-teal-800 tabular-nums">
                {params.opexChangePct > 0 ? '+' : ''}
                {params.opexChangePct}%
              </span>
            </div>
            <input
              id="sl-opex"
              type="range"
              min={-40}
              max={60}
              step={1}
              value={params.opexChangePct}
              onChange={(e) => updateParam('opexChangePct', Number(e.target.value))}
              className="caudal-slider mt-2.5"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
              <span>-40% (recorte)</span>
              <span>0%</span>
              <span>+60%</span>
            </div>
          </div>

          {/* Slider 5: Crecimiento mensual compuesto */}
          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="sl-growth" className="font-medium text-slate-800">
                Crecimiento mensual compuesto
              </label>
              <span className="font-mono text-sm font-semibold text-teal-800 tabular-nums">
                {params.monthlyGrowthPct > 0 ? '+' : ''}
                {params.monthlyGrowthPct}% / mes
              </span>
            </div>
            <input
              id="sl-growth"
              type="range"
              min={-5}
              max={20}
              step={0.5}
              value={params.monthlyGrowthPct}
              onChange={(e) => updateParam('monthlyGrowthPct', Number(e.target.value))}
              className="caudal-slider mt-2.5"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-400">
              <span>-5%</span>
              <span>0%</span>
              <span>+20%</span>
            </div>
          </div>

          {/* Slider 6: Tasa efectiva impuestos + Horizonte */}
          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="sl-tax" className="font-medium text-slate-700">
                  Impuestos efectivos
                </label>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {params.taxRatePct}%
                </span>
              </div>
              <input
                id="sl-tax"
                type="range"
                min={0}
                max={40}
                step={1}
                value={params.taxRatePct}
                onChange={(e) => updateParam('taxRatePct', Number(e.target.value))}
                className="caudal-slider mt-2"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700">
                Horizonte de proyección
              </span>
              <div className="mt-2 grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1">
                {[3, 6, 12, 24].map((months) => (
                  <button
                    key={months}
                    type="button"
                    onClick={() => updateParam('horizonMonths', months)}
                    className={`rounded-md py-1 font-mono text-xs font-medium transition-colors ${
                      params.horizonMonths === months
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {months}m
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Resultados comparativos y gráficas en tiempo real (7 columnas) */}
        <div className="space-y-6 xl:col-span-7">
          {/* Tarjetas comparativas: Actual vs Simulado */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Utilidad Neta Mensual (Mes 1)</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatCurrency(result.monthlyNetProfit, currency)}
              </p>
              <p
                className={`mt-2 font-mono text-xs font-medium tabular-nums ${
                  profitDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {profitDelta >= 0 ? '+' : ''}
                {formatCurrency(profitDelta, currency)} vs. promedio actual
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">
                Caja Acumulada al Mes {params.horizonMonths}
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold text-teal-800 tabular-nums">
                {formatCurrency(result.endingCash, currency)}
              </p>
              <p
                className={`mt-2 font-mono text-xs font-medium tabular-nums ${
                  result.cashDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {result.cashDelta >= 0 ? '+' : ''}
                {formatCurrency(result.cashDelta, currency)} sobre escenario base
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Márgenes Simulados (Bruto · Neto)</p>
              <p className="mt-2 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {formatPercent(result.grossMarginPct)}{' '}
                <span className="text-slate-300">·</span> {formatPercent(result.netMarginPct)}
              </p>
              <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
                Δ Bruto {grossMarginDelta >= 0 ? '+' : ''}
                {grossMarginDelta.toFixed(1)} pp · Δ Neto {netMarginDelta >= 0 ? '+' : ''}
                {netMarginDelta.toFixed(1)} pp
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">
                Eficiencia Operativa · Punto de Equilibrio
              </p>
              <p className="mt-2 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                {formatPercent(result.operatingEfficiencyPct)}
              </p>
              <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
                Nuevo PE mensual: {formatCurrency(result.monthlyBreakEven, currency)}
              </p>
            </div>
          </div>

          {/* Gráfica interactiva de proyección */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {simChartTab === 'cash'
                    ? `Trayectoria de Caja Acumulada (${params.horizonMonths} meses)`
                    : `Utilidad Neta Mensual Proyectada (${params.horizonMonths} meses)`}
                </h2>
                <p className="text-xs text-slate-500">
                  Contraste directo entre mantener tu ritmo actual y aplicar este escenario.
                </p>
              </div>
              <div className="inline-flex rounded-lg bg-slate-100 p-1 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setSimChartTab('cash')}
                  className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap ${
                    simChartTab === 'cash'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Caja acumulada
                </button>
                <button
                  type="button"
                  onClick={() => setSimChartTab('profit')}
                  className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap ${
                    simChartTab === 'profit'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Utilidad mensual
                </button>
              </div>
            </div>

            <div className="mt-5 h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {simChartTab === 'cash' ? (
                  <AreaChart
                    data={result.projection}
                    margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#475569', fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatCurrency(Number(v), currency)}
                      width={86}
                    />
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [
                        formatCurrency(Number(value ?? 0), currency),
                        String(name ?? ''),
                      ]}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Area
                      type="monotone"
                      dataKey="baselineCumulativeCash"
                      name="Caja Base Actual"
                      stroke="#64748b"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      fill="#f1f5f9"
                      fillOpacity={0.6}
                    />
                    <Area
                      type="monotone"
                      dataKey="simulatedCumulativeCash"
                      name="Caja Escenario Simulado"
                      stroke="#0f766e"
                      strokeWidth={2.5}
                      fill="#ccfbf1"
                      fillOpacity={0.55}
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={result.projection}
                    margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#475569', fontFamily: 'JetBrains Mono' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatCurrency(Number(v), currency)}
                      width={86}
                    />
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [
                        formatCurrency(Number(value ?? 0), currency),
                        String(name ?? ''),
                      ]}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Bar
                      dataKey="baselineNetProfit"
                      name="Utilidad Base"
                      fill="#94a3b8"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="simulatedNetProfit"
                      name="Utilidad Simulada"
                      fill="#0f766e"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
