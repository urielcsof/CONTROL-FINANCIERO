/**
 * ============================================================================
 * RAZONES FINANCIERAS Y BALANCE GENERAL SIMPLIFICADO
 * ============================================================================
 * Muestra todas las razones de Rentabilidad, Eficiencia Operativa, Liquidez
 * y Solvencia con su fórmula exacta, referencia sectorial y evaluación clara.
 * Además permite editar los saldos base del Balance en vivo para recalcular
 * liquidez, endeudamiento, ROA, ROE y meses de Runway al instante.
 */

import React, { useState } from 'react';
import {
  BalanceSheet,
  CurrencyCode,
  FinancialRatioItem,
  FinancialSummary,
  HealthStatus,
} from '../types/finance';
import { formatCurrency } from '../utils/financeCalculations';

interface RatiosViewProps {
  balance: BalanceSheet;
  summary: FinancialSummary;
  ratios: FinancialRatioItem[];
  currency: CurrencyCode;
  onUpdateBalance: (next: BalanceSheet) => void;
}

/** Estilos de texto semántico accesibles (siempre acompañados de etiqueta textual) */
function statusTextClass(status: HealthStatus): string {
  if (status === 'optimal') return 'text-emerald-700';
  if (status === 'warning') return 'text-amber-700';
  return 'text-rose-700';
}

export const RatiosView: React.FC<RatiosViewProps> = ({
  balance,
  summary,
  ratios,
  currency,
  onUpdateBalance,
}) => {
  const [groupFilter, setGroupFilter] = useState<
    'Todos' | 'Rentabilidad' | 'Eficiencia' | 'Liquidez' | 'Solvencia'
  >('Todos');

  const visibleRatios =
    groupFilter === 'Todos'
      ? ratios
      : ratios.filter((r) => r.group === groupFilter);

  const handleFieldChange = (field: keyof BalanceSheet, rawValue: string) => {
    const val = Math.max(0, Number(rawValue) || 0);
    onUpdateBalance({ ...balance, [field]: val });
  };

  return (
    <div className="space-y-8">
      {/* Cabecera */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            Diagnóstico cuantitativo · Fórmulas transparentes y evaluación en tiempo real
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Razones Financieras y Balance
          </h1>
        </div>

        {/* Filtro segmentado por grupo */}
        <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 self-start lg:self-auto">
          {(['Todos', 'Rentabilidad', 'Eficiencia', 'Liquidez', 'Solvencia'] as const).map(
            (group) => (
              <button
                key={group}
                type="button"
                onClick={() => setGroupFilter(group)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  groupFilter === group
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {group}
              </button>
            )
          )}
        </div>
      </div>

      {/* Tabla principal de Razones Financieras */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-5 py-3.5">Razón Financiera</th>
                <th className="px-5 py-3.5">Fórmula</th>
                <th className="px-5 py-3.5 text-right">Valor actual</th>
                <th className="px-5 py-3.5">Evaluación</th>
                <th className="px-5 py-3.5">Referencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRatios.map((item) => (
                <tr key={item.id} className="align-top transition-colors hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{item.group}</p>
                    <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-600">
                      {item.explanation}
                    </p>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-slate-600">
                    {item.formula}
                  </td>
                  <td className="px-5 py-4 text-right font-mono text-base font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {item.formattedValue}
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <span className={`text-xs font-semibold ${statusTextClass(item.status)}`}>
                      {item.statusLabel}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600">{item.benchmark}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Editor interactivo de Balance General Base */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-2 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Balance General Rápido (Editable)
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Actualiza tus saldos de activos, deudas y capital para afinar tu Liquidez, Prueba Ácida, ROA, ROE y Runway.
            </p>
          </div>
          <div className="text-sm text-slate-600 font-mono tabular-nums">
            Caja actual estimada:{' '}
            <span className="font-semibold text-teal-800">
              {formatCurrency(summary.currentCash, currency)}
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              key: 'initialCash' as const,
              label: 'Efectivo inicial en caja/bancos',
              hint: 'Saldo antes de los movimientos registrados',
            },
            {
              key: 'accountsReceivable' as const,
              label: 'Cuentas por cobrar',
              hint: 'Facturas pendientes de pago por clientes',
            },
            {
              key: 'inventory' as const,
              label: 'Valor del inventario',
              hint: 'Mercancía o insumos en almacén al costo',
            },
            {
              key: 'fixedAssets' as const,
              label: 'Activos fijos',
              hint: 'Equipos, mobiliario, maquinaria o vehículos',
            },
            {
              key: 'shortTermDebt' as const,
              label: 'Deudas a corto plazo (< 12 meses)',
              hint: 'Proveedores, tarjetas y pagos próximos',
            },
            {
              key: 'longTermDebt' as const,
              label: 'Deudas a largo plazo (> 12 meses)',
              hint: 'Préstamos bancarios o financiamiento',
            },
            {
              key: 'ownerEquity' as const,
              label: 'Capital propio aportado',
              hint: 'Inversión inicial de socios / emprendedor',
            },
          ].map((field) => (
            <div key={field.key}>
              <label
                htmlFor={`bal-${field.key}`}
                className="block text-xs font-medium text-slate-700"
              >
                {field.label} ({currency})
              </label>
              <input
                id={`bal-${field.key}`}
                type="number"
                min="0"
                step="100"
                value={balance[field.key]}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              <p className="mt-1 text-xs text-slate-400">{field.hint}</p>
            </div>
          ))}

          {/* Resumen de estructura patrimonial */}
          <div className="flex flex-col justify-between rounded-lg bg-slate-50 p-4 text-xs">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Activo Circulante</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(summary.currentAssets, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Activos Totales</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(summary.totalAssets, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pasivo Total</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(summary.totalLiabilities, currency)}
                </span>
              </div>
            </div>
            <p className="mt-3 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
              Recálculo automático sin recargar página.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
