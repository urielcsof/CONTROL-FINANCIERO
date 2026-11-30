/**
 * ============================================================================
 * CORTES FINANCIEROS Y BASE DE DATOS LOCAL OFFLINE (INDEXEDDB)
 * ============================================================================
 * Permite generar y archivar cortes inmutables:
 *  - Mensuales (1 mes)
 *  - Bimestrales (2 meses)
 *  - Trimestrales (3 meses)
 *  - Semestrales (6 meses)
 *  - Anuales (12 meses)
 * También integra el botón "Poner todo en ceros" que genera y guarda
 * automáticamente un corte completo en IndexedDB antes de reiniciar a cero
 * todos los movimientos, saldos de balance y controles del simulador.
 */

import React, { useMemo, useState } from 'react';
import {
  CalendarRange,
  Database,
  Eye,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { TRANSACTION_TYPE_META } from '../data/initialData';
import { LocalDatabaseStats } from '../db/localDatabase';
import {
  BalanceSheet,
  BusinessProfile,
  CutoffPeriodType,
  FinancialCutoff,
  Transaction,
} from '../types/finance';
import {
  exportCutoffToExcel,
  exportCutoffToPDF,
} from '../utils/exportReports';
import {
  CUTOFF_PERIOD_LABELS,
  calculateFinancialSummary,
  createFinancialCutoff,
  filterTransactionsByRange,
  formatCurrency,
  formatPercent,
  getPeriodDateRange,
} from '../utils/financeCalculations';

interface CutoffsViewProps {
  profile: BusinessProfile;
  balance: BalanceSheet;
  transactions: Transaction[];
  cutoffs: FinancialCutoff[];
  dbStats: LocalDatabaseStats;
  onSaveCutoff: (cutoff: FinancialCutoff) => void;
  onDeleteCutoff: (cutoffId: string) => void;
  onRequestResetToZero: () => void;
  onNotify: (message: string) => void;
}

const MANUAL_PERIOD_TYPES: {
  id: Exclude<CutoffPeriodType, 'auto_reset'>;
  label: string;
}[] = [
  { id: 'monthly', label: 'Mensual' },
  { id: 'bimonthly', label: 'Bimestral' },
  { id: 'quarterly', label: 'Trimestral' },
  { id: 'semiannual', label: 'Semestral' },
  { id: 'annual', label: 'Anual' },
];

const SUB_PERIOD_OPTIONS: Record<
  Exclude<CutoffPeriodType, 'auto_reset' | 'annual'>,
  { value: number; label: string }[]
> = {
  monthly: [
    { value: 1, label: 'Enero' },
    { value: 2, label: 'Febrero' },
    { value: 3, label: 'Marzo' },
    { value: 4, label: 'Abril' },
    { value: 5, label: 'Mayo' },
    { value: 6, label: 'Junio' },
    { value: 7, label: 'Julio' },
    { value: 8, label: 'Agosto' },
    { value: 9, label: 'Septiembre' },
    { value: 10, label: 'Octubre' },
    { value: 11, label: 'Noviembre' },
    { value: 12, label: 'Diciembre' },
  ],
  bimonthly: [
    { value: 1, label: 'Bimestre 1 (Ene – Feb)' },
    { value: 2, label: 'Bimestre 2 (Mar – Abr)' },
    { value: 3, label: 'Bimestre 3 (May – Jun)' },
    { value: 4, label: 'Bimestre 4 (Jul – Ago)' },
    { value: 5, label: 'Bimestre 5 (Sep – Oct)' },
    { value: 6, label: 'Bimestre 6 (Nov – Dic)' },
  ],
  quarterly: [
    { value: 1, label: 'Trimestre 1 · Q1 (Ene – Mar)' },
    { value: 2, label: 'Trimestre 2 · Q2 (Abr – Jun)' },
    { value: 3, label: 'Trimestre 3 · Q3 (Jul – Sep)' },
    { value: 4, label: 'Trimestre 4 · Q4 (Oct – Dic)' },
  ],
  semiannual: [
    { value: 1, label: 'Semestre 1 · S1 (Ene – Jun)' },
    { value: 2, label: 'Semestre 2 · S2 (Jul – Dic)' },
  ],
};

export const CutoffsView: React.FC<CutoffsViewProps> = ({
  profile,
  balance,
  transactions,
  cutoffs,
  dbStats,
  onSaveCutoff,
  onDeleteCutoff,
  onRequestResetToZero,
  onNotify,
}) => {
  const defaultYear = useMemo(() => {
    if (transactions.length > 0) {
      const latest = transactions
        .map((t) => Number(t.date.slice(0, 4)))
        .filter((y) => Number.isFinite(y))
        .sort((a, b) => b - a)[0];
      if (latest) return latest;
    }
    return new Date().getFullYear();
  }, [transactions]);

  const [periodType, setPeriodType] =
    useState<Exclude<CutoffPeriodType, 'auto_reset'>>('monthly');
  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
  const [subIndex, setSubIndex] = useState<number>(11); // Noviembre / último periodo activo
  const [notes, setNotes] = useState<string>('');
  const [historyFilter, setHistoryFilter] = useState<'all' | CutoffPeriodType>('all');
  const [inspectingCutoff, setInspectingCutoff] = useState<FinancialCutoff | null>(null);

  // Años disponibles en el selector (años presentes en transacciones + actual y adyacentes)
  const availableYears = useMemo(() => {
    const years = new Set<number>([
      new Date().getFullYear() - 1,
      new Date().getFullYear(),
      new Date().getFullYear() + 1,
      defaultYear,
    ]);
    transactions.forEach((t) => {
      const y = Number(t.date.slice(0, 4));
      if (Number.isFinite(y) && y > 2000) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions, defaultYear]);

  // Ajusta el sub-índice válido al cambiar de periodicidad
  const handleSelectPeriodType = (next: Exclude<CutoffPeriodType, 'auto_reset'>) => {
    setPeriodType(next);
    if (next === 'monthly') setSubIndex(11);
    else if (next === 'bimonthly') setSubIndex(6);
    else if (next === 'quarterly') setSubIndex(4);
    else if (next === 'semiannual') setSubIndex(2);
    else setSubIndex(1);
  };

  // Rango exacto y vista previa en vivo antes de guardar el corte
  const preview = useMemo(() => {
    const range = getPeriodDateRange(periodType, selectedYear, subIndex);
    const matchingTx = filterTransactionsByRange(
      transactions,
      range.startDate,
      range.endDate
    );
    const periodSummary = calculateFinancialSummary(matchingTx, balance);
    return { range, matchingTx, periodSummary };
  }, [periodType, selectedYear, subIndex, transactions, balance]);

  // Historial filtrado
  const filteredCutoffs = useMemo(() => {
    if (historyFilter === 'all') return cutoffs;
    return cutoffs.filter((c) => c.periodType === historyFilter);
  }, [cutoffs, historyFilter]);

  const handleGenerateCutoff = () => {
    const cutoff = createFinancialCutoff({
      profile,
      balance,
      transactions: preview.matchingTx,
      periodType,
      startDate: preview.range.startDate,
      endDate: preview.range.endDate,
      title: preview.range.defaultTitle,
      trigger: 'manual',
      notes,
      existingCutoffsCount: cutoffs.length,
    });
    onSaveCutoff(cutoff);
    setNotes('');
  };

  const curr = profile.currency;

  return (
    <div className="space-y-8">
      {/* Encabezado y botón principal de Puesta en Ceros con Corte Automático */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {dbStats.engineName} · {dbStats.dbName} · Sin conexión a internet
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Cortes Financieros y Base de Datos Local
          </h1>
        </div>

        <button
          type="button"
          onClick={onRequestResetToZero}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-800 transition-colors hover:bg-rose-100 whitespace-nowrap lg:self-auto"
        >
          <RotateCcw className="h-4 w-4" />
          Poner todo en ceros (con corte automático)
        </button>
      </div>

      {/* Banda informativa de la Base de Datos Local Offline */}
      <section
        aria-label="Resumen de Base de Datos Local"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Database className="h-3.5 w-3.5 text-teal-700" />
            Motor local sin internet
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900">
            {dbStats.offlineReady ? 'IndexedDB Activo (100% Local)' : 'Almacenamiento local'}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Base: {dbStats.dbName}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Movimientos activos en BD</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {dbStats.transactionsCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Persistidos en disco local</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Cortes históricos archivados</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-teal-800 tabular-nums">
            {dbStats.cutoffsCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Incluye cortes automáticos</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Tamaño aproximado en PC</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {dbStats.estimatedSizeKB} KB
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Cero dependencia de nube</p>
        </div>
      </section>

      {/* Generador de Cortes: Mensual, Bimestral, Trimestral, Semestral y Anual */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-2 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Generar nuevo corte de periodo
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Selecciona la periodicidad y revisa la vista previa antes de congelar y guardar el corte en tu base de datos local.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500 tabular-nums">
            <CalendarRange className="h-4 w-4 text-slate-400" />
            {preview.range.startDate} → {preview.range.endDate}
          </div>
        </div>

        {/* Selector de periodicidad */}
        <div className="mt-5 flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1 w-fit">
          {MANUAL_PERIOD_TYPES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectPeriodType(item.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                periodType === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Selectores de Año, Sub-periodo y Nota */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-2">
            <label htmlFor="cut-year" className="block text-xs font-medium text-slate-700">
              Año
            </label>
            <select
              id="cut-year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {periodType !== 'annual' && (
            <div className="md:col-span-4">
              <label htmlFor="cut-sub" className="block text-xs font-medium text-slate-700">
                Periodo ({CUTOFF_PERIOD_LABELS[periodType]})
              </label>
              <select
                id="cut-sub"
                value={subIndex}
                onChange={(e) => setSubIndex(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                {SUB_PERIOD_OPTIONS[periodType].map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={periodType === 'annual' ? 'md:col-span-10' : 'md:col-span-6'}>
            <label htmlFor="cut-notes" className="block text-xs font-medium text-slate-700">
              Notas del cierre (opcional)
            </label>
            <input
              id="cut-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Cierre validado con estados de cuenta bancarios"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
        </div>

        {/* Vista previa en vivo del corte seleccionado */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Vista previa: {preview.range.defaultTitle}
              </p>
              <p className="text-xs text-slate-500">
                {preview.matchingTx.length}{' '}
                {preview.matchingTx.length === 1
                  ? 'movimiento encontrado'
                  : 'movimientos encontrados'}{' '}
                en el rango {preview.range.startDate} a {preview.range.endDate}
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateCutoff}
              className="inline-flex items-center gap-2 self-start rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap sm:self-auto"
            >
              <Save className="h-4 w-4" />
              Guardar corte en base de datos
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-200/80 pt-4 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <p className="text-xs text-slate-500">Ingresos</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatCurrency(preview.periodSummary.totalRevenue, curr)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Egresos totales</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatCurrency(preview.periodSummary.totalExpenses, curr)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Utilidad Neta</p>
              <p
                className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                  preview.periodSummary.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatCurrency(preview.periodSummary.netProfit, curr)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Margen Bruto</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatPercent(preview.periodSummary.grossMarginPct)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Margen Neto</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatPercent(preview.periodSummary.netMarginPct)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Eficiencia Op.</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                {formatPercent(preview.periodSummary.operatingEfficiencyPct)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Historial de Cortes Guardados en IndexedDB */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Historial de cortes guardados ({cutoffs.length})
            </h2>
            <p className="text-sm text-slate-500">
              Cada corte guarda los resultados, razones financieras y el listado exacto de movimientos de ese cierre.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'monthly', label: 'Mensual' },
                { id: 'bimonthly', label: 'Bimestral' },
                { id: 'quarterly', label: 'Trimestral' },
                { id: 'semiannual', label: 'Semestral' },
                { id: 'annual', label: 'Anual' },
                { id: 'auto_reset', label: 'Automáticos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHistoryFilter(tab.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  historyFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {filteredCutoffs.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-medium text-slate-800">
                No hay cortes guardados en esta categoría todavía.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Genera tu primer corte mensual, bimestral, trimestral, semestral o anual arriba, o usa "Poner todo en ceros" para crear un cierre automático.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="px-4 py-3">Folio · Corte</th>
                    <th className="px-4 py-3">Tipo · Periodo</th>
                    <th className="px-4 py-3 text-right">Ingresos</th>
                    <th className="px-4 py-3 text-right">Utilidad Neta</th>
                    <th className="px-4 py-3 text-right">M. Bruto / Neto</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCutoffs.map((cutoff) => (
                    <tr key={cutoff.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900">{cutoff.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                          {cutoff.folio} · {cutoff.transactionCount} movs ·{' '}
                          {new Date(cutoff.createdAt).toLocaleDateString('es-MX')}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <span
                          className={`font-medium ${
                            cutoff.trigger === 'auto_reset'
                              ? 'text-amber-700'
                              : 'text-teal-800'
                          }`}
                        >
                          {CUTOFF_PERIOD_LABELS[cutoff.periodType]}
                        </span>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                          {cutoff.startDate} → {cutoff.endDate}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-sm text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(cutoff.summary.totalRevenue, cutoff.currency)}
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                          cutoff.summary.netProfit >= 0
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {formatCurrency(cutoff.summary.netProfit, cutoff.currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatPercent(cutoff.summary.grossMarginPct)} /{' '}
                        {formatPercent(cutoff.summary.netMarginPct)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setInspectingCutoff(cutoff)}
                            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                            title="Ver detalle del corte"
                            aria-label={`Ver detalle de ${cutoff.title}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              exportCutoffToPDF(cutoff);
                              onNotify(`PDF generado para ${cutoff.folio}.`);
                            }}
                            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                            title="Descargar corte en PDF"
                            aria-label={`Descargar PDF de ${cutoff.title}`}
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              exportCutoffToExcel(cutoff);
                              onNotify(`Excel generado para ${cutoff.folio}.`);
                            }}
                            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-800"
                            title="Exportar corte a Excel (.xlsx)"
                            aria-label={`Exportar Excel de ${cutoff.title}`}
                          >
                            <FileSpreadsheet className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCutoff(cutoff.id)}
                            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700"
                            title="Eliminar corte"
                            aria-label={`Eliminar ${cutoff.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Modal de inspección detallada de un corte archivado */}
      {inspectingCutoff && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-cutoff-title"
        >
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="font-mono text-xs text-slate-500">
                  {inspectingCutoff.folio} · {CUTOFF_PERIOD_LABELS[inspectingCutoff.periodType]} ·{' '}
                  {inspectingCutoff.startDate} → {inspectingCutoff.endDate}
                </p>
                <h2 id="inspect-cutoff-title" className="mt-0.5 text-lg font-semibold text-slate-900">
                  {inspectingCutoff.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectingCutoff(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label="Cerrar detalle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {inspectingCutoff.notes && (
                <p className="rounded-lg bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Notas:</span>{' '}
                  {inspectingCutoff.notes}
                </p>
              )}

              {/* Resumen numérico congelado */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-200 p-3.5">
                  <p className="text-xs text-slate-500">Ingresos</p>
                  <p className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(
                      inspectingCutoff.summary.totalRevenue,
                      inspectingCutoff.currency
                    )}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3.5">
                  <p className="text-xs text-slate-500">Utilidad Neta</p>
                  <p className="mt-1 font-mono text-base font-semibold text-emerald-700 tabular-nums">
                    {formatCurrency(
                      inspectingCutoff.summary.netProfit,
                      inspectingCutoff.currency
                    )}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3.5">
                  <p className="text-xs text-slate-500">Margen Bruto / Neto</p>
                  <p className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {formatPercent(inspectingCutoff.summary.grossMarginPct)} /{' '}
                    {formatPercent(inspectingCutoff.summary.netMarginPct)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-3.5">
                  <p className="text-xs text-slate-500">Eficiencia Op.</p>
                  <p className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {formatPercent(inspectingCutoff.summary.operatingEfficiencyPct)}
                  </p>
                </div>
              </div>

              {/* Movimientos incluidos en el corte */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Movimientos archivados ({inspectingCutoff.transactionCount})
                </h3>
                {inspectingCutoff.transactionsSnapshot.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    Este corte no contenía movimientos registrados en ese rango.
                  </p>
                ) : (
                  <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                          <th className="px-3 py-2">Fecha</th>
                          <th className="px-3 py-2">Tipo</th>
                          <th className="px-3 py-2">Descripción</th>
                          <th className="px-3 py-2 text-right">Monto</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {inspectingCutoff.transactionsSnapshot
                          .slice()
                          .sort((a, b) => b.date.localeCompare(a.date))
                          .map((tx) => (
                            <tr key={tx.id}>
                              <td className="px-3 py-2 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                                {tx.date}
                              </td>
                              <td className="px-3 py-2 text-slate-700 whitespace-nowrap">
                                {TRANSACTION_TYPE_META[tx.type].shortLabel}
                              </td>
                              <td className="px-3 py-2 text-slate-900">{tx.description}</td>
                              <td
                                className={`px-3 py-2 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                                  tx.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                                }`}
                              >
                                {tx.type === 'income' ? '+' : '-'}
                                {formatCurrency(tx.amount, inspectingCutoff.currency)}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-3.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    exportCutoffToPDF(inspectingCutoff);
                    onNotify(`PDF descargado para ${inspectingCutoff.folio}.`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Exportar PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportCutoffToExcel(inspectingCutoff);
                    onNotify(`Excel descargado para ${inspectingCutoff.folio}.`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-teal-700" />
                  Exportar XLSX
                </button>
              </div>
              <button
                type="button"
                onClick={() => setInspectingCutoff(null)}
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
