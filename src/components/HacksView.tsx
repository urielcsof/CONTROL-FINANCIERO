/**
 * ============================================================================
 * CONSEJOS PERSONALIZADOS Y HACKS FINANCIEROS PARA EMPRENDEDORES
 * ============================================================================
 * Combina dos capas:
 * 1. Diagnóstico automático cuantificado basado en los márgenes, OpEx y caja
 *    reales del emprendedor.
 * 2. Biblioteca accionable de hacks financieros filtrable por objetivo.
 */

import React, { useState } from 'react';
import { FINANCIAL_HACKS_LIBRARY } from '../data/initialData';
import { DynamicInsight, FinancialHack, HealthStatus } from '../types/finance';

interface HacksViewProps {
  insights: DynamicInsight[];
  onGoToSimulator: () => void;
}

function statusColor(status: HealthStatus): string {
  if (status === 'optimal') return 'text-emerald-700';
  if (status === 'warning') return 'text-amber-700';
  return 'text-rose-700';
}

const HACK_CATEGORIES: ('Todos' | FinancialHack['category'])[] = [
  'Todos',
  'Precios y Margen',
  'Flujo de Caja',
  'Reducción de Costos',
  'Impuestos y Estructura',
  'Crecimiento',
];

export const HacksView: React.FC<HacksViewProps> = ({
  insights,
  onGoToSimulator,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<'Todos' | FinancialHack['category']>('Todos');

  const filteredHacks =
    selectedCategory === 'Todos'
      ? FINANCIAL_HACKS_LIBRARY
      : FINANCIAL_HACKS_LIBRARY.filter((h) => h.category === selectedCategory);

  return (
    <div className="space-y-10">
      {/* Cabecera */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            Inteligencia práctica basada en tus cifras reales + estrategias probadas
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Consejos y Hacks Financieros
          </h1>
        </div>
        <button
          type="button"
          onClick={onGoToSimulator}
          className="self-start rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap lg:self-auto"
        >
          Probar impacto en el simulador
        </button>
      </div>

      {/* Bloque 1: Diagnóstico dinámico calculado sobre tus números */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            01. Diagnóstico automático de tu negocio hoy
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Recomendaciones priorizadas según tus márgenes, eficiencia operativa y liquidez actual.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {insights.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className={`font-semibold ${statusColor(item.status)}`}>
                    {item.statusLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {item.metricContext}
                  </span>
                </div>

                <h3 className="mt-2 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.diagnosis}
                </p>
              </div>

              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                <p className="text-slate-800">
                  <span className="font-semibold">Acción sugerida:</span> {item.actionStep}
                </p>
                <p className="font-mono text-xs font-medium text-teal-800 tabular-nums">
                  Impacto estimado: {item.estimatedImpact}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Bloque 2: Biblioteca de Hacks Financieros accionables */}
      <section className="space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              02. Manual de Hacks Financieros para Emprendedores
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Tácticas concretas para proteger flujo de caja, expandir márgenes y escalar sin asfixiar tu liquidez.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {HACK_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {filteredHacks.map((hack) => (
            <article
              key={hack.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-teal-800">{hack.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{hack.impactLevel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{hack.effort}</span>
                </div>

                <h3 className="mt-2 text-base font-semibold text-slate-900">
                  {hack.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {hack.summary}
                </p>

                <ol className="mt-4 space-y-2 text-sm text-slate-700">
                  {hack.steps.map((step, i) => (
                    <li key={step} className="flex gap-2.5">
                      <span className="font-mono text-xs font-semibold text-slate-400 pt-0.5">
                        0{i + 1}.
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <p className="mt-5 border-t border-slate-100 pt-3.5 text-xs font-medium text-slate-700">
                Regla práctica: {hack.ruleOfThumb}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
