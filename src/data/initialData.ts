/**
 * ============================================================================
 * DATOS INICIALES, CATÁLOGOS Y BIBLIOTECA DE HACKS FINANCIEROS
 * ============================================================================
 * Incluye un conjunto realista de 6 meses de operaciones para que el usuario
 * pueda explorar gráficas, márgenes y simulaciones de inmediato, y luego
 * editar, importar su Excel o reiniciar a cero en un solo clic.
 */

import {
  BalanceSheet,
  BusinessProfile,
  CurrencyCode,
  FinancialHack,
  KPIConfig,
  ScenarioParams,
  Transaction,
  TransactionType,
} from '../types/finance';

/** Etiquetas legibles y descripciones contables por tipo de movimiento */
export const TRANSACTION_TYPE_META: Record<
  TransactionType,
  {
    label: string;
    shortLabel: string;
    helper: string;
    sign: '+' | '-';
  }
> = {
  income: {
    label: 'Entrada (Ingresos)',
    shortLabel: 'Ingreso',
    helper: 'Ventas de productos, servicios, suscripciones o cobros a clientes.',
    sign: '+',
  },
  cogs: {
    label: 'Salida — Costo de Ventas (COGS)',
    shortLabel: 'Costo de Ventas',
    helper: 'Costos directos necesarios para entregar tu producto o servicio (insumos, mercancía, envíos). Determina el Margen Bruto.',
    sign: '-',
  },
  opex: {
    label: 'Salida — Gasto Operativo (OpEx)',
    shortLabel: 'Gasto Operativo',
    helper: 'Gastos fijos y de estructura para operar el negocio (nómina, renta, marketing, software, servicios). Determina la Eficiencia Operativa.',
    sign: '-',
  },
  tax_finance: {
    label: 'Salida — Impuestos y Financieros',
    shortLabel: 'Impuestos / Fin.',
    helper: 'Impuestos pagados, intereses bancarios, comisiones de pasarela o deuda. Determina el Margen Neto.',
    sign: '-',
  },
};

/** Categorías sugeridas según el tipo contable */
export const CATEGORIES_BY_TYPE: Record<TransactionType, string[]> = {
  income: [
    'Ventas Directas',
    'Ventas Online / E-commerce',
    'Servicios y Consultoría',
    'Suscripciones / Recurrencia',
    'Otros Ingresos',
  ],
  cogs: [
    'Materia Prima e Insumos',
    'Mercancía para Reventa',
    'Producción y Empaque',
    'Logística y Envíos Directos',
    'Comisiones Directas de Venta',
  ],
  opex: [
    'Nómina y Honorarios',
    'Renta y Espacio Físico',
    'Marketing y Publicidad',
    'Software y Suscripciones',
    'Servicios Básicos e Internet',
    'Mantenimiento y Administración',
  ],
  tax_finance: [
    'Impuestos (IVA / ISR)',
    'Comisiones Bancarias y Pasarelas',
    'Intereses de Crédito',
    'Contabilidad y Trámites Fiscales',
  ],
};

export const PAYMENT_METHODS = [
  'Transferencia bancaria',
  'Tarjeta de crédito / débito',
  'Pasarela digital (Stripe / MercadoPago)',
  'Efectivo',
  'Domiciliación',
];

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; symbol: string; locale: string }[] = [
  { code: 'MXN', label: 'Peso Mexicano (MXN)', symbol: '$', locale: 'es-MX' },
  { code: 'USD', label: 'Dólar Estadounidense (USD)', symbol: 'US$', locale: 'en-US' },
  { code: 'EUR', label: 'Euro (EUR)', symbol: '€', locale: 'es-ES' },
  { code: 'COP', label: 'Peso Colombiano (COP)', symbol: 'COP$', locale: 'es-CO' },
  { code: 'ARS', label: 'Peso Argentino (ARS)', symbol: 'ARS$', locale: 'es-AR' },
  { code: 'CLP', label: 'Peso Chileno (CLP)', symbol: 'CLP$', locale: 'es-CL' },
  { code: 'PEN', label: 'Sol Peruano (PEN)', symbol: 'S/', locale: 'es-PE' },
];

