/**
 * ============================================================================
 * MOTOR DE CÁLCULOS FINANCIEROS, RAZONES, SIMULACIÓN Y DIAGNÓSTICOS
 * ============================================================================
 * Todas las funciones de este archivo son puras (sin efectos secundarios)
 * para garantizar precisión matemática, facilidad de auditoría y actualización
 * en tiempo real al mover cualquier control deslizable o editar un movimiento.
 */

import { CURRENCY_OPTIONS } from '../data/initialData';
import {
  BalanceSheet,
  BusinessProfile,
  CategoryBreakdown,
  CurrencyCode,
  CutoffPeriodType,
  DynamicInsight,
  FinancialCutoff,
  FinancialRatioItem,
  FinancialSummary,
  HealthStatus,
  MonthlySummary,
  ScenarioParams,
  ScenarioProjectionPoint,
  ScenarioResult,
  Transaction,
} from '../types/finance';

const SPANISH_MONTHS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

/** Formatea una cantidad monetaria respetando la moneda configurada */
export function formatCurrency(amount: number, currency: CurrencyCode = 'MXN'): string {
  const meta = CURRENCY_OPTIONS.find((c) => c.code === currency) ?? CURRENCY_OPTIONS[0];
  const isNegative = amount < 0;
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(abs));
  return `${isNegative ? '-' : ''}${meta.symbol}${formatted}`;
}

/** Formatea un porcentaje con un decimal fijo */
export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0.0%';
  return `${value.toFixed(decimals)}%`;
}

/** Formatea un multiplicador / razón financiera (ej. 1.85x) */
export function formatRatio(value: number, suffix = 'x'): string {
  if (!Number.isFinite(value)) return `0.00${suffix}`;
  return `${value.toFixed(2)}${suffix}`;
}

/** Convierte una clave YYYY-MM en etiqueta corta legible (ej. "Nov 2026") */
export function formatMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split('-');
  const idx = Number(month) - 1;
  if (idx >= 0 && idx < 12) {
    return `${SPANISH_MONTHS[idx]} ${year}`;
  }
  return monthKey;
}

/**
 * Calcula el estado de resultados completo, promedios mensuales, punto de equilibrio,
 * runway de caja y razones de balance a partir de las transacciones y el balance base.
 */
