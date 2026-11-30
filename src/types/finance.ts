/**
 * ============================================================================
 * TIPOS Y MODELOS DE DATOS FINANCIEROS — CAUDAL
 * ============================================================================
 * Este archivo define toda la estructura de datos que utiliza el programa.
 * Clasificar las salidas en Costo de Ventas (COGS), Gastos Operativos (OpEx)
 * e Impuestos/Financieros permite calcular automáticamente el Margen Bruto,
 * la Eficiencia Operativa y el Margen Neto con rigor contable.
 */

/** Tipo contable de cada movimiento de dinero */
export type TransactionType = 'income' | 'cogs' | 'opex' | 'tax_finance';

/** Monedas soportadas por la aplicación */
export type CurrencyCode = 'MXN' | 'USD' | 'EUR' | 'COP' | 'ARS' | 'CLP' | 'PEN';

/** Secciones principales de navegación de la app */
export type AppSection =
  | 'dashboard'
  | 'company'
  | 'transactions'
  | 'ratios'
  | 'cutoffs'
  | 'simulator'
  | 'hacks'
  | 'guide';

/** Registro individual de una entrada o salida de dinero */
export interface Transaction {
  id: string;
  /** Fecha en formato ISO YYYY-MM-DD */
  date: string;
  /** Descripción breve y clara del movimiento */
  description: string;
  /** Clasificación contable para el estado de resultados */
  type: TransactionType;
  /** Categoría específica (ej. Ventas Online, Materia Prima, Nómina, Marketing) */
  category: string;
  /** Monto siempre positivo; el tipo define si suma o resta al flujo */
  amount: number;
  /** Método de pago (Transferencia, Tarjeta, Efectivo, Domiciliación) */
  paymentMethod: string;
  /** Notas opcionales para control del emprendedor */
  notes?: string;
}

/**
 * Datos de Balance General simplificado para calcular razones de liquidez,
 * solvencia, endeudamiento, ROA, ROE y meses de supervivencia (Runway).
 */
export interface BalanceSheet {
  /** Efectivo inicial disponible en caja y bancos antes de los movimientos */
  initialCash: number;
  /** Dinero que los clientes deben al negocio (facturas por cobrar) */
  accountsReceivable: number;
  /** Valor del inventario o mercancía disponible para la venta */
  inventory: number;
  /** Valor de maquinaria, equipo de cómputo, mobiliario y vehículos */
  fixedAssets: number;
  /** Deudas y obligaciones a pagar en menos de 12 meses (proveedores, tarjetas) */
  shortTermDebt: number;
  /** Créditos o préstamos a más de 12 meses */
  longTermDebt: number;
  /** Capital aportado por los socios / emprendedor */
  ownerEquity: number;
}

/** Perfil de la empresa dada de alta por el emprendedor para reportes y configuración */
export interface BusinessProfile {
  name: string;
  legalName?: string;
  taxId?: string;
  industry: string;
  currency: CurrencyCode;
  ownerName: string;
  email?: string;
  phone?: string;
  city?: string;
  /** Indica si el usuario ya completó el alta de su propia empresa */
  isConfigured?: boolean;
}

/** Identificadores de todos los indicadores clave (KPIs) personalizables */
export type KPIId =
  | 'total_revenue'
  | 'total_expenses'
  | 'net_profit'
  | 'gross_margin'
  | 'net_margin'
  | 'operating_efficiency'
  | 'break_even'
  | 'runway_months'
  | 'current_ratio'
  | 'roe';

/** Configuración individual de cada KPI en el Dashboard */
export interface KPIConfig {
  id: KPIId;
  label: string;
  shortDescription: string;
  visible: boolean;
  /** Meta personalizada por el emprendedor para evaluar cumplimiento */
  target?: number;
  /** Unidad para mostrar la meta ('%' | 'currency' | 'x' | 'months') */
  unit: 'currency' | 'percent' | 'ratio' | 'months';
  /** Indica si un valor menor es mejor (ej. eficiencia operativa = OpEx/Ingresos) */
  lowerIsBetter?: boolean;
}

/** Resumen mensual consolidado para gráficas y reportes */
export interface MonthlySummary {
  /** Clave YYYY-MM */
  monthKey: string;
  /** Etiqueta legible (ej. "Jun 2026") */
  label: string;
  revenue: number;
  cogs: number;
  opex: number;
  taxFinance: number;
  grossProfit: number;
  operatingProfit: number;
  netProfit: number;
  grossMarginPct: number;
  netMarginPct: number;
  operatingEfficiencyPct: number;
}

/** Desglose por categoría de egresos o ingresos */
export interface CategoryBreakdown {
  category: string;
  type: TransactionType;
  amount: number;
  percentage: number;
}