/** Perfil inicial limpio para que el emprendedor dé de alta su propia empresa */
export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  name: '',
  legalName: '',
  taxId: '',
  industry: '',
  currency: 'MXN',
  ownerName: '',
  email: '',
  phone: '',
  city: '',
  isConfigured: false,
};

/** Perfil genérico usado únicamente si el usuario elige cargar datos de demostración */
export const DEMO_BUSINESS_PROFILE: BusinessProfile = {
  name: 'Mi Negocio (Ejemplo)',
  legalName: '',
  taxId: '',
  industry: 'Comercio y Servicios',
  currency: 'MXN',
  ownerName: 'Propietario',
  email: '',
  phone: '',
  city: '',
  isConfigured: true,
};

/** Balance inicial limpio en ceros para nuevos emprendimientos */
export const EMPTY_BALANCE_SHEET: BalanceSheet = {
  initialCash: 0,
  accountsReceivable: 0,
  inventory: 0,
  fixedAssets: 0,
  shortTermDebt: 0,
  longTermDebt: 0,
  ownerEquity: 0,
};

export const DEFAULT_BALANCE_SHEET: BalanceSheet = {
  initialCash: 65000,
  accountsReceivable: 18500,
  inventory: 24000,
  fixedAssets: 92000,
  shortTermDebt: 32000,
  longTermDebt: 45000,
  ownerEquity: 122500,
};

/**
 * Configuración predeterminada de los 10 KPIs del Dashboard.
 * El usuario puede mostrar/ocultar, reordenar y ajustar la meta de cada uno.
 */
export const DEFAULT_KPI_CONFIGS: KPIConfig[] = [
  {
    id: 'total_revenue',
    label: 'Ingresos Totales',
    shortDescription: 'Suma de todas las entradas registradas en el periodo',
    visible: true,
    target: 500000,
    unit: 'currency',
  },
  {
    id: 'net_profit',
    label: 'Utilidad Neta',
    shortDescription: 'Ganancia libre después de costos, gastos e impuestos',
    visible: true,
    target: 100000,
    unit: 'currency',
  },
  {
    id: 'gross_margin',
    label: 'Margen Bruto',
    shortDescription: 'Rentabilidad directa tras descontar el costo de ventas',
    visible: true,
    target: 60,
    unit: 'percent',
  },
  {
    id: 'net_margin',
    label: 'Margen Neto',
    shortDescription: 'Porcentaje real de cada venta que se convierte en utilidad',
    visible: true,
    target: 20,
    unit: 'percent',
  },
  {
    id: 'operating_efficiency',
    label: 'Eficiencia Operativa',
    shortDescription: 'Gastos operativos como % de los ingresos (menor es mejor)',
    visible: true,
    target: 35,
    unit: 'percent',
    lowerIsBetter: true,
  },
  {
    id: 'break_even',
    label: 'Punto de Equilibrio',
    shortDescription: 'Venta mensual mínima necesaria para cubrir estructura fija',
    visible: true,
    unit: 'currency',
  },
  {
    id: 'runway_months',
    label: 'Runway de Caja',
    shortDescription: 'Meses de operación cubiertos con el efectivo disponible',
    visible: false,
    target: 6,
    unit: 'months',
  },
  {
    id: 'total_expenses',
    label: 'Egresos Totales',
    shortDescription: 'Total combinado de COGS, gastos operativos e impuestos',
    visible: false,
    unit: 'currency',
    lowerIsBetter: true,
  },
  {
    id: 'current_ratio',
    label: 'Razón Corriente',
    shortDescription: 'Capacidad de pago a corto plazo (Activo / Pasivo circulante)',
    visible: false,
    target: 1.5,
    unit: 'ratio',
  },
  {
    id: 'roe',
    label: 'Retorno sobre Capital (ROE)',
    shortDescription: 'Rentabilidad generada sobre el capital invertido',
    visible: false,
    target: 25,
    unit: 'percent',
  },
];

export const DEFAULT_SCENARIO_PARAMS: ScenarioParams = {
  priceChangePct: 0,
  volumeChangePct: 0,
  cogsChangePct: 0,
  opexChangePct: 0,
  taxRatePct: 22,
  monthlyGrowthPct: 3,
  horizonMonths: 12,
};