export function calculateFinancialSummary(
  transactions: Transaction[],
  balance: BalanceSheet
): FinancialSummary {
  let totalRevenue = 0;
  let totalCogs = 0;
  let totalOpex = 0;
  let totalTaxFinance = 0;

  // Mapas para agregación mensual y por categoría
  const monthlyMap = new Map<
    string,
    { revenue: number; cogs: number; opex: number; taxFinance: number }
  >();
  const expenseCatMap = new Map<string, { type: Transaction['type']; amount: number }>();
  const incomeCatMap = new Map<string, number>();

  for (const tx of transactions) {
    const amount = Number.isFinite(tx.amount) ? Math.max(0, tx.amount) : 0;
    const monthKey = tx.date.slice(0, 7); // YYYY-MM

    if (!monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, { revenue: 0, cogs: 0, opex: 0, taxFinance: 0 });
    }
    const bucket = monthlyMap.get(monthKey)!;

    if (tx.type === 'income') {
      totalRevenue += amount;
      bucket.revenue += amount;
      incomeCatMap.set(tx.category, (incomeCatMap.get(tx.category) ?? 0) + amount);
    } else if (tx.type === 'cogs') {
      totalCogs += amount;
      bucket.cogs += amount;
      const existing = expenseCatMap.get(tx.category);
      expenseCatMap.set(tx.category, {
        type: 'cogs',
        amount: (existing?.amount ?? 0) + amount,
      });
    } else if (tx.type === 'opex') {
      totalOpex += amount;
      bucket.opex += amount;
      const existing = expenseCatMap.get(tx.category);
      expenseCatMap.set(tx.category, {
        type: 'opex',
        amount: (existing?.amount ?? 0) + amount,
      });
    } else {
      totalTaxFinance += amount;
      bucket.taxFinance += amount;
      const existing = expenseCatMap.get(tx.category);
      expenseCatMap.set(tx.category, {
        type: 'tax_finance',
        amount: (existing?.amount ?? 0) + amount,
      });
    }
  }

  // Cálculos principales del Estado de Resultados (P&L)
  const totalExpenses = totalCogs + totalOpex + totalTaxFinance;
  const grossProfit = totalRevenue - totalCogs;
  const operatingProfit = grossProfit - totalOpex;
  const netProfit = operatingProfit - totalTaxFinance;

  // Márgenes y Eficiencia Operativa
  const grossMarginPct = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
  const operatingMarginPct = totalRevenue > 0 ? (operatingProfit / totalRevenue) * 100 : 0;
  const netMarginPct = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
  // Eficiencia Operativa = Gastos Operativos / Ingresos (menor % = estructura más eficiente)
  const operatingEfficiencyPct = totalRevenue > 0 ? (totalOpex / totalRevenue) * 100 : 0;
  const revenuePerOpexDollar = totalOpex > 0 ? totalRevenue / totalOpex : 0;

  // Construcción de serie mensual ordenada cronológicamente
  const sortedMonthKeys = Array.from(monthlyMap.keys()).sort();
  const monthlySeries: MonthlySummary[] = sortedMonthKeys.map((monthKey) => {
    const m = monthlyMap.get(monthKey)!;
    const mGross = m.revenue - m.cogs;
    const mOper = mGross - m.opex;
    const mNet = mOper - m.taxFinance;
    return {
      monthKey,
      label: formatMonthKey(monthKey),
      revenue: m.revenue,
      cogs: m.cogs,
      opex: m.opex,
      taxFinance: m.taxFinance,
      grossProfit: mGross,
      operatingProfit: mOper,
      netProfit: mNet,
      grossMarginPct: m.revenue > 0 ? (mGross / m.revenue) * 100 : 0,
      netMarginPct: m.revenue > 0 ? (mNet / m.revenue) * 100 : 0,
      operatingEfficiencyPct: m.revenue > 0 ? (m.opex / m.revenue) * 100 : 0,
    };
  });

  const activeMonthsCount = Math.max(1, monthlySeries.length);
  const avgMonthlyRevenue = totalRevenue / activeMonthsCount;
  const avgMonthlyCogs = totalCogs / activeMonthsCount;
  const avgMonthlyOpex = totalOpex / activeMonthsCount;
  const avgMonthlyTaxFinance = totalTaxFinance / activeMonthsCount;
  const avgMonthlyNetProfit = netProfit / activeMonthsCount;

  // Punto de Equilibrio Mensual = Gastos Operativos Mensuales / (Margen Bruto en decimal)
  const grossMarginDecimal = grossMarginPct / 100;
  const monthlyBreakEven =
    grossMarginDecimal > 0.01 ? avgMonthlyOpex / grossMarginDecimal : avgMonthlyOpex;
  const safetyMarginPct =
    avgMonthlyRevenue > 0
      ? ((avgMonthlyRevenue - monthlyBreakEven) / avgMonthlyRevenue) * 100
      : 0;

  // Efectivo actual estimado y Runway (meses de supervivencia de caja)
  const currentCash = Math.max(0, balance.initialCash + netProfit);
  const avgMonthlyBurn = avgMonthlyOpex + avgMonthlyCogs + avgMonthlyTaxFinance;
  // Si el negocio pierde dinero al mes, Runway = Caja / Pérdida mensual; si es rentable, medimos cobertura de gastos fijos
  const runwayMonths =
    avgMonthlyNetProfit < 0
      ? currentCash / Math.abs(avgMonthlyNetProfit)
      : avgMonthlyOpex > 0
      ? currentCash / avgMonthlyOpex
      : avgMonthlyBurn > 0
      ? currentCash / avgMonthlyBurn
      : 0;

  // Razones de Balance General (Liquidez, Solvencia, Rentabilidad sobre Activos y Capital)
  const currentAssets = currentCash + balance.accountsReceivable + balance.inventory;
  const totalAssets = currentAssets + balance.fixedAssets;
  const totalLiabilities = balance.shortTermDebt + balance.longTermDebt;
  const effectiveEquity = Math.max(1, balance.ownerEquity + netProfit);

  const currentRatio =
    balance.shortTermDebt > 0 ? currentAssets / balance.shortTermDebt : currentAssets > 0 ? 4 : 0;
  const quickRatio =
    balance.shortTermDebt > 0
      ? (currentAssets - balance.inventory) / balance.shortTermDebt
      : currentAssets > 0
      ? 3.5
      : 0;
  const debtRatioPct = totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0;

  // Anualizamos utilidad neta cuando hay menos de 12 meses para ROA y ROE comparables
  const annualizedNetProfit = avgMonthlyNetProfit * 12;
  const roaPct = totalAssets > 0 ? (annualizedNetProfit / totalAssets) * 100 : 0;
  const roePct = effectiveEquity > 0 ? (annualizedNetProfit / effectiveEquity) * 100 : 0;

  // Desglose por categorías ordenado de mayor a menor
  const expenseByCategory: CategoryBreakdown[] = Array.from(expenseCatMap.entries())
    .map(([category, info]) => ({
      category,
      type: info.type,
      amount: info.amount,
      percentage: totalExpenses > 0 ? (info.amount / totalExpenses) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const incomeByCategory: CategoryBreakdown[] = Array.from(incomeCatMap.entries())
    .map(([category, amount]) => ({
      category,
      type: 'income' as const,
      amount,
      percentage: totalRevenue > 0 ? (amount / totalRevenue) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    totalRevenue,
    totalCogs,
    totalOpex,
    totalTaxFinance,
    totalExpenses,
    grossProfit,
    operatingProfit,
    netProfit,
    grossMarginPct,
    operatingMarginPct,
    netMarginPct,
    operatingEfficiencyPct,
    revenuePerOpexDollar,
    activeMonthsCount,
    avgMonthlyRevenue,
    avgMonthlyCogs,
    avgMonthlyOpex,
    avgMonthlyTaxFinance,
    avgMonthlyNetProfit,
    monthlyBreakEven,
    safetyMarginPct,
    currentCash,
    runwayMonths,
    currentAssets,
    totalAssets,
    totalLiabilities,
    currentRatio,
    quickRatio,
    debtRatioPct,
    roaPct,
    roePct,
    monthlySeries,
    expenseByCategory,
    incomeByCategory,
  };
}

/** Helper para asignar semáforo semántico con etiqueta textual accesible */
function evaluateThreshold(
  value: number,
  optimalMin: number,
  warningMin: number,
  lowerIsBetter = false
): { status: HealthStatus; statusLabel: string } {
  if (lowerIsBetter) {
    if (value <= optimalMin) return { status: 'optimal', statusLabel: 'Óptimo' };
    if (value <= warningMin) return { status: 'warning', statusLabel: 'Atención' };
    return { status: 'critical', statusLabel: 'Crítico' };
  }
  if (value >= optimalMin) return { status: 'optimal', statusLabel: 'Óptimo' };
  if (value >= warningMin) return { status: 'warning', statusLabel: 'Atención' };
  return { status: 'critical', statusLabel: 'Crítico' };
}

/**
 * Construye el catálogo completo de Razones Financieras con sus fórmulas,
 * valores de referencia y evaluación automática para el panel y los reportes PDF/XLSX.
 */
export function buildFinancialRatios(
  summary: FinancialSummary,
  currency: CurrencyCode
): FinancialRatioItem[] {
  const grossEval = evaluateThreshold(summary.grossMarginPct, 55, 35);
  const operEval = evaluateThreshold(summary.operatingMarginPct, 25, 12);
  const netEval = evaluateThreshold(summary.netMarginPct, 18, 8);
  const effEval = evaluateThreshold(summary.operatingEfficiencyPct, 35, 50, true);
  const safetyEval = evaluateThreshold(summary.safetyMarginPct, 30, 10);
  const liqEval = evaluateThreshold(summary.currentRatio, 1.5, 1.1);
  const acidEval = evaluateThreshold(summary.quickRatio, 1.0, 0.8);
  const debtEval = evaluateThreshold(summary.debtRatioPct, 45, 65, true);
  const roaEval = evaluateThreshold(summary.roaPct, 15, 7);
  const roeEval = evaluateThreshold(summary.roePct, 20, 10);

  return [
    {
      id: 'gross_margin',
      name: 'Margen Bruto',
      group: 'Rentabilidad',
      value: summary.grossMarginPct,
      formattedValue: formatPercent(summary.grossMarginPct),
      formula: '(Ingresos − Costo de Ventas) / Ingresos',
      benchmark: 'Ideal ≥ 55% (servicios/digital) o ≥ 40% (comercio)',
      ...grossEval,
      explanation:
        'Indica cuánto dinero te queda de cada venta tras pagar el costo directo del producto o servicio para cubrir tu operación.',
    },
    {
      id: 'operating_margin',
      name: 'Margen Operativo (EBIT)',
      group: 'Rentabilidad',
      value: summary.operatingMarginPct,
      formattedValue: formatPercent(summary.operatingMarginPct),
      formula: '(Utilidad Bruta − Gastos Operativos) / Ingresos',
      benchmark: 'Ideal ≥ 25%',
      ...operEval,
      explanation:
        'Mide la capacidad real del núcleo del negocio para generar ganancias antes de impuestos y gastos financieros.',
    },
    {
      id: 'net_margin',
      name: 'Margen Neto',
      group: 'Rentabilidad',
      value: summary.netMarginPct,
      formattedValue: formatPercent(summary.netMarginPct),
      formula: 'Utilidad Neta / Ingresos Totales',
      benchmark: 'Ideal ≥ 18% · Saludable ≥ 10%',
      ...netEval,
      explanation:
        'Es el porcentaje final que realmente conservas como ganancia libre después de absolutamente todos los costos, gastos e impuestos.',
    },
    {
      id: 'operating_efficiency',
      name: 'Ratio de Eficiencia Operativa',
      group: 'Eficiencia',
      value: summary.operatingEfficiencyPct,
      formattedValue: formatPercent(summary.operatingEfficiencyPct),
      formula: 'Gastos Operativos (OpEx) / Ingresos',
      benchmark: 'Ideal ≤ 35% (menor es más eficiente)',
      ...effEval,
      explanation:
        'Muestra qué porcentaje de tus ventas consume tu estructura fija (nómina, renta, marketing, software). Cuanto más bajo, más escalable es tu emprendimiento.',
    },
    {
      id: 'revenue_per_opex',
      name: 'Productividad del Gasto Operativo',
      group: 'Eficiencia',
      value: summary.revenuePerOpexDollar,
      formattedValue: formatRatio(summary.revenuePerOpexDollar),
      formula: 'Ingresos Totales / Gastos Operativos',
      benchmark: 'Ideal ≥ 2.80x por cada peso operativo',
      ...evaluateThreshold(summary.revenuePerOpexDollar, 2.8, 2.0),
      explanation:
        'Cuántos pesos de ingreso genera tu negocio por cada peso invertido en gastos operativos.',
    },
    {
      id: 'safety_margin',
      name: 'Margen de Seguridad (Punto de Equilibrio)',
      group: 'Eficiencia',
      value: summary.safetyMarginPct,
      formattedValue: `${formatPercent(summary.safetyMarginPct)} (PE: ${formatCurrency(summary.monthlyBreakEven, currency)})`,
      formula: '(Venta Mensual Prom. − Punto de Equilibrio) / Venta Mensual',
      benchmark: 'Ideal ≥ 30% sobre el punto de equilibrio',
      ...safetyEval,
      explanation:
        'Cuánto podrían caer tus ventas mensuales antes de empezar a registrar pérdidas operativas.',
    },
    {
      id: 'current_ratio',
      name: 'Razón Corriente (Liquidez)',
      group: 'Liquidez',
      value: summary.currentRatio,
      formattedValue: formatRatio(summary.currentRatio),
      formula: 'Activo Circulante / Pasivo a Corto Plazo',
      benchmark: 'Ideal 1.50x – 2.50x',
      ...liqEval,
      explanation:
        'Mide cuántas veces puedes cubrir tus compromisos a menos de 12 meses con tu efectivo, cuentas por cobrar e inventario.',
    },
    {
      id: 'quick_ratio',
      name: 'Prueba Ácida',
      group: 'Liquidez',
      value: summary.quickRatio,
      formattedValue: formatRatio(summary.quickRatio),
      formula: '(Activo Circulante − Inventario) / Pasivo Corto Plazo',
      benchmark: 'Ideal ≥ 1.00x',
      ...acidEval,
      explanation:
        'Evalúa tu capacidad de pagar deudas inmediatas sin depender de vender tu inventario actual.',
    },
    {
      id: 'debt_ratio',
      name: 'Nivel de Endeudamiento',
      group: 'Solvencia',
      value: summary.debtRatioPct,
      formattedValue: formatPercent(summary.debtRatioPct),
      formula: 'Pasivo Total / Activo Total',
      benchmark: 'Ideal ≤ 45%',
      ...debtEval,
      explanation:
        'Porcentaje de los activos del emprendimiento que está financiado con deuda externa frente a capital propio.',
    },
    {
      id: 'roa',
      name: 'ROA (Retorno sobre Activos Anualizado)',
      group: 'Rentabilidad',
      value: summary.roaPct,
      formattedValue: formatPercent(summary.roaPct),
      formula: 'Utilidad Neta Anualizada / Activos Totales',
      benchmark: 'Ideal ≥ 15%',
      ...roaEval,
      explanation:
        'Mide qué tan eficientemente estás convirtiendo tus activos (efectivo, inventario, equipo) en utilidades anuales.',
    },
    {
      id: 'roe',
      name: 'ROE (Retorno sobre Capital Anualizado)',
      group: 'Solvencia',
      value: summary.roePct,
      formattedValue: formatPercent(summary.roePct),
      formula: 'Utilidad Neta Anualizada / Capital Contable',
      benchmark: 'Ideal ≥ 20%',
      ...roeEval,
      explanation:
        'Rendimiento anual que genera tu negocio sobre el patrimonio propio invertido.',
    },
  ];
}

/**
 * Motor del Simulador Interactivo de Escenarios en Tiempo Real.
 * Aplica los cambios de los sliders sobre la base mensual promedio actual y
 * proyecta mes a mes la caja acumulada y utilidad comparada contra el escenario base.
 */
export function runScenarioSimulation(
  summary: FinancialSummary,
  params: ScenarioParams
): ScenarioResult {
  const baseRevenue = Math.max(0, summary.avgMonthlyRevenue);
  const baseCogs = Math.max(0, summary.avgMonthlyCogs);
  const baseOpex = Math.max(0, summary.avgMonthlyOpex);
  const baseTaxRate =
    summary.operatingProfit > 0
      ? Math.min(0.45, Math.max(0, summary.totalTaxFinance / summary.operatingProfit))
      : 0.2;

  // Factores de variación desde los sliders
  const priceFactor = 1 + params.priceChangePct / 100;
  const volumeFactor = 1 + params.volumeChangePct / 100;
  const cogsUnitFactor = 1 + params.cogsChangePct / 100;
  const opexFactor = 1 + params.opexChangePct / 100;
  const simTaxRate = params.taxRatePct / 100;

  // Mes 1 simulado (efecto instantáneo de decisiones de precio, volumen y costos)
  const monthlyRevenue = baseRevenue * priceFactor * volumeFactor;
  // El COGS escala tanto con el volumen de unidades como con el costo unitario
  const monthlyCogs = baseCogs * volumeFactor * cogsUnitFactor;
  const monthlyOpex = baseOpex * opexFactor;
  const monthlyGrossProfit = monthlyRevenue - monthlyCogs;
  const monthlyOperatingProfit = monthlyGrossProfit - monthlyOpex;
  const monthlyTax = monthlyOperatingProfit > 0 ? monthlyOperatingProfit * simTaxRate : 0;
  const monthlyNetProfit = monthlyOperatingProfit - monthlyTax;

  const grossMarginPct = monthlyRevenue > 0 ? (monthlyGrossProfit / monthlyRevenue) * 100 : 0;
  const netMarginPct = monthlyRevenue > 0 ? (monthlyNetProfit / monthlyRevenue) * 100 : 0;
  const operatingEfficiencyPct = monthlyRevenue > 0 ? (monthlyOpex / monthlyRevenue) * 100 : 0;
  const monthlyBreakEven =
    grossMarginPct > 1 ? monthlyOpex / (grossMarginPct / 100) : monthlyOpex;

  // Proyección mes a mes con crecimiento compuesto mensual
  const projection: ScenarioProjectionPoint[] = [];
  let baselineCash = summary.currentCash;
  let simulatedCash = summary.currentCash;
  const growthFactor = 1 + params.monthlyGrowthPct / 100;

  // Utilidad neta mensual base constante (para contraste limpio contra el escenario simulado)
  const baseOperProfit = baseRevenue - baseCogs - baseOpex;
  const baseTax = baseOperProfit > 0 ? baseOperProfit * baseTaxRate : 0;
  const baseNetProfit = baseOperProfit - baseTax;

  for (let m = 1; m <= params.horizonMonths; m++) {
    const compound = Math.pow(growthFactor, m - 1);
    const mRev = monthlyRevenue * compound;
    // El COGS crece proporcionalmente al volumen compuesto; el OpEx se mantiene semi-fijo (20% variable)
    const mCogs = monthlyCogs * compound;
    const mOpex = monthlyOpex * (1 + (compound - 1) * 0.2);
    const mOper = mRev - mCogs - mOpex;
    const mTax = mOper > 0 ? mOper * simTaxRate : 0;
    const mNet = mOper - mTax;

    baselineCash += baseNetProfit;
    simulatedCash += mNet;

    projection.push({
      month: m,
      label: `Mes ${m}`,
      baselineRevenue: Math.round(baseRevenue),
      simulatedRevenue: Math.round(mRev),
      baselineNetProfit: Math.round(baseNetProfit),
      simulatedNetProfit: Math.round(mNet),
      baselineCumulativeCash: Math.round(baselineCash),
      simulatedCumulativeCash: Math.round(simulatedCash),
    });
  }

  return {
    monthlyRevenue,
    monthlyCogs,
    monthlyOpex,
    monthlyTax,
    monthlyGrossProfit,
    monthlyNetProfit,
    grossMarginPct,
    netMarginPct,
    operatingEfficiencyPct,
    monthlyBreakEven,
    endingCash: simulatedCash,
    baselineEndingCash: baselineCash,
    cashDelta: simulatedCash - baselineCash,
    projection,
  };
}

/**
 * Genera consejos y diagnósticos financieros 100% dinámicos basados en los
 * números reales del emprendedor, con impacto monetario cuantificado.
 */
export function generateDynamicInsights(
  summary: FinancialSummary,
  currency: CurrencyCode
): DynamicInsight[] {
  const insights: DynamicInsight[] = [];

  if (summary.totalRevenue <= 0) {
    return [
      {
        id: 'insight-empty',
        title: 'Registra tus primeros ingresos y egresos',
        status: 'warning',
        statusLabel: 'Pendiente',
        metricContext: 'Sin ingresos registrados todavía',
        diagnosis:
          'Aún no hay suficientes movimientos para diagnosticar tus márgenes y eficiencia operativa.',
        actionStep:
          'Agrega al menos tus ventas, costos directos y gastos fijos del último mes en el Libro de Movimientos.',
        estimatedImpact: 'Diagnóstico inmediato al ingresar datos',
      },
    ];
  }

  // 1. Diagnóstico de Margen Bruto
  const fivePctPriceLift = summary.avgMonthlyRevenue * 0.05 * 12;
  if (summary.grossMarginPct < 45) {
    insights.push({
      id: 'insight-gross-low',
      title: 'Margen Bruto ajustado: revisa precios y costo directo',
      status: 'critical',
      statusLabel: 'Crítico',
      metricContext: `Margen Bruto actual: ${formatPercent(summary.grossMarginPct)}`,
      diagnosis:
        'Tu costo de ventas absorbe más de la mitad de cada peso vendido, dejando poco margen para cubrir gastos fijos y crecer.',
      actionStep:
        'Renegocia tus 3 insumos principales buscando -5% en costo y prueba un incremento de +5% en precio en tus productos estrella.',
      estimatedImpact: `+${formatCurrency(fivePctPriceLift, currency)} / año en utilidad bruta`,
    });
  } else if (summary.grossMarginPct < 60) {
    insights.push({
      id: 'insight-gross-mid',
      title: 'Oportunidad para expandir tu Margen Bruto hacia 60%+',
      status: 'warning',
      statusLabel: 'Atención',
      metricContext: `Margen Bruto actual: ${formatPercent(summary.grossMarginPct)}`,
      diagnosis:
        'Tu margen es saludable, pero optimizar logística o crear paquetes de mayor valor te dará un colchón mucho más fuerte.',
      actionStep:
        'Agrupa tus productos más rentables en combos y revisa comisiones directas o costos de envío por pedido.',
      estimatedImpact: `+${formatCurrency(fivePctPriceLift, currency)} / año aplicando +5% en ticket`,
    });
  } else {
    insights.push({
      id: 'insight-gross-strong',
      title: 'Margen Bruto sólido: ventaja competitiva para escalar',
      status: 'optimal',
      statusLabel: 'Óptimo',
      metricContext: `Margen Bruto actual: ${formatPercent(summary.grossMarginPct)}`,
      diagnosis:
        'Generas una contribución excelente por cada venta. Puedes invertir de forma controlada en adquisición de clientes sin comprometer tu caja.',
      actionStep:
        'Protege este margen documentando tus costos unitarios mensualmente y evitando descuentos agresivos innecesarios.',
      estimatedImpact: `Margen disponible de ${formatCurrency(summary.avgMonthlyRevenue - summary.avgMonthlyCogs, currency)} / mes`,
    });
  }

  // 2. Diagnóstico de Eficiencia Operativa
  const tenPctOpexSave = summary.avgMonthlyOpex * 0.1 * 12;
  if (summary.operatingEfficiencyPct > 45) {
    insights.push({
      id: 'insight-opex-high',
      title: 'Estructura operativa pesada frente a ventas actuales',
      status: 'critical',
      statusLabel: 'Crítico',
      metricContext: `Eficiencia Operativa: ${formatPercent(summary.operatingEfficiencyPct)} de tus ingresos`,
      diagnosis:
        'Tus gastos fijos (OpEx) están consumiendo una porción elevada de los ingresos, elevando tu punto de equilibrio mensual.',
      actionStep:
        'Audita suscripciones, renegocia gastos fijos y prioriza inversión solo en canales de marketing con retorno medible.',
      estimatedImpact: `Ahorro de ${formatCurrency(tenPctOpexSave, currency)} / año reduciendo 10% OpEx`,
    });
  } else if (summary.operatingEfficiencyPct > 35) {
    insights.push({
      id: 'insight-opex-mid',
      title: 'Eficiencia Operativa en rango moderado',
      status: 'warning',
      statusLabel: 'Atención',
      metricContext: `OpEx / Ingresos: ${formatPercent(summary.operatingEfficiencyPct)} (${formatRatio(summary.revenuePerOpexDollar)} retorno)`,
      diagnosis:
        'Tu operación está controlada, aunque todavía hay margen para automatizar tareas y mantener fijos tus gastos mientras crecen las ventas.',
      actionStep:
        'Establece un tope máximo de OpEx equivalente al 35% de tus ingresos mensuales.',
      estimatedImpact: `Liberarías ${formatCurrency(tenPctOpexSave, currency)} / año optimizando 10%`,
    });
  } else {
    insights.push({
      id: 'insight-opex-strong',
      title: 'Alta Eficiencia Operativa y apalancamiento',
      status: 'optimal',
      statusLabel: 'Óptimo',
      metricContext: `OpEx / Ingresos: ${formatPercent(summary.operatingEfficiencyPct)} (${formatRatio(summary.revenuePerOpexDollar)} retorno)`,
      diagnosis:
        'Cada peso en tu estructura operativa produce un rendimiento destacado, señal de una operación ligera y bien administrada.',
      actionStep:
        'Reinvierte parte del excedente operativo en retención de clientes y reserva de emergencia.',
      estimatedImpact: `Punto de equilibrio cubierto con ${formatPercent(summary.safetyMarginPct)} de holgura`,
    });
  }

  // 3. Diagnóstico de Liquidez y Caja
  if (summary.currentRatio < 1.2 || summary.runwayMonths < 3) {
    insights.push({
      id: 'insight-cash-risk',
      title: 'Alerta de liquidez y colchón de caja a corto plazo',
      status: 'critical',
      statusLabel: 'Crítico',
      metricContext: `Razón Corriente: ${formatRatio(summary.currentRatio)} · Runway: ${summary.runwayMonths.toFixed(1)} meses`,
      diagnosis:
        'Tu margen de maniobra ante un mes flojo o un retraso en cobranza es reducido.',
      actionStep:
        'Acelera el cobro de cuentas por cobrar, exige anticipos en ventas nuevas y pausa gastos no críticos hasta reunir al menos 4 meses de caja.',
      estimatedImpact: `Objetivo de reserva: ${formatCurrency(summary.avgMonthlyOpex * 4, currency)}`,
    });
  } else {
    insights.push({
      id: 'insight-cash-healthy',
      title: 'Liquidez saludable y respaldo de caja',
      status: 'optimal',
      statusLabel: 'Óptimo',
      metricContext: `Razón Corriente: ${formatRatio(summary.currentRatio)} · Cobertura OpEx: ${summary.runwayMonths.toFixed(1)} meses`,
      diagnosis:
        'Cuentas con liquidez sólida para cumplir tus obligaciones de corto plazo y aprovechar descuentos por pronto pago con proveedores.',
      actionStep:
        'Coloca tu reserva excedente (por encima de 3 meses de gastos) en instrumentos líquidos de bajo riesgo mientras defines tu siguiente expansión.',
      estimatedImpact: `Caja disponible estimada: ${formatCurrency(summary.currentCash, currency)}`,
    });
  }

  // 4. Diagnóstico de Margen Neto y Reinversión
  if (summary.netMarginPct < 10) {
    insights.push({
      id: 'insight-net-low',
      title: 'Margen Neto reducido: protege tu rentabilidad final',
      status: 'warning',
      statusLabel: 'Atención',
      metricContext: `Margen Neto actual: ${formatPercent(summary.netMarginPct)}`,
      diagnosis:
        'Después de pagar todos los costos, gastos e impuestos, queda menos del 10% libre como ganancia real.',
      actionStep:
        'Revisa comisiones de pasarela, deducciones fiscales permitidas con tu contador y combina un ajuste de +3% en precio con -5% en OpEx.',
      estimatedImpact: `Meta saludable (15% neto): ${formatCurrency(summary.avgMonthlyRevenue * 0.15, currency)} / mes`,
    });
  }

  return insights;
}

/** Etiquetas legibles para cada tipo de corte financiero */
export const CUTOFF_PERIOD_LABELS: Record<CutoffPeriodType, string> = {
  monthly: 'Mensual',
  bimonthly: 'Bimestral',
  quarterly: 'Trimestral',
  semiannual: 'Semestral',
  annual: 'Anual',
  auto_reset: 'Automático (Puesta en ceros)',
};

const FULL_SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

/** Devuelve el último día calendario de un mes (month1Based: 1..12) */
function lastDayOfMonth(year: number, month1Based: number): string {
  const date = new Date(year, month1Based, 0);
  const mm = String(month1Based).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

/**
 * Calcula las fechas exactas (startDate, endDate) y título descriptivo para
 * cortes Mensuales, Bimestrales, Trimestrales, Semestrales o Anuales.
 * @param periodType Periodicidad elegida
 * @param year Año calendario (ej. 2026)
 * @param subIndex Índice 1-based del periodo (mes 1-12, bimestre 1-6, trimestre 1-4, semestre 1-2)
 */
export function getPeriodDateRange(
  periodType: Exclude<CutoffPeriodType, 'auto_reset'>,
  year: number,
  subIndex: number
): { startDate: string; endDate: string; defaultTitle: string } {
  if (periodType === 'monthly') {
    const m = Math.min(12, Math.max(1, subIndex));
    const mm = String(m).padStart(2, '0');
    return {
      startDate: `${year}-${mm}-01`,
      endDate: lastDayOfMonth(year, m),
      defaultTitle: `Corte Mensual · ${FULL_SPANISH_MONTHS[m - 1]} ${year}`,
    };
  }

  if (periodType === 'bimonthly') {
    const b = Math.min(6, Math.max(1, subIndex));
    const startMonth = (b - 1) * 2 + 1;
    const endMonth = startMonth + 1;
    return {
      startDate: `${year}-${String(startMonth).padStart(2, '0')}-01`,
      endDate: lastDayOfMonth(year, endMonth),
      defaultTitle: `Corte Bimestral B${b} (${SPANISH_MONTHS[startMonth - 1]}–${SPANISH_MONTHS[endMonth - 1]} ${year})`,
    };
  }

  if (periodType === 'quarterly') {
    const q = Math.min(4, Math.max(1, subIndex));
    const startMonth = (q - 1) * 3 + 1;
    const endMonth = startMonth + 2;
    return {
      startDate: `${year}-${String(startMonth).padStart(2, '0')}-01`,
      endDate: lastDayOfMonth(year, endMonth),
      defaultTitle: `Corte Trimestral Q${q} (${SPANISH_MONTHS[startMonth - 1]}–${SPANISH_MONTHS[endMonth - 1]} ${year})`,
    };
  }

  if (periodType === 'semiannual') {
    const s = subIndex === 2 ? 2 : 1;
    const startMonth = s === 1 ? 1 : 7;
    const endMonth = s === 1 ? 6 : 12;
    return {
      startDate: `${year}-${String(startMonth).padStart(2, '0')}-01`,
      endDate: lastDayOfMonth(year, endMonth),
      defaultTitle: `Corte Semestral S${s} (${SPANISH_MONTHS[startMonth - 1]}–${SPANISH_MONTHS[endMonth - 1]} ${year})`,
    };
  }

  // Anual
  return {
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
    defaultTitle: `Corte Anual ${year}`,
  };
}

/** Filtra transacciones dentro de un rango de fechas ISO inclusivo [startDate, endDate] */
export function filterTransactionsByRange(
  transactions: Transaction[],
  startDate: string,
  endDate: string
): Transaction[] {
  return transactions.filter((tx) => tx.date >= startDate && tx.date <= endDate);
}

/**
 * Genera una fotografía inmutable (FinancialCutoff) lista para guardarse en IndexedDB.
 * Sirve tanto para cortes periódicos (mensual/bimestral/trimestral/semestral/anual)
 * como para el corte automático previo al botón "Poner todo en ceros".
 */
export function createFinancialCutoff(options: {
  profile: BusinessProfile;
  balance: BalanceSheet;
  transactions: Transaction[];
  periodType: CutoffPeriodType;
  startDate: string;
  endDate: string;
  title: string;
  trigger: 'manual' | 'auto_reset';
  notes?: string;
  existingCutoffsCount: number;
}): FinancialCutoff {
  const {
    profile,
    balance,
    transactions,
    periodType,
    startDate,
    endDate,
    title,
    trigger,
    notes,
    existingCutoffsCount,
  } = options;

  const year = new Date().getFullYear();
  const seq = String(existingCutoffsCount + 1).padStart(3, '0');
  const folio = `CRT-${year}-${seq}`;

  const summary = calculateFinancialSummary(transactions, balance);
  const ratios = buildFinancialRatios(summary, profile.currency);

  return {
    id: `cutoff-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    folio,
    title: title.trim() || `Corte ${CUTOFF_PERIOD_LABELS[periodType]}`,
    periodType,
    startDate,
    endDate,
    createdAt: new Date().toISOString(),
    trigger,
    notes: notes?.trim() || undefined,
    currency: profile.currency,
    businessName: profile.name,
    transactionCount: transactions.length,
    summary,
    ratios,
    balanceSnapshot: { ...balance },
    transactionsSnapshot: transactions.map((t) => ({ ...t })),
  };
}