/** Resultado completo del motor de cálculo financiero */
export interface FinancialSummary {
  totalRevenue: number;
  totalCogs: number;
  totalOpex: number;
  totalTaxFinance: number;
  totalExpenses: number;
  grossProfit: number;
  operatingProfit: number;
  netProfit: number;
  /** Margen Bruto (%) = (Ingresos - COGS) / Ingresos * 100 */
  grossMarginPct: number;
  /** Margen Operativo (%) = (Utilidad Bruta - OpEx) / Ingresos * 100 */
  operatingMarginPct: number;
  /** Margen Neto (%) = Utilidad Neta / Ingresos * 100 */
  netMarginPct: number;
  /** Eficiencia Operativa (%) = OpEx / Ingresos * 100 (menor = más eficiente) */
  operatingEfficiencyPct: number;
  /** Retorno operativo por cada $1 invertido en OpEx */
  revenuePerOpexDollar: number;
  /** Promedios mensuales basados en los meses activos */
  activeMonthsCount: number;
  avgMonthlyRevenue: number;
  avgMonthlyCogs: number;
  avgMonthlyOpex: number;
  avgMonthlyTaxFinance: number;
  avgMonthlyNetProfit: number;
  /** Punto de Equilibrio mensual en ventas ($) */
  monthlyBreakEven: number;
  /** Margen de seguridad (%) sobre el punto de equilibrio */
  safetyMarginPct: number;
  /** Efectivo actual estimado = Efectivo inicial + Flujo neto acumulado */
  currentCash: number;
  /** Meses de caja disponible (Runway) */
  runwayMonths: number;
  /** Razones de balance */
  currentAssets: number;
  totalAssets: number;
  totalLiabilities: number;
  currentRatio: number;
  quickRatio: number;
  debtRatioPct: number;
  roaPct: number;
  roePct: number;
  /** Series históricas y desgloses */
  monthlySeries: MonthlySummary[];
  expenseByCategory: CategoryBreakdown[];
  incomeByCategory: CategoryBreakdown[];
}

/** Semáforo semántico de salud financiera (siempre acompañado de etiqueta de texto) */
export type HealthStatus = 'optimal' | 'warning' | 'critical';

/** Razón financiera individual lista para mostrar en tablas y reportes */
export interface FinancialRatioItem {
  id: string;
  name: string;
  group: 'Rentabilidad' | 'Eficiencia' | 'Liquidez' | 'Solvencia';
  value: number;
  formattedValue: string;
  formula: string;
  benchmark: string;
  status: HealthStatus;
  statusLabel: string;
  explanation: string;
}

/** Parámetros interactivos del Simulador de Escenarios */
export interface ScenarioParams {
  /** Cambio porcentual en precio promedio (-30% a +50%) */
  priceChangePct: number;
  /** Cambio porcentual en volumen de unidades/servicios vendidos (-40% a +100%) */
  volumeChangePct: number;
  /** Variación porcentual del costo unitario de ventas (-30% a +30%) */
  cogsChangePct: number;
  /** Variación porcentual en gastos operativos fijos (-40% a +60%) */
  opexChangePct: number;
  /** Tasa efectiva estimada de impuestos sobre utilidad operativa positiva (0% a 40%) */
  taxRatePct: number;
  /** Crecimiento mensual compuesto de ingresos durante el horizonte (-5% a +20%) */
  monthlyGrowthPct: number;
  /** Meses a proyectar (3, 6, 12 o 24) */
  horizonMonths: number;
}

/** Punto individual en la proyección temporal del simulador */
export interface ScenarioProjectionPoint {
  month: number;
  label: string;
  baselineRevenue: number;
  simulatedRevenue: number;
  baselineNetProfit: number;
  simulatedNetProfit: number;
  baselineCumulativeCash: number;
  simulatedCumulativeCash: number;
}

/** Resultado consolidado de la simulación de escenario */
export interface ScenarioResult {
  monthlyRevenue: number;
  monthlyCogs: number;
  monthlyOpex: number;
  monthlyTax: number;
  monthlyGrossProfit: number;
  monthlyNetProfit: number;
  grossMarginPct: number;
  netMarginPct: number;
  operatingEfficiencyPct: number;
  monthlyBreakEven: number;
  endingCash: number;
  baselineEndingCash: number;
  cashDelta: number;
  projection: ScenarioProjectionPoint[];
}

/** Diagnóstico personalizado generado a partir de los datos reales del usuario */
export interface DynamicInsight {
  id: string;
  title: string;
  status: HealthStatus;
  statusLabel: string;
  metricContext: string;
  diagnosis: string;
  actionStep: string;
  estimatedImpact: string;
}

/** Hack financiero curado para la biblioteca de estrategias */
export interface FinancialHack {
  id: string;
  title: string;
  category:
    | 'Precios y Margen'
    | 'Flujo de Caja'
    | 'Reducción de Costos'
    | 'Impuestos y Estructura'
    | 'Crecimiento';
  impactLevel: 'Alto impacto' | 'Impacto medio';
  effort: 'Implementación rápida' | 'Mediano plazo';
  summary: string;
  steps: string[];
  ruleOfThumb: string;
}

/** Periodicidades soportadas para los cortes financieros */
export type CutoffPeriodType =
  | 'monthly'
  | 'bimonthly'
  | 'quarterly'
  | 'semiannual'
  | 'annual'
  | 'auto_reset';

/**
 * Corte financiero congelado y almacenado en la base de datos local IndexedDB.
 * Conserva una fotografía inmutable del periodo (o del cierre automático al
 * poner todo en ceros): estado de resultados, razones, balance y movimientos.
 */
export interface FinancialCutoff {
  id: string;
  /** Folio consecutivo legible (ej. CRT-2026-001) */
  folio: string;
  /** Título descriptivo del corte (ej. "Corte Trimestral Q3 2026") */
  title: string;
  periodType: CutoffPeriodType;
  /** Rango cubierto en formato ISO YYYY-MM-DD */
  startDate: string;
  endDate: string;
  /** Fecha y hora ISO en que se generó y guardó el corte */
  createdAt: string;
  /** Indica si fue un corte manual por periodo o automático al reiniciar a ceros */
  trigger: 'manual' | 'auto_reset';
  notes?: string;
  currency: CurrencyCode;
  businessName: string;
  transactionCount: number;
  summary: FinancialSummary;
  ratios: FinancialRatioItem[];
  balanceSnapshot: BalanceSheet;
  transactionsSnapshot: Transaction[];
}

