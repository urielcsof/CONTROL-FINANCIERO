/**
 * ============================================================================
 * DASHBOARD PRINCIPAL CON KPIS ALTAMENTE PERSONALIZABLES Y GRÁFICAS EN VIVO
 * ============================================================================
 * Permite al emprendedor:
 * 1. Personalizar qué indicadores clave (KPIs) mostrar, su orden y sus metas.
 * 2. Visualizar en tiempo real su flujo de caja mensual (Ingresos, Costos,
 *    Gastos Operativos y Utilidad Neta).
 * 3. Analizar la tendencia del Margen Bruto, Margen Neto y Eficiencia Operativa.
 * 4. Inspeccionar la distribución de salidas por categoría contable.
 */

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CURRENCY_OPTIONS, TRANSACTION_TYPE_META } from '../data/initialData';
import {
  AppSection,
  BusinessProfile,
  CurrencyCode,
  FinancialSummary,
  KPIConfig,
  KPIId,
} from '../types/finance';
import {
  formatCurrency,
  formatPercent,
  formatRatio,
} from '../utils/financeCalculations';

interface DashboardViewProps {
  profile: BusinessProfile;
  summary: FinancialSummary;
  kpiConfigs: KPIConfig[];
  onUpdateProfile: (next: BusinessProfile) => void;
  onUpdateKpiConfigs: (next: KPIConfig[]) => void;
  onResetKpiConfigs: () => void;
  onNavigate: (section: AppSection) => void;
  onOpenNewTransaction: () => void;
}

