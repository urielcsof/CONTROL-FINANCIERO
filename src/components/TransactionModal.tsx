/**
 * ============================================================================
 * MODAL PARA REGISTRAR O EDITAR ENTRADAS Y SALIDAS DE DINERO
 * ============================================================================
 * Guía al emprendedor a elegir el tipo contable correcto (Ingreso, Costo de
 * Ventas COGS, Gasto Operativo OpEx o Impuestos/Financieros) para que los
 * márgenes bruto, operativo y neto se calculen automáticamente con precisión.
 */

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  CATEGORIES_BY_TYPE,
  PAYMENT_METHODS,
  TRANSACTION_TYPE_META,
} from '../data/initialData';
import { CurrencyCode, Transaction, TransactionType } from '../types/finance';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  currency: CurrencyCode;
  onClose: () => void;
  onSave: (tx: Omit<Transaction, 'id'>, existingId?: string) => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingTransaction,
  currency,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<TransactionType>('income');
  const [date, setDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<string>(CATEGORIES_BY_TYPE.income[0]);
  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string>('');

  // Sincroniza los campos del formulario cuando se abre el modal
  useEffect(() => {
    if (!isOpen) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setDate(editingTransaction.date);
      setDescription(editingTransaction.description);
      setCategory(editingTransaction.category);
      setAmount(String(editingTransaction.amount));
      setPaymentMethod(editingTransaction.paymentMethod);
      setNotes(editingTransaction.notes ?? '');
    } else {
      setType('income');
      setDate(new Date().toISOString().slice(0, 10));
      setDescription('');
      setCategory(CATEGORIES_BY_TYPE.income[0]);
      setAmount('');
      setPaymentMethod(PAYMENT_METHODS[0]);
      setNotes('');
    }
    setError('');
  }, [isOpen, editingTransaction]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const defaultCats = CATEGORIES_BY_TYPE[nextType];
    if (!defaultCats.includes(category)) {
      setCategory(defaultCats[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!description.trim()) {
      setError('Escribe una descripción clara para identificar el movimiento.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Ingresa un monto mayor a cero.');
      return;
    }

    onSave(
      {
        date,
        description: description.trim(),
        type,
        category: category.trim() || CATEGORIES_BY_TYPE[type][0],
        amount: numericAmount,
        paymentMethod,
        notes: notes.trim() || undefined,
      },
      editingTransaction?.id
    );
    onClose();
  };

  const availableCategories = CATEGORIES_BY_TYPE[type];
  const typeMeta = TRANSACTION_TYPE_META[type];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Cabecera del modal */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="tx-modal-title" className="text-lg font-semibold text-slate-900">
              {editingTransaction ? 'Editar movimiento' : 'Registrar movimiento de dinero'}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Clasifica cada entrada o salida para calcular tus márgenes automáticamente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            aria-label="Cerrar ventana"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          {/* Selector de tipo contable */}
          <div>
            <label className="block text-sm font-medium text-slate-800">
              Tipo de movimiento contable
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(['income', 'cogs', 'opex', 'tax_finance'] as TransactionType[]).map((itemType) => {
                const active = type === itemType;
                return (
                  <button
                    key={itemType}
                    type="button"
                    onClick={() => handleTypeChange(itemType)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-teal-700 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {TRANSACTION_TYPE_META[itemType].shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">{typeMeta.helper}</p>
          </div>

          {/* Monto y Fecha */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tx-amount" className="block text-sm font-medium text-slate-800">
                Monto ({currency})
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Ej. 12500"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="tx-date" className="block text-sm font-medium text-slate-800">
                Fecha
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label htmlFor="tx-desc" className="block text-sm font-medium text-slate-800">
              Descripción
            </label>
            <input
              id="tx-desc"
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Venta de paquete corporativo o compra de materia prima"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          {/* Categoría y Método de pago */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tx-category" className="block text-sm font-medium text-slate-800">
                Categoría
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tx-method" className="block text-sm font-medium text-slate-800">
                Método de pago
              </label>
              <select
                id="tx-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Notas opcionales */}
          <div>
            <label htmlFor="tx-notes" className="block text-sm font-medium text-slate-800">
              Notas adicionales (opcional)
            </label>
            <input
              id="tx-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Folio de factura, cliente o referencia"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          {error && (
            <p className="text-sm font-medium text-rose-700" role="alert">
              {error}
            </p>
          )}

          {/* Botones de acción */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 whitespace-nowrap"
            >
              {editingTransaction ? 'Guardar cambios' : 'Registrar movimiento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
