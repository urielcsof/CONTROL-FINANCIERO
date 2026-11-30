/**
 * ============================================================================
 * EXPORTACIÓN DE REPORTES EN PDF, EXCEL (XLSX) Y RESPALDO LOCAL JSON
 * ============================================================================
 * - PDF: Utiliza jsPDF + jspdf-autotable para generar un reporte ejecutivo
 *   listo para imprimir o compartir con socios, bancos o contadores.
 * - XLSX: Utiliza SheetJS (xlsx) para exportar un libro multi-hoja completo
 *   (Resumen Ejecutivo, Movimientos, Serie Mensual y Proyección de Escenario)
 *   así como descargar plantilla e importar movimientos masivamente.
 * - JSON: Permite respaldar y restaurar toda la base de datos local en la PC.
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { TRANSACTION_TYPE_META } from '../data/initialData';
import {
  BalanceSheet,
  BusinessProfile,
  DynamicInsight,
  FinancialCutoff,
  FinancialRatioItem,
  FinancialSummary,
  KPIConfig,
  ScenarioParams,
  ScenarioResult,
  Transaction,
  TransactionType,
} from '../types/finance';
import {
  CUTOFF_PERIOD_LABELS,
  formatCurrency,
  formatPercent,
} from './financeCalculations';

/** Genera un nombre de archivo seguro con fecha actual */
function buildFilename(prefix: string, businessName: string, ext: string): string {
  const safeName = businessName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  const dateStr = new Date().toISOString().slice(0, 10);
  return `${prefix}_${safeName || 'negocio'}_${dateStr}.${ext}`;
}

/**
 * EXPORTACIÓN A EXCEL (.xlsx) MULTI-HOJA
 */