/** Obtiene el valor numérico, formato legible y estado frente a la meta para cada KPI */
function resolveKpiMetric(
  id: KPIId,
  summary: FinancialSummary,
  currency: CurrencyCode,
  config: KPIConfig
): {
  rawValue: number;
  displayValue: string;
  targetLabel?: string;
  meetsTarget?: boolean;
  footnote: string;
} {
  let rawValue = 0;
  let displayValue = '';
  let footnote = '';

  switch (id) {
    case 'total_revenue':
      rawValue = summary.totalRevenue;
      displayValue = formatCurrency(rawValue, currency);
      footnote = `Promedio ${formatCurrency(summary.avgMonthlyRevenue, currency)} / mes`;
      break;
    case 'total_expenses':
      rawValue = summary.totalExpenses;
      displayValue = formatCurrency(rawValue, currency);
      footnote = `COGS ${formatCurrency(summary.totalCogs, currency)} · OpEx ${formatCurrency(summary.totalOpex, currency)}`;
      break;
    case 'net_profit':
      rawValue = summary.netProfit;
      displayValue = formatCurrency(rawValue, currency);
      footnote = `Utilidad bruta ${formatCurrency(summary.grossProfit, currency)}`;
      break;
    case 'gross_margin':
      rawValue = summary.grossMarginPct;
      displayValue = formatPercent(rawValue);
      footnote = `Tras descontar ${formatCurrency(summary.totalCogs, currency)} en COGS`;
      break;
    case 'net_margin':
      rawValue = summary.netMarginPct;
      displayValue = formatPercent(rawValue);
      footnote = `Utilidad neta de ${formatCurrency(summary.avgMonthlyNetProfit, currency)} / mes`;
      break;
    case 'operating_efficiency':
      rawValue = summary.operatingEfficiencyPct;
      displayValue = formatPercent(rawValue);
      footnote = `Generas ${formatRatio(summary.revenuePerOpexDollar)} por cada peso en OpEx`;
      break;
    case 'break_even':
      rawValue = summary.monthlyBreakEven;
      displayValue = formatCurrency(rawValue, currency);
      footnote = `Margen de seguridad: ${formatPercent(summary.safetyMarginPct)}`;
      break;
    case 'runway_months':
      rawValue = summary.runwayMonths;
      displayValue = `${rawValue.toFixed(1)} meses`;
      footnote = `Caja disponible: ${formatCurrency(summary.currentCash, currency)}`;
      break;
    case 'current_ratio':
      rawValue = summary.currentRatio;
      displayValue = formatRatio(rawValue);
      footnote = `Prueba ácida: ${formatRatio(summary.quickRatio)}`;
      break;
    case 'roe':
      rawValue = summary.roePct;
      displayValue = formatPercent(rawValue);
      footnote = `ROA anualizado: ${formatPercent(summary.roaPct)}`;
      break;
  }

  let targetLabel: string | undefined;
  let meetsTarget: boolean | undefined;

  if (config.target !== undefined && Number.isFinite(config.target)) {
    meetsTarget = config.lowerIsBetter ? rawValue <= config.target : rawValue >= config.target;
    if (config.unit === 'currency') {
      targetLabel = `Meta ${config.lowerIsBetter ? '≤' : '≥'} ${formatCurrency(config.target, currency)}`;
    } else if (config.unit === 'percent') {
      targetLabel = `Meta ${config.lowerIsBetter ? '≤' : '≥'} ${config.target}%`;
    } else if (config.unit === 'ratio') {
      targetLabel = `Meta ≥ ${config.target}x`;
    } else {
      targetLabel = `Meta ≥ ${config.target} meses`;
    }
  }

  return { rawValue, displayValue, targetLabel, meetsTarget, footnote };
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  summary,
  kpiConfigs,
  onUpdateProfile,
  onUpdateKpiConfigs,
  onResetKpiConfigs,
  onNavigate,
  onOpenNewTransaction,
}) => {
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [chartMode, setChartMode] = useState<'cashflow' | 'margins'>('cashflow');

  const visibleKpis = kpiConfigs.filter((k) => k.visible);
  const curr = profile.currency;

  /** Mueve un KPI arriba o abajo en el tablero personalizado */
  const moveKpi = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= kpiConfigs.length) return;
    const copy = [...kpiConfigs];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    onUpdateKpiConfigs(copy);
  };

  /** Activa o desactiva la visibilidad de un KPI */
  const toggleKpi = (id: KPIId) => {
    onUpdateKpiConfigs(
      kpiConfigs.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item
      )
    );
  };

  /** Actualiza la meta personalizada de un KPI */
  const updateKpiTarget = (id: KPIId, rawVal: string) => {
    const parsed = rawVal.trim() === '' ? undefined : Number(rawVal);
    onUpdateKpiConfigs(
      kpiConfigs.map((item) =>
        item.id === id
          ? { ...item, target: parsed !== undefined && Number.isFinite(parsed) ? parsed : undefined }
          : item
      )
    );
  };

  return (
    <div className="space-y-8">
      {/* Encabezado contextual + controles de personalización del Dashboard */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {profile.name} · {profile.industry} · {summary.activeMonthsCount}{' '}
            {summary.activeMonthsCount === 1 ? 'mes analizado' : 'meses analizados'}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Panel Financiero Ejecutivo
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowCustomizer((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              showCustomizer
                ? 'border-teal-700 bg-teal-50 text-teal-900'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {showCustomizer ? 'Cerrar personalización' : 'Personalizar KPIs y perfil'}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Abrir simulador
          </button>
        </div>
      </div>

      {/* Panel desplegable de personalización de KPIs, metas y perfil del negocio */}
      {showCustomizer && (
        <section
          aria-label="Configuración del Dashboard y Perfil"
          className="rounded-xl border border-slate-200 bg-white p-6"
        >
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Personalización del negocio e indicadores clave (KPIs)
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Activa, reordena y define tus metas objetivo. Todo se guarda automáticamente en tu PC.
              </p>
            </div>
            <button
              type="button"
              onClick={onResetKpiConfigs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar orden inicial
            </button>
          </div>

          {/* Configuración de perfil y moneda */}
          <div className="mt-5 grid grid-cols-1 gap-4 border-b border-slate-200 pb-6 md:grid-cols-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-slate-600">
                Nombre del negocio
              </label>
              <input
                id="prof-name"
                type="text"
                value={profile.name}
                onChange={(e) => onUpdateProfile({ ...profile, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-industry" className="block text-xs font-medium text-slate-600">
                Giro / Industria
              </label>
              <input
                id="prof-industry"
                type="text"
                value={profile.industry}
                onChange={(e) => onUpdateProfile({ ...profile, industry: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-owner" className="block text-xs font-medium text-slate-600">
                Emprendedor / Responsable
              </label>
              <input
                id="prof-owner"
                type="text"
                value={profile.ownerName}
                onChange={(e) => onUpdateProfile({ ...profile, ownerName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prof-currency" className="block text-xs font-medium text-slate-600">
                Moneda principal
              </label>
              <select
                id="prof-currency"
                value={profile.currency}
                onChange={(e) =>
                  onUpdateProfile({ ...profile, currency: e.target.value as CurrencyCode })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Lista editable de KPIs */}
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2 pr-4">Indicador (KPI)</th>
                  <th className="py-2 pr-4">Descripción</th>
                  <th className="py-2 pr-4">Meta objetivo</th>
                  <th className="py-2 pr-4 text-right">Orden</th>
                  <th className="py-2 text-right">Visible</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {kpiConfigs.map((kpi, idx) => (
                  <tr key={kpi.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      {kpi.label}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">
                      {kpi.shortDescription}
                    </td>
                    <td className="py-2.5 pr-4">
                      <input
                        type="number"
                        step="any"
                        aria-label={`Meta de ${kpi.label}`}
                        value={kpi.target ?? ''}
                        onChange={(e) => updateKpiTarget(kpi.id, e.target.value)}
                        placeholder="Sin meta"
                        className="w-28 rounded-md border border-slate-300 px-2.5 py-1 font-mono text-xs text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                      />
                    </td>
                    <td className="py-2.5 pr-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveKpi(idx, -1)}
                          disabled={idx === 0}
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                          aria-label={`Subir ${kpi.label}`}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveKpi(idx, 1)}
                          disabled={idx === kpiConfigs.length - 1}
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30"
                          aria-label={`Bajar ${kpi.label}`}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleKpi(kpi.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          kpi.visible
                            ? 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {kpi.visible ? (
                          <>
                            <Eye className="h-3.5 w-3.5" /> Visible
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" /> Oculto
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Cuadrícula de KPIs personalizables */}
      {visibleKpis.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">
            Has ocultado todos los indicadores clave. Activa al menos uno desde{' '}
            <button
              type="button"
              onClick={() => setShowCustomizer(true)}
              className="font-medium text-teal-700 underline underline-offset-2"
            >
              Personalizar KPIs
            </button>
            .
          </p>
        </div>
      ) : (
        <section
          aria-label="Indicadores Clave de Rendimiento"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {visibleKpis.map((kpi) => {
            const metric = resolveKpiMetric(kpi.id, summary, curr, kpi);
            return (
              <article
                key={kpi.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-sm font-medium text-slate-600">{kpi.label}</h2>
                  {metric.targetLabel && (
                    <span
                      className={`text-xs font-medium whitespace-nowrap ${
                        metric.meetsTarget ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {metric.meetsTarget ? 'En meta' : 'Bajo meta'} · {metric.targetLabel}
                    </span>
                  )}
                </div>

                <p className="mt-3 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
                  {metric.displayValue}
                </p>

                <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                  {metric.footnote}
                </p>
              </article>
            );
          })}
        </section>
      )}

      {/* Gráfica principal interactiva: Flujo de Caja vs. Evolución de Márgenes */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {chartMode === 'cashflow'
                ? 'Flujo de Caja Mensual y Utilidad Neta'
                : 'Evolución de Márgenes y Eficiencia Operativa (%)'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {chartMode === 'cashflow'
                ? 'Comparativa mensual de ingresos, costo de ventas (COGS), gastos operativos (OpEx) y utilidad neta.'
                : 'Seguimiento mensual de Margen Bruto, Margen Neto y porcentaje de Gastos Operativos sobre ingresos.'}
            </p>
          </div>

          <div className="inline-flex items-center rounded-lg bg-slate-100 p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setChartMode('cashflow')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                chartMode === 'cashflow'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Flujo de caja
            </button>
            <button
              type="button"
              onClick={() => setChartMode('margins')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                chartMode === 'margins'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Márgenes y eficiencia
            </button>
          </div>
        </div>

        {summary.monthlySeries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm font-medium text-slate-700">
              Aún no hay movimientos registrados para graficar.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Registra tus primeras entradas y salidas para visualizar tendencias mes a mes.
            </p>
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Registrar primer movimiento
            </button>
          </div>
        ) : (
          <div className="mt-6 h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartMode === 'cashflow' ? (
                <ComposedChart
                  data={summary.monthlySeries}
                  margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#475569', fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatCurrency(Number(v), curr)}
                    width={84}
                  />
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      formatCurrency(Number(value ?? 0), curr),
                      String(name ?? ''),
                    ]}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px',
                      fontFamily: 'DM Sans, sans-serif',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
                  <Bar
                    dataKey="revenue"
                    name="Ingresos"
                    fill="#0f766e"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                  <Bar
                    dataKey="cogs"
                    name="Costo de Ventas (COGS)"
                    fill="#64748b"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                  <Bar
                    dataKey="opex"
                    name="Gastos Operativos (OpEx)"
                    fill="#cbd5e1"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                  <Line
                    type="monotone"
                    dataKey="netProfit"
                    name="Utilidad Neta"
                    stroke="#0f172a"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#0f172a' }}
                  />
                </ComposedChart>
              ) : (
                <LineChart
                  data={summary.monthlySeries}
                  margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: '#475569' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#475569', fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${Number(v).toFixed(0)}%`}
                    width={52}
                  />
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      formatPercent(Number(value ?? 0)),
                      String(name ?? ''),
                    ]}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="grossMarginPct"
                    name="Margen Bruto (%)"
                    stroke="#0f766e"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="operatingEfficiencyPct"
                    name="Eficiencia Operativa (OpEx/Ventas %)"
                    stroke="#d97706"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="netMarginPct"
                    name="Margen Neto (%)"
                    stroke="#0f172a"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Desglose de Estado de Resultados y Egresos por Categoría */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Mini Estado de Resultados (P&L) */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Cascada de Resultados (P&L)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('ratios')}
              className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap"
            >
              Ver razones financieras
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-100 text-sm">
            {[
              {
                label: 'Ingresos Totales',
                amount: summary.totalRevenue,
                pct: summary.totalRevenue > 0 ? 100 : 0,
                bold: true,
              },
              {
                label: '(-) Costo de Ventas (COGS)',
                amount: -summary.totalCogs,
                pct:
                  summary.totalRevenue > 0
                    ? (summary.totalCogs / summary.totalRevenue) * 100
                    : 0,
              },
              {
                label: '= Utilidad Bruta',
                amount: summary.grossProfit,
                pct: summary.grossMarginPct,
                bold: true,
              },
              {
                label: '(-) Gastos Operativos (OpEx)',
                amount: -summary.totalOpex,
                pct: summary.operatingEfficiencyPct,
              },
              {
                label: '= Utilidad Operativa (EBIT)',
                amount: summary.operatingProfit,
                pct: summary.operatingMarginPct,
                bold: true,
              },
              {
                label: '(-) Impuestos y Gastos Financieros',
                amount: -summary.totalTaxFinance,
                pct:
                  summary.totalRevenue > 0
                    ? (summary.totalTaxFinance / summary.totalRevenue) * 100
                    : 0,
              },
              {
                label: '= Utilidad Neta Final',
                amount: summary.netProfit,
                pct: summary.netMarginPct,
                bold: true,
                highlight: true,
              },
            ].map((row) => (
              <div
                key={row.label}
                className={`flex items-center justify-between py-2.5 ${
                  row.highlight ? 'bg-slate-50 -mx-2 px-2 rounded-md' : ''
                }`}
              >
                <span className={row.bold ? 'font-semibold text-slate-900' : 'text-slate-600'}>
                  {row.label}
                </span>
                <div className="flex items-center gap-4 font-mono tabular-nums">
                  <span className="text-xs text-slate-500 w-14 text-right">
                    {formatPercent(row.pct)}
                  </span>
                  <span
                    className={`w-28 text-right ${
                      row.bold ? 'font-semibold text-slate-900' : 'text-slate-700'
                    }`}
                  >
                    {formatCurrency(row.amount, curr)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Distribución de salidas por categoría */}
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Principales Salidas por Categoría
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap"
            >
              Ver libro completo
            </button>
          </div>

          {summary.expenseByCategory.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No hay salidas registradas todavía.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {summary.expenseByCategory.slice(0, 6).map((item) => (
                <div key={item.category}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <div className="min-w-0 truncate">
                      <span className="font-medium text-slate-900">{item.category}</span>
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-slate-500">
                        {TRANSACTION_TYPE_META[item.type].shortLabel}
                      </span>
                    </div>
                    <div className="shrink-0 font-mono text-xs text-slate-700 tabular-nums">
                      {formatCurrency(item.amount, curr)}{' '}
                      <span className="text-slate-400">({formatPercent(item.percentage)})</span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        item.type === 'cogs'
                          ? 'bg-slate-700'
                          : item.type === 'opex'
                          ? 'bg-teal-700'
                          : 'bg-amber-600'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(2, item.percentage))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
