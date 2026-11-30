/**
 * ============================================================================
 * LIBRO DE ENTRADAS Y SALIDAS DE DINERO (MOVIMIENTOS)
 * ============================================================================
 * Tabla de alta densidad para registrar, buscar, filtrar, editar, eliminar e
 * importar/exportar movimientos desde Excel (.xlsx) con total claridad contable.
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { TRANSACTION_TYPE_META } from '../data/initialData';
import { CurrencyCode, Transaction, TransactionType } from '../types/finance';
import { formatCurrency, formatMonthKey } from '../utils/financeCalculations';
import {
  downloadExcelTemplate,
  parseExcelTransactions,
} from '../utils/exportReports';

interface TransactionsViewProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  onAddNew: () => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onImportTransactions: (items: Transaction[]) => void;
  onNotify: (msg: string) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  currency,
  onAddNew,
  onEdit,
  onDelete,
  onImportTransactions,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Meses únicos disponibles para filtrar
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => set.add(t.date.slice(0, 7)));
    return Array.from(set).sort().reverse();
  }, [transactions]);

  // Aplicación de filtros en vivo
  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
        if (q) {
          const hay = `${tx.description} ${tx.category} ${tx.paymentMethod} ${tx.notes ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, typeFilter, monthFilter, search]);

  // Totales de la vista filtrada actual
  const filteredTotals = useMemo(() => {
    let inflows = 0;
    let outflows = 0;
    filteredTransactions.forEach((t) => {
      if (t.type === 'income') inflows += t.amount;
      else outflows += t.amount;
    });
    return { inflows, outflows, net: inflows - outflows };
  }, [filteredTransactions]);

  /** Procesa la importación de un archivo Excel .xlsx */
  const handleExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseExcelTransactions(file);
      if (parsed.length === 0) {
        onNotify('No se encontraron filas válidas en el archivo Excel.');
      } else {
        onImportTransactions(parsed);
        onNotify(`Se importaron ${parsed.length} movimientos desde Excel.`);
      }
    } catch {
      onNotify('No fue posible leer el archivo Excel. Verifica el formato con la plantilla.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            Registro diario · {transactions.length} movimientos guardados localmente
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Entradas y Salidas de Dinero
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleExcelFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={downloadExcelTemplate}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4 text-slate-500" />
            Plantilla XLSX
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="h-4 w-4 text-slate-500" />
            Importar Excel
          </button>
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Nuevo movimiento
          </button>
        </div>
      </div>

      {/* Banda resumen de la selección filtrada */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs text-slate-500">Entradas (vista actual)</p>
          <p className="mt-1 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
            +{formatCurrency(filteredTotals.inflows, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs text-slate-500">Salidas (vista actual)</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
            -{formatCurrency(filteredTotals.outflows, currency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs text-slate-500">Flujo Neto (vista actual)</p>
          <p
            className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
              filteredTotals.net >= 0 ? 'text-teal-800' : 'text-rose-700'
            }`}
          >
            {filteredTotals.net >= 0 ? '+' : ''}
            {formatCurrency(filteredTotals.net, currency)}
          </p>
        </div>
      </div>

      {/* Barra de búsqueda y filtros */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por concepto, categoría o método..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Filtro segmentado por tipo contable */}
          <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'income', label: 'Ingresos' },
                { id: 'cogs', label: 'COGS' },
                { id: 'opex', label: 'OpEx' },
                { id: 'tax_finance', label: 'Impuestos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Selector de mes */}
          <select
            aria-label="Filtrar por mes"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
          >
            <option value="all">Todos los meses</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthKey(m)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de movimientos */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredTransactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-base font-medium text-slate-900">
              No se encontraron movimientos con los filtros actuales
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Registra una nueva entrada o salida, o limpia los filtros de búsqueda.
            </p>
            <div className="mt-5 flex items-center gap-3">
              {(search || typeFilter !== 'all' || monthFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setTypeFilter('all');
                    setMonthFilter('all');
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Limpiar filtros
                </button>
              )}
              <button
                type="button"
                onClick={onAddNew}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
              >
                Registrar movimiento
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3">Clasificación · Categoría</th>
                  <th className="px-4 py-3">Método</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {tx.date}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{tx.description}</p>
                        {tx.notes && (
                          <p className="mt-0.5 text-xs text-slate-500">{tx.notes}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <span
                          className={`font-medium ${
                            isIncome ? 'text-emerald-700' : 'text-slate-800'
                          }`}
                        >
                          {TRANSACTION_TYPE_META[tx.type].shortLabel}
                        </span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span>{tx.category}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {tx.paymentMethod}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                          isIncome ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                            aria-label={`Editar ${tx.description}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(tx.id)}
                            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
                            aria-label={`Eliminar ${tx.description}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