export function exportToExcel(params: {
  profile: BusinessProfile;
  transactions: Transaction[];
  balance: BalanceSheet;
  summary: FinancialSummary;
  ratios: FinancialRatioItem[];
  scenarioParams: ScenarioParams;
  scenarioResult: ScenarioResult;
}): void {
  const { profile, transactions, balance, summary, ratios, scenarioParams, scenarioResult } = params;
  const workbook = XLSX.utils.book_new();

  // --- Hoja 1: Resumen Ejecutivo y Razones Financieras ---
  const executiveRows = [
    ['CAUDAL — REPORTE FINANCIERO EJECUTIVO'],
    ['Negocio', profile.name],
    ['Industria', profile.industry],
    ['Responsable', profile.ownerName],
    ['Moneda', profile.currency],
    ['Fecha de generación', new Date().toLocaleDateString('es-MX')],
    [],
    ['ESTADO DE RESULTADOS CONSOLIDADO', 'Monto', 'Porcentaje'],
    ['Ingresos Totales', Math.round(summary.totalRevenue), '100.0%'],
    ['Costo de Ventas (COGS)', Math.round(summary.totalCogs), formatPercent(summary.totalRevenue > 0 ? (summary.totalCogs / summary.totalRevenue) * 100 : 0)],
    ['Utilidad Bruta', Math.round(summary.grossProfit), formatPercent(summary.grossMarginPct)],
    ['Gastos Operativos (OpEx)', Math.round(summary.totalOpex), formatPercent(summary.operatingEfficiencyPct)],
    ['Utilidad Operativa (EBIT)', Math.round(summary.operatingProfit), formatPercent(summary.operatingMarginPct)],
    ['Impuestos y Financieros', Math.round(summary.totalTaxFinance), formatPercent(summary.totalRevenue > 0 ? (summary.totalTaxFinance / summary.totalRevenue) * 100 : 0)],
    ['Utilidad Neta', Math.round(summary.netProfit), formatPercent(summary.netMarginPct)],
    [],
    ['BALANCE GENERAL BASE', 'Monto'],
    ['Efectivo Inicial', balance.initialCash],
    ['Efectivo Actual Estimado', Math.round(summary.currentCash)],
    ['Cuentas por Cobrar', balance.accountsReceivable],
    ['Inventario', balance.inventory],
    ['Activos Fijos', balance.fixedAssets],
    ['Deudas Corto Plazo', balance.shortTermDebt],
    ['Deudas Largo Plazo', balance.longTermDebt],
    ['Capital Aportado', balance.ownerEquity],
    [],
    ['RAZONES FINANCIERAS', 'Grupo', 'Valor', 'Estado', 'Fórmula', 'Referencia'],
    ...ratios.map((r) => [r.name, r.group, r.formattedValue, r.statusLabel, r.formula, r.benchmark]),
  ];

  const wsExecutive = XLSX.utils.aoa_to_sheet(executiveRows);
  wsExecutive['!cols'] = [
    { wch: 36 },
    { wch: 18 },
    { wch: 22 },
    { wch: 14 },
    { wch: 42 },
    { wch: 36 },
  ];
  XLSX.utils.book_append_sheet(workbook, wsExecutive, 'Resumen Ejecutivo');

  // --- Hoja 2: Libro de Movimientos ---
  const txRows = transactions
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => ({
      Fecha: tx.date,
      Tipo: TRANSACTION_TYPE_META[tx.type].shortLabel,
      CodigoTipo: tx.type,
      Descripcion: tx.description,
      Categoria: tx.category,
      Monto: tx.type === 'income' ? tx.amount : -tx.amount,
      MontoAbsoluto: tx.amount,
      MetodoPago: tx.paymentMethod,
      Notas: tx.notes ?? '',
    }));

  const wsTx = XLSX.utils.json_to_sheet(txRows);
  wsTx['!cols'] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 14 },
    { wch: 36 },
    { wch: 26 },
    { wch: 14 },
    { wch: 14 },
    { wch: 28 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(workbook, wsTx, 'Movimientos');

  // --- Hoja 3: Evolución Mensual ---
  const monthlyRows = summary.monthlySeries.map((m) => ({
    Mes: m.label,
    Ingresos: Math.round(m.revenue),
    CostoVentas_COGS: Math.round(m.cogs),
    UtilidadBruta: Math.round(m.grossProfit),
    GastosOperativos_OpEx: Math.round(m.opex),
    ImpuestosYFinancieros: Math.round(m.taxFinance),
    UtilidadNeta: Math.round(m.netProfit),
    MargenBruto_Pct: Number(m.grossMarginPct.toFixed(1)),
    MargenNeto_Pct: Number(m.netMarginPct.toFixed(1)),
    EficienciaOperativa_Pct: Number(m.operatingEfficiencyPct.toFixed(1)),
  }));
  const wsMonthly = XLSX.utils.json_to_sheet(monthlyRows);
  wsMonthly['!cols'] = [
    { wch: 12 },
    { wch: 14 },
    { wch: 18 },
    { wch: 15 },
    { wch: 20 },
    { wch: 20 },
    { wch: 15 },
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(workbook, wsMonthly, 'Resumen Mensual');

  // --- Hoja 4: Proyección de Escenario ---
  const scenarioHeader = [
    ['SIMULACIÓN DE ESCENARIO ACTIVO'],
    ['Cambio en Precio (%)', `${scenarioParams.priceChangePct}%`],
    ['Cambio en Volumen (%)', `${scenarioParams.volumeChangePct}%`],
    ['Cambio en Costo Unitario COGS (%)', `${scenarioParams.cogsChangePct}%`],
    ['Cambio en Gastos Operativos (%)', `${scenarioParams.opexChangePct}%`],
    ['Tasa Efectiva Impuestos (%)', `${scenarioParams.taxRatePct}%`],
    ['Crecimiento Mensual Compuesto (%)', `${scenarioParams.monthlyGrowthPct}%`],
    ['Horizonte (Meses)', scenarioParams.horizonMonths],
    [],
    [
      'Mes',
      'Ingresos Base',
      'Ingresos Simulados',
      'Utilidad Neta Base',
      'Utilidad Neta Simulada',
      'Caja Acumulada Base',
      'Caja Acumulada Simulada',
    ],
    ...scenarioResult.projection.map((p) => [
      p.label,
      p.baselineRevenue,
      p.simulatedRevenue,
      p.baselineNetProfit,
      p.simulatedNetProfit,
      p.baselineCumulativeCash,
      p.simulatedCumulativeCash,
    ]),
  ];
  const wsScenario = XLSX.utils.aoa_to_sheet(scenarioHeader);
  wsScenario['!cols'] = [
    { wch: 30 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
    { wch: 20 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(workbook, wsScenario, 'Proyeccion Escenario');

  XLSX.writeFile(workbook, buildFilename('caudal_reporte', profile.name, 'xlsx'));
}

/**
 * Descarga una plantilla Excel limpia para que el emprendedor pueda cargar
 * sus propios movimientos masivamente e importarlos al programa.
 */
export function downloadExcelTemplate(): void {
  const sampleRows = [
    {
      Fecha: '2026-11-01',
      Tipo: 'income',
      Descripcion: 'Venta de ejemplo producto A',
      Categoria: 'Ventas Directas',
      Monto: 15000,
      MetodoPago: 'Transferencia bancaria',
      Notas: 'Usa income, cogs, opex o tax_finance en la columna Tipo',
    },
    {
      Fecha: '2026-11-03',
      Tipo: 'cogs',
      Descripcion: 'Compra de insumos directos',
      Categoria: 'Materia Prima e Insumos',
      Monto: 5200,
      MetodoPago: 'Transferencia bancaria',
      Notas: 'Costo directo de ventas',
    },
    {
      Fecha: '2026-11-05',
      Tipo: 'opex',
      Descripcion: 'Renta mensual y software',
      Categoria: 'Renta y Espacio Físico',
      Monto: 4500,
      MetodoPago: 'Tarjeta de crédito / débito',
      Notas: 'Gasto operativo fijo',
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws['!cols'] = [
    { wch: 12 },
    { wch: 14 },
    { wch: 32 },
    { wch: 24 },
    { wch: 12 },
    { wch: 26 },
    { wch: 46 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'Plantilla Movimientos');
  XLSX.writeFile(wb, 'caudal_plantilla_movimientos.xlsx');
}

/**
 * Importa movimientos desde un archivo .xlsx subido por el usuario.
 * Reconoce tanto códigos ('income', 'cogs', 'opex', 'tax_finance') como
 * etiquetas en español ('Ingreso', 'Costo de Ventas', 'Gasto Operativo', etc.).
 */
export async function parseExcelTransactions(file: File): Promise<Transaction[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName =
    workbook.SheetNames.find((n) => n.toLowerCase().includes('movimiento')) ??
    workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

  const normalizeType = (raw: unknown): TransactionType => {
    const val = String(raw ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    if (val === 'income' || val.includes('ingreso') || val.includes('entrada') || val.includes('venta')) {
      return 'income';
    }
    if (val === 'cogs' || val.includes('costo') || val.includes('mercancia') || val.includes('insumo')) {
      return 'cogs';
    }
    if (val === 'tax_finance' || val.includes('impuesto') || val.includes('finan')) {
      return 'tax_finance';
    }
    return 'opex';
  };

  const imported: Transaction[] = [];
  rows.forEach((row, index) => {
    const rawAmount = row.MontoAbsoluto ?? row.Monto ?? row.monto ?? row.Amount ?? 0;
    const amount = Math.abs(Number(rawAmount));
    if (!Number.isFinite(amount) || amount <= 0) return;

    const rawDate = String(row.Fecha ?? row.fecha ?? row.Date ?? new Date().toISOString().slice(0, 10)).slice(0, 10);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : new Date().toISOString().slice(0, 10);

    const type = normalizeType(row.CodigoTipo ?? row.Tipo ?? row.tipo ?? row.Type);

    imported.push({
      id: `imp-${Date.now()}-${index}`,
      date: validDate,
      description: String(row.Descripcion ?? row.Descripción ?? row.descripcion ?? 'Movimiento importado').trim(),
      type,
      category: String(row.Categoria ?? row.Categoría ?? row.categoria ?? 'General').trim(),
      amount,
      paymentMethod: String(row.MetodoPago ?? row.Metodo ?? 'Transferencia bancaria').trim(),
      notes: row.Notas ? String(row.Notas).trim() : undefined,
    });
  });

  return imported;
}

/**
 * GENERACIÓN DE REPORTE EJECUTIVO EN PDF (.pdf)
 */
export function exportToPDF(params: {
  profile: BusinessProfile;
  summary: FinancialSummary;
  ratios: FinancialRatioItem[];
  insights: DynamicInsight[];
  scenarioParams: ScenarioParams;
  scenarioResult: ScenarioResult;
  transactions: Transaction[];
}): void {
  const { profile, summary, ratios, insights, scenarioParams, scenarioResult, transactions } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const curr = profile.currency;
  const pageWidth = doc.internal.pageSize.getWidth();

  // --- Cabecera institucional limpia ---
  doc.setFillColor(15, 23, 42); // Slate 900
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('CAUDAL · Reporte Financiero Ejecutivo', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  const subtitleParts = [
    profile.name,
    profile.taxId ? `ID Fiscal: ${profile.taxId}` : null,
    profile.industry,
    `Moneda: ${curr}`,
  ].filter(Boolean);
  doc.text(subtitleParts.join('  |  '), 14, 23);

  const metaParts = [
    `Generado el ${new Date().toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })}`,
    `Responsable: ${profile.ownerName}`,
    profile.city || null,
  ].filter(Boolean);
  doc.text(metaParts.join('  ·  '), 14, 29);

  // --- Sección 1: Resumen del Estado de Resultados ---
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. Resumen Ejecutivo y Rentabilidad', 14, 44);

  autoTable(doc, {
    startY: 48,
    head: [['Indicador Clave', 'Valor Consolidado', 'Promedio Mensual', 'Referencia / Porcentaje']],
    body: [
      [
        'Ingresos Totales',
        formatCurrency(summary.totalRevenue, curr),
        formatCurrency(summary.avgMonthlyRevenue, curr),
        '100.0% de ventas',
      ],
      [
        'Costo de Ventas (COGS)',
        formatCurrency(summary.totalCogs, curr),
        formatCurrency(summary.avgMonthlyCogs, curr),
        formatPercent(summary.totalRevenue > 0 ? (summary.totalCogs / summary.totalRevenue) * 100 : 0),
      ],
      [
        'Utilidad Bruta / Margen Bruto',
        formatCurrency(summary.grossProfit, curr),
        formatCurrency(summary.avgMonthlyRevenue - summary.avgMonthlyCogs, curr),
        `Margen Bruto: ${formatPercent(summary.grossMarginPct)}`,
      ],
      [
        'Gastos Operativos (OpEx)',
        formatCurrency(summary.totalOpex, curr),
        formatCurrency(summary.avgMonthlyOpex, curr),
        `Eficiencia Op.: ${formatPercent(summary.operatingEfficiencyPct)}`,
      ],
      [
        'Impuestos y Gastos Financieros',
        formatCurrency(summary.totalTaxFinance, curr),
        formatCurrency(summary.avgMonthlyTaxFinance, curr),
        formatPercent(summary.totalRevenue > 0 ? (summary.totalTaxFinance / summary.totalRevenue) * 100 : 0),
      ],
      [
        'Utilidad Neta / Margen Neto',
        formatCurrency(summary.netProfit, curr),
        formatCurrency(summary.avgMonthlyNetProfit, curr),
        `Margen Neto: ${formatPercent(summary.netMarginPct)}`,
      ],
      [
        'Punto de Equilibrio Mensual',
        formatCurrency(summary.monthlyBreakEven, curr),
        '—',
        `Margen de seguridad: ${formatPercent(summary.safetyMarginPct)}`,
      ],
      [
        'Caja Disponible Estimada',
        formatCurrency(summary.currentCash, curr),
        '—',
        `Cobertura OpEx: ${summary.runwayMonths.toFixed(1)} meses`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 118, 110], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  // --- Sección 2: Razones Financieras ---
  const afterSummaryY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Razones Financieras y Diagnóstico', 14, afterSummaryY + 10);

  autoTable(doc, {
    startY: afterSummaryY + 14,
    head: [['Razón Financiera', 'Grupo', 'Valor', 'Estado', 'Referencia']],
    body: ratios.map((r) => [r.name, r.group, r.formattedValue, r.statusLabel, r.benchmark]),
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { left: 14, right: 14 },
  });

  // --- Página 2: Evolución Mensual, Escenario Simulado y Consejos ---
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Evolución Mensual del Flujo de Caja', 14, 18);

  autoTable(doc, {
    startY: 22,
    head: [['Mes', 'Ingresos', 'COGS', 'OpEx', 'Utilidad Neta', 'M. Bruto', 'M. Neto']],
    body: summary.monthlySeries.map((m) => [
      m.label,
      formatCurrency(m.revenue, curr),
      formatCurrency(m.cogs, curr),
      formatCurrency(m.opex, curr),
      formatCurrency(m.netProfit, curr),
      formatPercent(m.grossMarginPct),
      formatPercent(m.netMarginPct),
    ]),
    theme: 'grid',
    headStyles: { fillColor: [15, 118, 110], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    margin: { left: 14, right: 14 },
  });

  const afterMonthlyY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 85;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`4. Proyección de Escenario Activo (${scenarioParams.horizonMonths} meses)`, 14, afterMonthlyY + 10);

  autoTable(doc, {
    startY: afterMonthlyY + 14,
    head: [['Parámetro Simulado', 'Ajuste', 'Resultado Proyectado', 'Valor']],
    body: [
      ['Variación de Precio', `${scenarioParams.priceChangePct}%`, 'Ingreso Mensual Simulado', formatCurrency(scenarioResult.monthlyRevenue, curr)],
      ['Variación de Volumen', `${scenarioParams.volumeChangePct}%`, 'Utilidad Neta Mensual', formatCurrency(scenarioResult.monthlyNetProfit, curr)],
      ['Optimización COGS', `${scenarioParams.cogsChangePct}%`, 'Margen Bruto Simulado', formatPercent(scenarioResult.grossMarginPct)],
      ['Ajuste OpEx Fijo', `${scenarioParams.opexChangePct}%`, 'Margen Neto Simulado', formatPercent(scenarioResult.netMarginPct)],
      ['Crecimiento Mensual', `${scenarioParams.monthlyGrowthPct}%`, `Caja Final (${scenarioParams.horizonMonths}m)`, formatCurrency(scenarioResult.endingCash, curr)],
      ['Impuestos Estimados', `${scenarioParams.taxRatePct}%`, 'Diferencia vs. Escenario Base', formatCurrency(scenarioResult.cashDelta, curr)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    margin: { left: 14, right: 14 },
  });

  const afterSimY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 155;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('5. Recomendaciones y Acciones Prioritarias', 14, afterSimY + 10);

  autoTable(doc, {
    startY: afterSimY + 14,
    head: [['Estado', 'Diagnóstico', 'Acción Recomendada', 'Impacto Estimado']],
    body: insights.map((item) => [
      item.statusLabel,
      `${item.title} (${item.metricContext})`,
      item.actionStep,
      item.estimatedImpact,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [15, 118, 110], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    columnStyles: { 0: { cellWidth: 18 }, 1: { cellWidth: 52 }, 2: { cellWidth: 74 }, 3: { cellWidth: 38 } },
    margin: { left: 14, right: 14 },
  });

  // --- Página 3: Últimos 25 movimientos registrados ---
  if (transactions.length > 0) {
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('6. Detalle de Movimientos Recientes (hasta 25 registros)', 14, 18);

    const recent = transactions
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 25);

    autoTable(doc, {
      startY: 22,
      head: [['Fecha', 'Tipo', 'Descripción', 'Categoría', 'Monto']],
      body: recent.map((t) => [
        t.date,
        TRANSACTION_TYPE_META[t.type].shortLabel,
        t.description,
        t.category,
        `${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, curr)}`,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      margin: { left: 14, right: 14 },
    });
  }

  // Pie de página discreto con numeración en todas las páginas
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Caudal · ${profile.name} · Página ${i} de ${totalPages}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    );
  }

  doc.save(buildFilename('caudal_informe', profile.name, 'pdf'));
}

/**
 * Exporta un corte histórico específico a PDF (.pdf)
 */
export function exportCutoffToPDF(cutoff: FinancialCutoff): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const curr = cutoff.currency;
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`CAUDAL · ${cutoff.title}`, 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Folio: ${cutoff.folio}  |  Tipo: ${CUTOFF_PERIOD_LABELS[cutoff.periodType]}  |  Periodo: ${cutoff.startDate} a ${cutoff.endDate}`,
    14,
    22
  );
  doc.text(
    `Negocio: ${cutoff.businessName}  ·  Guardado: ${new Date(cutoff.createdAt).toLocaleString('es-MX')}`,
    14,
    29
  );

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. Estado de Resultados del Corte', 14, 44);

  autoTable(doc, {
    startY: 48,
    head: [['Concepto', 'Monto', 'Porcentaje / Métrica']],
    body: [
      ['Ingresos Totales', formatCurrency(cutoff.summary.totalRevenue, curr), '100.0%'],
      ['Costo de Ventas (COGS)', formatCurrency(cutoff.summary.totalCogs, curr), formatPercent(cutoff.summary.totalRevenue > 0 ? (cutoff.summary.totalCogs / cutoff.summary.totalRevenue) * 100 : 0)],
      ['Utilidad Bruta', formatCurrency(cutoff.summary.grossProfit, curr), `Margen Bruto: ${formatPercent(cutoff.summary.grossMarginPct)}`],
      ['Gastos Operativos (OpEx)', formatCurrency(cutoff.summary.totalOpex, curr), `Eficiencia Op.: ${formatPercent(cutoff.summary.operatingEfficiencyPct)}`],
      ['Impuestos y Financieros', formatCurrency(cutoff.summary.totalTaxFinance, curr), formatPercent(cutoff.summary.totalRevenue > 0 ? (cutoff.summary.totalTaxFinance / cutoff.summary.totalRevenue) * 100 : 0)],
      ['Utilidad Neta del Corte', formatCurrency(cutoff.summary.netProfit, curr), `Margen Neto: ${formatPercent(cutoff.summary.netMarginPct)}`],
      ['Caja Final Estimada', formatCurrency(cutoff.summary.currentCash, curr), `${cutoff.transactionCount} movimientos incluidos`],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 118, 110], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    margin: { left: 14, right: 14 },
  });

  const afterY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 115;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('2. Razones Financieras del Corte', 14, afterY + 10);

  autoTable(doc, {
    startY: afterY + 14,
    head: [['Razón', 'Grupo', 'Valor', 'Estado']],
    body: cutoff.ratios.map((r) => [r.name, r.group, r.formattedValue, r.statusLabel]),
    theme: 'grid',
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    margin: { left: 14, right: 14 },
  });

  if (cutoff.transactionsSnapshot.length > 0) {
    doc.addPage();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`3. Movimientos Archivados en el Corte (${cutoff.transactionCount})`, 14, 18);

    autoTable(doc, {
      startY: 22,
      head: [['Fecha', 'Tipo', 'Descripción', 'Categoría', 'Monto']],
      body: cutoff.transactionsSnapshot
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((t) => [
          t.date,
          TRANSACTION_TYPE_META[t.type].shortLabel,
          t.description,
          t.category,
          `${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, curr)}`,
        ]),
      theme: 'striped',
      headStyles: { fillColor: [30, 41, 59], textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      margin: { left: 14, right: 14 },
    });
  }

  doc.save(buildFilename(`caudal_corte_${cutoff.folio}`, cutoff.businessName, 'pdf'));
}

/**
 * Exporta un corte histórico específico a Excel (.xlsx)
 */
export function exportCutoffToExcel(cutoff: FinancialCutoff): void {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ['CAUDAL — CORTE FINANCIERO ARCHIVADO'],
    ['Folio', cutoff.folio],
    ['Título', cutoff.title],
    ['Periodicidad', CUTOFF_PERIOD_LABELS[cutoff.periodType]],
    ['Periodo', `${cutoff.startDate} a ${cutoff.endDate}`],
    ['Guardado', new Date(cutoff.createdAt).toLocaleString('es-MX')],
    ['Origen', cutoff.trigger === 'auto_reset' ? 'Automático al poner en ceros' : 'Corte manual'],
    ['Notas', cutoff.notes ?? ''],
    [],
    ['INDICADORES DEL CORTE', 'Valor'],
    ['Ingresos Totales', Math.round(cutoff.summary.totalRevenue)],
    ['Costo de Ventas (COGS)', Math.round(cutoff.summary.totalCogs)],
    ['Utilidad Bruta', Math.round(cutoff.summary.grossProfit)],
    ['Margen Bruto (%)', Number(cutoff.summary.grossMarginPct.toFixed(1))],
    ['Gastos Operativos (OpEx)', Math.round(cutoff.summary.totalOpex)],
    ['Eficiencia Operativa (%)', Number(cutoff.summary.operatingEfficiencyPct.toFixed(1))],
    ['Impuestos y Financieros', Math.round(cutoff.summary.totalTaxFinance)],
    ['Utilidad Neta', Math.round(cutoff.summary.netProfit)],
    ['Margen Neto (%)', Number(cutoff.summary.netMarginPct.toFixed(1))],
    ['Caja Final Estimada', Math.round(cutoff.summary.currentCash)],
    [],
    ['RAZONES FINANCIERAS', 'Grupo', 'Valor', 'Estado'],
    ...cutoff.ratios.map((r) => [r.name, r.group, r.formattedValue, r.statusLabel]),
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 32 }, { wch: 24 }, { wch: 20 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen Corte');

  const txRows = cutoff.transactionsSnapshot
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => ({
      Fecha: tx.date,
      Tipo: TRANSACTION_TYPE_META[tx.type].shortLabel,
      Descripcion: tx.description,
      Categoria: tx.category,
      Monto: tx.type === 'income' ? tx.amount : -tx.amount,
      MetodoPago: tx.paymentMethod,
      Notas: tx.notes ?? '',
    }));

  const wsTx = XLSX.utils.json_to_sheet(txRows);
  wsTx['!cols'] = [
    { wch: 12 },
    { wch: 18 },
    { wch: 36 },
    { wch: 26 },
    { wch: 14 },
    { wch: 26 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTx, 'Movimientos Corte');

  XLSX.writeFile(wb, buildFilename(`caudal_corte_${cutoff.folio}`, cutoff.businessName, 'xlsx'));
}

/**
 * Respaldo local completo en formato JSON (incluye todos los cortes guardados).
 */
export function exportLocalBackupJSON(payload: {
  profile: BusinessProfile;
  balance: BalanceSheet;
  transactions: Transaction[];
  kpiConfigs: KPIConfig[];
  scenarioParams: ScenarioParams;
  cutoffs: FinancialCutoff[];
}): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = buildFilename('caudal_respaldo_bd', payload.profile.name, 'json');
  link.click();
  URL.revokeObjectURL(url);
}