/**
 * Datos de ejemplo realistas de 6 meses (Junio a Noviembre 2026)
 * Permiten demostrar crecimiento progresivo, estacionalidad moderada y
 * una estructura contable saludable para explorar todas las herramientas.
 */
export const INITIAL_TRANSACTIONS: Transaction[] = [
  // --- JUNIO 2026 ---
  {
    id: 'tx-01',
    date: '2026-06-04',
    description: 'Ventas tienda online — lote quincena 1',
    type: 'income',
    category: 'Ventas Online / E-commerce',
    amount: 46000,
    paymentMethod: 'Pasarela digital (Stripe / MercadoPago)',
  },
  {
    id: 'tx-02',
    date: '2026-06-18',
    description: 'Contratos de servicio y diseño personalizado',
    type: 'income',
    category: 'Servicios y Consultoría',
    amount: 28000,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-03',
    date: '2026-06-06',
    description: 'Compra de materia prima y empaques',
    type: 'cogs',
    category: 'Materia Prima e Insumos',
    amount: 24500,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-04',
    date: '2026-06-21',
    description: 'Paquetería y envíos nacionales',
    type: 'cogs',
    category: 'Logística y Envíos Directos',
    amount: 4800,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-05',
    date: '2026-06-15',
    description: 'Nómina equipo operativo y freelance',
    type: 'opex',
    category: 'Nómina y Honorarios',
    amount: 16500,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-06',
    date: '2026-06-10',
    description: 'Renta de taller y servicios básicos',
    type: 'opex',
    category: 'Renta y Espacio Físico',
    amount: 7200,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-07',
    date: '2026-06-24',
    description: 'Campañas digitales Meta y Google Ads',
    type: 'opex',
    category: 'Marketing y Publicidad',
    amount: 6400,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-08',
    date: '2026-06-28',
    description: 'Impuestos mensuales y comisiones pasarela',
    type: 'tax_finance',
    category: 'Impuestos (IVA / ISR)',
    amount: 4200,
    paymentMethod: 'Domiciliación',
  },

  // --- JULIO 2026 ---
  {
    id: 'tx-09',
    date: '2026-07-05',
    description: 'Ventas tienda online — campaña verano',
    type: 'income',
    category: 'Ventas Online / E-commerce',
    amount: 51500,
    paymentMethod: 'Pasarela digital (Stripe / MercadoPago)',
  },
  {
    id: 'tx-10',
    date: '2026-07-19',
    description: 'Renovación de clientes recurrentes',
    type: 'income',
    category: 'Suscripciones / Recurrencia',
    amount: 29500,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-11',
    date: '2026-07-08',
    description: 'Insumos de producción y proveedor principal',
    type: 'cogs',
    category: 'Materia Prima e Insumos',
    amount: 25800,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-12',
    date: '2026-07-22',
    description: 'Envíos y guías de logística',
    type: 'cogs',
    category: 'Logística y Envíos Directos',
    amount: 5100,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-13',
    date: '2026-07-15',
    description: 'Nómina mensual y diseño',
    type: 'opex',
    category: 'Nómina y Honorarios',
    amount: 16500,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-14',
    date: '2026-07-10',
    description: 'Renta espacio de trabajo y software cloud',
    type: 'opex',
    category: 'Renta y Espacio Físico',
    amount: 8400,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-15',
    date: '2026-07-25',
    description: 'Pauta publicitaria de adquisición',
    type: 'opex',
    category: 'Marketing y Publicidad',
    amount: 6900,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-16',
    date: '2026-07-29',
    description: 'Pago provisional de impuestos',
    type: 'tax_finance',
    category: 'Impuestos (IVA / ISR)',
    amount: 4900,
    paymentMethod: 'Transferencia bancaria',
  },

  // --- AGOSTO 2026 ---
  {
    id: 'tx-17',
    date: '2026-08-07',
    description: 'Ventas e-commerce y pedidos mayoristas',
    type: 'income',
    category: 'Ventas Online / E-commerce',
    amount: 56000,
    paymentMethod: 'Pasarela digital (Stripe / MercadoPago)',
  },
  {
    id: 'tx-18',
    date: '2026-08-20',
    description: 'Consultoría y proyectos a medida',
    type: 'income',
    category: 'Servicios y Consultoría',
    amount: 31000,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-19',
    date: '2026-08-09',
    description: 'Reabastecimiento de insumos y empaque',
    type: 'cogs',
    category: 'Materia Prima e Insumos',
    amount: 26900,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-20',
    date: '2026-08-23',
    description: 'Logística de entregas a domicilio',
    type: 'cogs',
    category: 'Logística y Envíos Directos',
    amount: 5200,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-21',
    date: '2026-08-15',
    description: 'Nómina y soporte operativo',
    type: 'opex',
    category: 'Nómina y Honorarios',
    amount: 17000,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-22',
    date: '2026-08-11',
    description: 'Renta, luz, internet y herramientas SaaS',
    type: 'opex',
    category: 'Software y Suscripciones',
    amount: 8600,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-23',
    date: '2026-08-24',
    description: 'Anuncios digitales y creadores de contenido',
    type: 'opex',
    category: 'Marketing y Publicidad',
    amount: 7200,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-24',
    date: '2026-08-30',
    description: 'Impuestos y comisiones de cobro',
    type: 'tax_finance',
    category: 'Impuestos (IVA / ISR)',
    amount: 5400,
    paymentMethod: 'Transferencia bancaria',
  },

  // --- SEPTIEMBRE 2026 ---
  {
    id: 'tx-25',
    date: '2026-09-06',
    description: 'Ventas directas y catálogo online',
    type: 'income',
    category: 'Ventas Directas',
    amount: 59000,
    paymentMethod: 'Pasarela digital (Stripe / MercadoPago)',
  },
  {
    id: 'tx-26',
    date: '2026-09-18',
    description: 'Suscripciones activas de mantenimiento',
    type: 'income',
    category: 'Suscripciones / Recurrencia',
    amount: 33500,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-27',
    date: '2026-09-09',
    description: 'Compra de mercancía con descuento por volumen',
    type: 'cogs',
    category: 'Mercancía para Reventa',
    amount: 27400,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-28',
    date: '2026-09-22',
    description: 'Envíos asegurados y embalaje',
    type: 'cogs',
    category: 'Logística y Envíos Directos',
    amount: 5400,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-29',
    date: '2026-09-15',
    description: 'Nómina equipo principal',
    type: 'opex',
    category: 'Nómina y Honorarios',
    amount: 17500,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-30',
    date: '2026-09-10',
    description: 'Renta local y mantenimiento',
    type: 'opex',
    category: 'Renta y Espacio Físico',
    amount: 7500,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-31',
    date: '2026-09-25',
    description: 'Marketing de retención y email automation',
    type: 'opex',
    category: 'Marketing y Publicidad',
    amount: 6800,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-32',
    date: '2026-09-29',
    description: 'Impuestos y comisiones financieras',
    type: 'tax_finance',
    category: 'Comisiones Bancarias y Pasarelas',
    amount: 6100,
    paymentMethod: 'Domiciliación',
  },

  // --- OCTUBRE 2026 ---
  {
    id: 'tx-33',
    date: '2026-10-05',
    description: 'Ventas online — lanzamiento nueva línea',
    type: 'income',
    category: 'Ventas Online / E-commerce',
    amount: 64500,
    paymentMethod: 'Pasarela digital (Stripe / MercadoPago)',
  },
  {
    id: 'tx-34',
    date: '2026-10-19',
    description: 'Paquetes corporativos y recurrencia',
    type: 'income',
    category: 'Suscripciones / Recurrencia',
    amount: 35000,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-35',
    date: '2026-10-08',
    description: 'Materia prima e insumos nueva colección',
    type: 'cogs',
    category: 'Materia Prima e Insumos',
    amount: 29500,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-36',
    date: '2026-10-21',
    description: 'Paquetería y fulfillment',
    type: 'cogs',
    category: 'Logística y Envíos Directos',
    amount: 5900,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-37',
    date: '2026-10-15',
    description: 'Nómina y bonos de desempeño',
    type: 'opex',
    category: 'Nómina y Honorarios',
    amount: 18500,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-38',
    date: '2026-10-11',
    description: 'Renta, licencias CRM y servicios',
    type: 'opex',
    category: 'Software y Suscripciones',
    amount: 8800,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-39',
    date: '2026-10-24',
    description: 'Campaña de lanzamiento en redes',
    type: 'opex',
    category: 'Marketing y Publicidad',
    amount: 7600,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-40',
    date: '2026-10-30',
    description: 'Impuestos mensuales y honorarios contador',
    type: 'tax_finance',
    category: 'Impuestos (IVA / ISR)',
    amount: 6800,
    paymentMethod: 'Transferencia bancaria',
  },

  // --- NOVIEMBRE 2026 ---
  {
    id: 'tx-41',
    date: '2026-11-06',
    description: 'Ventas campaña Buen Fin / Black Friday',
    type: 'income',
    category: 'Ventas Online / E-commerce',
    amount: 74000,
    paymentMethod: 'Pasarela digital (Stripe / MercadoPago)',
  },
  {
    id: 'tx-42',
    date: '2026-11-20',
    description: 'Renovaciones anuales y servicios B2B',
    type: 'income',
    category: 'Servicios y Consultoría',
    amount: 38000,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-43',
    date: '2026-11-08',
    description: 'Insumos y stock de temporada alta',
    type: 'cogs',
    category: 'Materia Prima e Insumos',
    amount: 33200,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-44',
    date: '2026-11-22',
    description: 'Envíos express temporada alta',
    type: 'cogs',
    category: 'Logística y Envíos Directos',
    amount: 6400,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-45',
    date: '2026-11-15',
    description: 'Nómina mensual equipo operativo',
    type: 'opex',
    category: 'Nómina y Honorarios',
    amount: 19000,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-46',
    date: '2026-11-10',
    description: 'Renta taller y servicios generales',
    type: 'opex',
    category: 'Renta y Espacio Físico',
    amount: 7800,
    paymentMethod: 'Transferencia bancaria',
  },
  {
    id: 'tx-47',
    date: '2026-11-24',
    description: 'Publicidad de conversión temporada',
    type: 'opex',
    category: 'Marketing y Publicidad',
    amount: 8900,
    paymentMethod: 'Tarjeta de crédito / débito',
  },
  {
    id: 'tx-48',
    date: '2026-11-27',
    description: 'Impuestos estimados y comisiones bancarias',
    type: 'tax_finance',
    category: 'Impuestos (IVA / ISR)',
    amount: 7900,
    paymentMethod: 'Transferencia bancaria',
  },
];

/**
 * Biblioteca curada de Consejos y Hacks Financieros prácticos para emprendedores.
 * Diseñada para pasar de la teoría a la acción inmediata sobre caja y márgenes.
 */
export const FINANCIAL_HACKS_LIBRARY: FinancialHack[] = [
  {
    id: 'hack-01',
    title: 'Regla del +5% en precio antes que -10% en descuento',
    category: 'Precios y Margen',
    impactLevel: 'Alto impacto',
    effort: 'Implementación rápida',
    summary:
      'Cada peso adicional en precio fluye casi 100% directo a la utilidad neta, mientras que dar un 10% de descuento puede exigir vender hasta un 25% más de volumen solo para ganar lo mismo.',
    steps: [
      'Identifica el 20% de tus productos o servicios más demandados (regla de Pareto).',
      'Aumenta su precio entre 5% y 8% acompañándolo de un pequeño diferenciador de bajo costo (garantía extendida, empaque premium o entrega prioritaria).',
      'Usa el Simulador de Escenarios para comprobar el efecto inmediato en tu Margen Neto.',
    ],
    ruleOfThumb: 'Con 60% de margen bruto, un aumento de 5% en precio eleva tu utilidad operativa ~15–25%.',
  },
  {
    id: 'hack-02',
    title: 'Ciclo de Conversión de Caja Negativo (Cobra antes, paga después)',
    category: 'Flujo de Caja',
    impactLevel: 'Alto impacto',
    effort: 'Implementación rápida',
    summary:
      'Muchos negocios rentables quiebran por falta de liquidez. El truco está en reducir los días que tardas en cobrar y extender responsablemente los días que tardas en pagar a proveedores.',
    steps: [
      'Solicita 50% de anticipo en servicios o proyectos antes de iniciar.',
      'Ofrece un 3% de incentivo por pronto pago o suscripción anual prepagada.',
      'Negocia con tus 3 proveedores principales crédito a 30 días o fechas de corte posteriores a tus días pico de cobranza.',
    ],
    ruleOfThumb: 'Mantén siempre tu Razón Corriente por encima de 1.5x y un mínimo de 4 a 6 meses de Runway.',
  },
  {
    id: 'hack-03',
    title: 'Auditoría trimestral de "Gastos Vampiro" en OpEx',
    category: 'Reducción de Costos',
    impactLevel: 'Impacto medio',
    effort: 'Implementación rápida',
    summary:
      'Las suscripciones SaaS, herramientas duplicadas y pequeños cargos domiciliados erosionan silenciosamente entre 3% y 7% de la eficiencia operativa cada año.',
    steps: [
      'Exporta tus movimientos del último trimestre y filtra únicamente la categoría Gasto Operativo (OpEx).',
      'Clasifica cada gasto en: Indispensable para vender, Optimizable o Cancelable.',
      'Cambia las herramientas esenciales a plan anual (ahorro habitual de 15–20%) y cancela las que nadie usó en 30 días.',
    ],
    ruleOfThumb: 'Cada $1 ahorrado en gasto fijo reduce tu Punto de Equilibrio en $1 / (Margen Bruto).',
  },
  {
    id: 'hack-04',
    title: 'Sistema de Cuentas Separadas (Método Profit First simplificado)',
    category: 'Impuestos y Estructura',
    impactLevel: 'Alto impacto',
    effort: 'Implementación rápida',
    summary:
      'Nunca mezcles el dinero de impuestos ni tu utilidad con la cuenta operativa diaria. Si todo está en una sola cuenta bancaria, tu cerebro creerá que tienes más dinero disponible del real.',
    steps: [
      'El día 1 y 15 de cada mes, transfiere automáticamente el porcentaje de IVA/ISR estimado a una subcuenta exclusiva de impuestos.',
      'Aparta entre 5% y 15% de cada ingreso a una cuenta de Reserva y Utilidad antes de autorizar nuevos gastos.',
      'Asigna un sueldo fijo razonable para ti como emprendedor dentro de la nómina operativa.',
    ],
    ruleOfThumb: 'La caja operativa debe reflejar solo el dinero que realmente se puede gastar en operar.',
  },
  {
    id: 'hack-05',
    title: 'Paquetización (Bundling) para subir el Ticket Promedio sin elevar CAC',
    category: 'Crecimiento',
    impactLevel: 'Alto impacto',
    effort: 'Mediano plazo',
    summary:
      'Adquirir un cliente nuevo suele ser el gasto más caro en marketing. Vender un paquete complementario al cliente que ya está comprando dispara tu margen neto sin costo adicional de adquisición.',
    steps: [
      'Combina tu producto estrella con un complemento de margen alto (>75%) como asesoría rápida, mantenimiento o accesorio.',
      'Presenta 3 opciones (Básico, Recomendado, Pro) para anclar el valor en el plan intermedio.',
      'Mide el impacto en tu relación Ingresos / Gasto Operativo cada mes.',
    ],
    ruleOfThumb: 'Subir 15% el ticket promedio suele ser 3 veces más rentable que buscar 15% más de clientes nuevos.',
  },
  {
    id: 'hack-06',
    title: 'Negociación escalonada de Costo de Ventas (COGS)',
    category: 'Reducción de Costos',
    impactLevel: 'Alto impacto',
    effort: 'Mediano plazo',
    summary:
      'Incluso una reducción de 4% en tus insumos o logística se acumula mes tras mes y mejora directamente tu Margen Bruto y tu capacidad de resistir temporadas bajas.',
    steps: [
      'Solicita cotización a 2 proveedores alternativos para tus 5 insumos de mayor gasto anual.',
      'Propón compromisos de compra trimestral a cambio de congelar precios o bajar 5% el costo unitario.',
      'Revisa tarifas de paquetería por volumen y optimiza el peso volumétrico de tus empaques.',
    ],
    ruleOfThumb: 'Si tu COGS supera el 50% de tus ingresos en un negocio de servicios o marca propia, revisa precios y proveedores con prioridad.',
  },
];
