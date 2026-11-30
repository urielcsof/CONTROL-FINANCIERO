/**
 * ============================================================================
 * CAUDAL — APLICACIÓN PRINCIPAL DE CONTROL FINANCIERO PARA EMPRENDEDORES
 * ============================================================================
 * Arquitectura 100% local e instalable en PC (PWA + IndexedDB Offline):
 * - No requiere conexión a internet tras instalarse en la PC.
 * - Arranca limpia para que el usuario dé de alta su propia empresa en
 *   "Mi Empresa y Configuración" (sin nombres de empresas inventadas).
 * - Permite cortes Mensuales, Bimestrales, Trimestrales, Semestrales y Anuales.
 * - Botón "Poner todo en ceros" que genera y archiva automáticamente un corte
 *   completo en IndexedDB antes de reiniciar todo en cero.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Building2,
  CalendarClock,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Plus,
  RotateCcw,
  Scale,
  Sliders,
  X,
} from 'lucide-react';
import { CompanySettingsView } from './components/CompanySettingsView';
import { CutoffsView } from './components/CutoffsView';
import { DashboardView } from './components/DashboardView';
import { GuideView } from './components/GuideView';
import { HacksView } from './components/HacksView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { RatiosView } from './components/RatiosView';
import { SimulatorView } from './components/SimulatorView';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import {
  DEFAULT_BALANCE_SHEET,
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_KPI_CONFIGS,
  DEFAULT_SCENARIO_PARAMS,
  DEMO_BUSINESS_PROFILE,
  EMPTY_BALANCE_SHEET,
  INITIAL_TRANSACTIONS,
} from './data/initialData';
import {
  LocalDatabaseState,
  computeLocalDBStats,
  deleteCutoffFromDB,
  loadAppStateFromDB,
  replaceAllDataInDB,
  saveCutoffToDB,
  saveSettingToDB,
  saveTransactionsToDB,
} from './db/localDatabase';
import {
  AppSection,
  BalanceSheet,
  BusinessProfile,
  FinancialCutoff,
  KPIConfig,
  ScenarioParams,
  Transaction,
} from './types/finance';
import {
  exportLocalBackupJSON,
  exportToExcel,
  exportToPDF,
} from './utils/exportReports';
import {
  buildFinancialRatios,
  calculateFinancialSummary,
  createFinancialCutoff,
  formatCurrency,
  generateDynamicInsights,
  runScenarioSimulation,
} from './utils/financeCalculations';

const ZERO_SCENARIO_PARAMS: ScenarioParams = {
  priceChangePct: 0,
  volumeChangePct: 0,
  cogsChangePct: 0,
  opexChangePct: 0,
  taxRatePct: 0,
  monthlyGrowthPct: 0,
  horizonMonths: 12,
};

const NAV_ITEMS: {
  id: AppSection;
  label: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', breadcrumb: 'Panel Ejecutivo', icon: LayoutDashboard },
  {
    id: 'company',
    label: 'Mi Empresa',
    breadcrumb: 'Alta y Configuración',
    icon: Building2,
  },
  {
    id: 'transactions',
    label: 'Movimientos',
    breadcrumb: 'Entradas y Salidas',
    icon: ArrowLeftRight,
  },
  { id: 'ratios', label: 'Razones y Balance', breadcrumb: 'Razones Financieras', icon: Scale },
  {
    id: 'cutoffs',
    label: 'Cortes y BD',
    breadcrumb: 'Cortes y Base de Datos',
    icon: CalendarClock,
  },
  { id: 'simulator', label: 'Simulador', breadcrumb: 'Escenarios', icon: Sliders },
  { id: 'hacks', label: 'Consejos y Hacks', breadcrumb: 'Estrategia Financiera', icon: Lightbulb },
  { id: 'guide', label: 'Instalar y Guía', breadcrumb: 'Instalación y Manual', icon: BookOpen },
];

export default function App() {
  // Estado de carga inicial desde IndexedDB local
  const [dbLoaded, setDbLoaded] = useState(false);

  // Estado principal sincronizado con IndexedDB offline
  const [profile, setProfile] = useState<BusinessProfile>(DEFAULT_BUSINESS_PROFILE);
  const [balance, setBalance] = useState<BalanceSheet>(EMPTY_BALANCE_SHEET);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [kpiConfigs, setKpiConfigs] = useState<KPIConfig[]>(DEFAULT_KPI_CONFIGS);
  const [scenarioParams, setScenarioParams] = useState<ScenarioParams>(DEFAULT_SCENARIO_PARAMS);
  const [cutoffs, setCutoffs] = useState<FinancialCutoff[]>([]);

  // Estado de interfaz y modales
  const [activeSection, setActiveSection] = useState<AppSection>('company');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetCutoffNote, setResetCutoffNote] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const exportDropdownRef = useRef<HTMLDivElement | null>(null);

  // ==========================================================================
  // CARGA INICIAL DESDE LA BASE DE DATOS LOCAL OFFLINE (INDEXEDDB)
  // ==========================================================================
  useEffect(() => {
    let active = true;
    loadAppStateFromDB()
      .then((state) => {
        if (!active) return;
        setProfile(state.profile);
        setBalance(state.balance);
        setTransactions(state.transactions);
        setKpiConfigs(state.kpiConfigs);
        setScenarioParams(state.scenarioParams);
        setCutoffs(state.cutoffs);
        // Si ya dio de alta su empresa entra directo al Dashboard; si no, al Alta de Empresa
        setActiveSection(state.profile.isConfigured ? 'dashboard' : 'company');
        setDbLoaded(true);
      })
      .catch(() => {
        if (active) setDbLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Persistencia reactiva en IndexedDB una vez cargada la base de datos
  useEffect(() => {
    if (!dbLoaded) return;
    void saveSettingToDB('profile', profile);
  }, [dbLoaded, profile]);

  useEffect(() => {
    if (!dbLoaded) return;
    void saveSettingToDB('balance', balance);
  }, [dbLoaded, balance]);

  useEffect(() => {
    if (!dbLoaded) return;
    void saveSettingToDB('kpiConfigs', kpiConfigs);
  }, [dbLoaded, kpiConfigs]);

  useEffect(() => {
    if (!dbLoaded) return;
    void saveSettingToDB('scenarioParams', scenarioParams);
  }, [dbLoaded, scenarioParams]);

  useEffect(() => {
    if (!dbLoaded) return;
    void saveTransactionsToDB(transactions);
  }, [dbLoaded, transactions]);

  // Cierra el menú desplegable de exportación al hacer clic fuera
  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        exportDropdownRef.current &&
        !exportDropdownRef.current.contains(event.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  /** Muestra notificación breve en la parte inferior derecha */
  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3800);
  };

  // Perfil con nombre legible seguro para encabezados y exportaciones
  const effectiveProfile = useMemo<BusinessProfile>(
    () => ({
      ...profile,
      name: profile.name.trim() || 'Mi Empresa',
      industry: profile.industry.trim() || 'Emprendimiento',
      ownerName: profile.ownerName.trim() || 'Propietario',
    }),
    [profile]
  );

  // ==========================================================================
  // CÁLCULOS FINANCIEROS EN TIEMPO REAL
  // ==========================================================================
  const summary = useMemo(
    () => calculateFinancialSummary(transactions, balance),
    [transactions, balance]
  );

  const ratios = useMemo(
    () => buildFinancialRatios(summary, effectiveProfile.currency),
    [summary, effectiveProfile.currency]
  );

  const scenarioResult = useMemo(
    () => runScenarioSimulation(summary, scenarioParams),
    [summary, scenarioParams]
  );

  const insights = useMemo(
    () => generateDynamicInsights(summary, effectiveProfile.currency),
    [summary, effectiveProfile.currency]
  );

  const dbStats = useMemo(
    () => computeLocalDBStats(transactions, cutoffs),
    [transactions, cutoffs]
  );

  // ==========================================================================
  // MANEJADORES DE EMPRESA, MOVIMIENTOS, CORTES Y PUESTA EN CEROS
  // ==========================================================================
  const handleSaveCompany = (nextProfile: BusinessProfile, nextInitialCash?: number) => {
    const wasFirstSetup = !profile.isConfigured;
    setProfile(nextProfile);
    if (nextInitialCash !== undefined) {
      setBalance((prev) => ({ ...prev, initialCash: nextInitialCash }));
    }
    if (wasFirstSetup) {
      setActiveSection('dashboard');
      showToast(`¡Empresa "${nextProfile.name}" dada de alta en tu base de datos local!`);
    } else {
      showToast('Configuración de tu empresa actualizada.');
    }
  };

  const handleSaveTransaction = (data: Omit<Transaction, 'id'>, existingId?: string) => {
    if (existingId) {
      setTransactions((prev) =>
        prev.map((item) => (item.id === existingId ? { ...data, id: existingId } : item))
      );
      showToast('Movimiento actualizado en tu base de datos local.');
    } else {
      const newTx: Transaction = {
        ...data,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      setTransactions((prev) => [newTx, ...prev]);
      showToast('Movimiento guardado en tu base de datos local.');
    }
    setEditingTx(null);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions((prev) => prev.filter((item) => item.id !== id));
    showToast('Movimiento eliminado de la base de datos.');
  };

  const handleImportTransactions = (imported: Transaction[]) => {
    setTransactions((prev) => [...imported, ...prev]);
  };

  const handleSaveCutoff = async (cutoff: FinancialCutoff) => {
    await saveCutoffToDB(cutoff);
    setCutoffs((prev) => [cutoff, ...prev]);
    showToast(`Corte ${cutoff.folio} guardado en base de datos local.`);
  };

  const handleDeleteCutoff = async (cutoffId: string) => {
    await deleteCutoffFromDB(cutoffId);
    setCutoffs((prev) => prev.filter((c) => c.id !== cutoffId));
    showToast('Corte eliminado del historial.');
  };

  /**
   * Poner todo en ceros:
   * 1. Genera y guarda AUTOMÁTICAMENTE un corte completo en IndexedDB.
   * 2. Pone en cero movimientos, balance general y controles del simulador.
   */
  const handleConfirmResetToZeroWithAutoCutoff = async () => {
    const today = new Date().toISOString().slice(0, 10);
    const sortedDates = transactions.map((t) => t.date).sort();
    const startDate = sortedDates[0] ?? today;
    const endDate = sortedDates[sortedDates.length - 1] ?? today;

    const autoCutoff = createFinancialCutoff({
      profile: effectiveProfile,
      balance,
      transactions,
      periodType: 'auto_reset',
      startDate,
      endDate,
      title: `Corte Automático · Cierre en Ceros (${today})`,
      trigger: 'auto_reset',
      notes:
        resetCutoffNote.trim() ||
        'Corte generado y guardado automáticamente al poner todo en ceros.',
      existingCutoffsCount: cutoffs.length,
    });

    const nextCutoffs = [autoCutoff, ...cutoffs];

    await replaceAllDataInDB({
      profile,
      balance: EMPTY_BALANCE_SHEET,
      transactions: [],
      kpiConfigs,
      scenarioParams: ZERO_SCENARIO_PARAMS,
      cutoffs: nextCutoffs,
    });

    setCutoffs(nextCutoffs);
    setTransactions([]);
    setBalance(EMPTY_BALANCE_SHEET);
    setScenarioParams(ZERO_SCENARIO_PARAMS);
    setResetCutoffNote('');
    setConfirmResetOpen(false);
    setActiveSection('cutoffs');
    showToast(
      `Todo pasó a ceros. Corte automático ${autoCutoff.folio} guardado en tu base de datos local.`
    );
  };

  const handleExportPDF = () => {
    setExportMenuOpen(false);
    exportToPDF({
      profile: effectiveProfile,
      summary,
      ratios,
      insights,
      scenarioParams,
      scenarioResult,
      transactions,
    });
    showToast('Informe ejecutivo PDF generado y descargado.');
  };

  const handleExportExcel = () => {
    setExportMenuOpen(false);
    exportToExcel({
      profile: effectiveProfile,
      transactions,
      balance,
      summary,
      ratios,
      scenarioParams,
      scenarioResult,
    });
    showToast('Archivo Excel (.xlsx) multi-hoja descargado.');
  };

  const handleExportBackup = () => {
    setExportMenuOpen(false);
    exportLocalBackupJSON({
      profile: effectiveProfile,
      balance,
      transactions,
      kpiConfigs,
      scenarioParams,
      cutoffs,
    });
    showToast('Respaldo completo de base de datos (.json) descargado.');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<LocalDatabaseState>;
      if (!Array.isArray(parsed.transactions)) {
        showToast('El archivo JSON no tiene un formato de respaldo válido.');
        return;
      }
      const restored: LocalDatabaseState = {
        profile: {
          ...DEFAULT_BUSINESS_PROFILE,
          ...(parsed.profile ?? {}),
          isConfigured: true,
        },
        balance: { ...EMPTY_BALANCE_SHEET, ...(parsed.balance ?? {}) },
        transactions: parsed.transactions,
        kpiConfigs:
          Array.isArray(parsed.kpiConfigs) && parsed.kpiConfigs.length > 0
            ? parsed.kpiConfigs
            : DEFAULT_KPI_CONFIGS,
        scenarioParams: { ...DEFAULT_SCENARIO_PARAMS, ...(parsed.scenarioParams ?? {}) },
        cutoffs: Array.isArray(parsed.cutoffs) ? parsed.cutoffs : cutoffs,
      };
      await replaceAllDataInDB(restored);
      setProfile(restored.profile);
      setBalance(restored.balance);
      setTransactions(restored.transactions);
      setKpiConfigs(restored.kpiConfigs);
      setScenarioParams(restored.scenarioParams);
      setCutoffs(restored.cutoffs);
      setActiveSection('dashboard');
      showToast('Base de datos local restaurada desde el respaldo JSON.');
    } catch {
      showToast('No se pudo leer el archivo JSON de respaldo.');
    }
  };

  const handleLoadSampleData = async () => {
    const nextProfile = profile.isConfigured ? profile : DEMO_BUSINESS_PROFILE;
    const sampleState: LocalDatabaseState = {
      profile: nextProfile,
      balance: DEFAULT_BALANCE_SHEET,
      transactions: INITIAL_TRANSACTIONS,
      kpiConfigs: DEFAULT_KPI_CONFIGS,
      scenarioParams: DEFAULT_SCENARIO_PARAMS,
      cutoffs,
    };
    await replaceAllDataInDB(sampleState);
    setProfile(sampleState.profile);
    setBalance(sampleState.balance);
    setTransactions(sampleState.transactions);
    setKpiConfigs(sampleState.kpiConfigs);
    setScenarioParams(sampleState.scenarioParams);
    setActiveSection('dashboard');
    showToast('Datos de ejemplo cargados. Puedes cambiar tu empresa en "Mi Empresa".');
  };

  const currentNavMeta = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];

  const navigateTo = (section: AppSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* ====================================================================
          BARRA LATERAL FIJA EN ESCRITORIO (256px)
         ==================================================================== */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <button
            type="button"
            onClick={() => navigateTo(profile.isConfigured ? 'dashboard' : 'company')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            Caudal
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-900'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'cutoffs' && cutoffs.length > 0 && (
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {cutoffs.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Instalación directa en PC + Reportes + Puesta en ceros */}
        <div className="border-t border-slate-200 p-4 space-y-2">
          <PWAInstallButton
            variant="sidebar"
            onInstalled={() => showToast('Programa instalado en tu computadora.')}
          />
          <button
            type="button"
            onClick={handleExportPDF}
            className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <FileText className="h-4 w-4 text-slate-500" />
            Generar reporte PDF
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4 text-teal-700" />
            Exportar a Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-medium text-rose-800 transition-colors hover:bg-rose-100 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4 text-rose-700" />
            Poner todo en ceros
          </button>
        </div>
      </aside>

      {/* ====================================================================
          MENÚ MÓVIL DESLIZABLE
         ==================================================================== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                Caudal
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar menú"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-teal-50 text-teal-900'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-teal-700' : 'text-slate-400'
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'cutoffs' && cutoffs.length > 0 && (
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {cutoffs.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-slate-200 p-4 space-y-2">
              <PWAInstallButton
                variant="sidebar"
                onInstalled={() => {
                  setMobileMenuOpen(false);
                  showToast('Programa instalado en tu computadora.');
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleExportPDF();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700"
              >
                <FileText className="h-4 w-4 text-slate-500" />
                Generar reporte PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleExportExcel();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700"
              >
                <FileSpreadsheet className="h-4 w-4 text-teal-700" />
                Exportar a Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setConfirmResetOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
              >
                <RotateCcw className="h-4 w-4 text-rose-700" />
                Poner todo en ceros
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          CONTENIDO PRINCIPAL (TOP BAR + VIEWPORT)
         ==================================================================== */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Abrir navegación"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm text-slate-500">
              <button
                type="button"
                onClick={() => navigateTo('company')}
                className="truncate font-medium text-slate-900 hover:text-teal-800"
                title="Configurar empresa"
              >
                {profile.name.trim() || 'Configurar mi empresa'}
              </button>
              <span aria-hidden="true">/</span>
              <span className="truncate">{currentNavMeta.breadcrumb}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative" ref={exportDropdownRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Exportar
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </button>

              {exportMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={handleExportPDF}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FileText className="h-4 w-4 text-slate-500" />
                    Reporte Ejecutivo (.pdf)
                  </button>
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-teal-700" />
                    Libro Completo (.xlsx)
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Respaldo Base de Datos (.json)
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingTx(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0 sm:px-4"
            >
              <Plus className="h-4 w-4" />
              Nuevo movimiento
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {!dbLoaded ? (
            <div className="space-y-4">
              <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="h-32 animate-pulse rounded-xl bg-slate-200/70" />
                <div className="h-32 animate-pulse rounded-xl bg-slate-200/70" />
                <div className="h-32 animate-pulse rounded-xl bg-slate-200/70" />
              </div>
            </div>
          ) : (
            <>
              {activeSection === 'company' && (
                <CompanySettingsView
                  profile={profile}
                  balance={balance}
                  isFirstSetup={!profile.isConfigured}
                  onSaveCompany={handleSaveCompany}
                  onLoadDemoData={() => void handleLoadSampleData()}
                  onInstalledPC={() =>
                    showToast('Programa instalado en tu PC. Ya funciona sin internet.')
                  }
                />
              )}

              {activeSection === 'dashboard' && (
                <DashboardView
                  profile={effectiveProfile}
                  summary={summary}
                  kpiConfigs={kpiConfigs}
                  onUpdateProfile={(next) => setProfile({ ...next, isConfigured: true })}
                  onUpdateKpiConfigs={setKpiConfigs}
                  onResetKpiConfigs={() => {
                    setKpiConfigs(DEFAULT_KPI_CONFIGS);
                    showToast('Orden y metas de KPIs restablecidos.');
                  }}
                  onNavigate={navigateTo}
                  onOpenNewTransaction={() => {
                    setEditingTx(null);
                    setModalOpen(true);
                  }}
                />
              )}

              {activeSection === 'transactions' && (
                <TransactionsView
                  transactions={transactions}
                  currency={effectiveProfile.currency}
                  onAddNew={() => {
                    setEditingTx(null);
                    setModalOpen(true);
                  }}
                  onEdit={(tx) => {
                    setEditingTx(tx);
                    setModalOpen(true);
                  }}
                  onDelete={handleDeleteTransaction}
                  onImportTransactions={handleImportTransactions}
                  onNotify={showToast}
                />
              )}

              {activeSection === 'ratios' && (
                <RatiosView
                  balance={balance}
                  summary={summary}
                  ratios={ratios}
                  currency={effectiveProfile.currency}
                  onUpdateBalance={setBalance}
                />
              )}

              {activeSection === 'cutoffs' && (
                <CutoffsView
                  profile={effectiveProfile}
                  balance={balance}
                  transactions={transactions}
                  cutoffs={cutoffs}
                  dbStats={dbStats}
                  onSaveCutoff={handleSaveCutoff}
                  onDeleteCutoff={handleDeleteCutoff}
                  onRequestResetToZero={() => setConfirmResetOpen(true)}
                  onNotify={showToast}
                />
              )}

              {activeSection === 'simulator' && (
                <SimulatorView
                  summary={summary}
                  params={scenarioParams}
                  result={scenarioResult}
                  currency={effectiveProfile.currency}
                  onChangeParams={setScenarioParams}
                />
              )}

              {activeSection === 'hacks' && (
                <HacksView
                  insights={insights}
                  onGoToSimulator={() => navigateTo('simulator')}
                />
              )}

              {activeSection === 'guide' && (
                <GuideView
                  onExportBackup={handleExportBackup}
                  onImportBackup={handleImportBackup}
                  onLoadSampleData={() => void handleLoadSampleData()}
                  onClearAllData={() => setConfirmResetOpen(true)}
                  onInstalledPC={() =>
                    showToast('Programa instalado en tu PC. Ya funciona sin internet.')
                  }
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal de creación / edición de movimientos */}
      <TransactionModal
        isOpen={modalOpen}
        editingTransaction={editingTx}
        currency={effectiveProfile.currency}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />

      {/* Modal de confirmación: Poner todo en ceros con Corte Automático */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-zero-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="reset-zero-title" className="text-lg font-semibold text-slate-900">
              Poner todo en ceros con corte automático
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Antes de reiniciar todos tus indicadores en cero, Caudal generará y guardará automáticamente un{' '}
              <span className="font-semibold text-slate-900">corte completo</span> en tu base de datos local (IndexedDB) para que no pierdas ningún registro histórico.
            </p>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
              <p className="font-semibold text-slate-800">
                Se archivará automáticamente en este corte:
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-slate-700 tabular-nums">
                <span>Movimientos: {transactions.length}</span>
                <span>
                  Ingresos: {formatCurrency(summary.totalRevenue, effectiveProfile.currency)}
                </span>
                <span>
                  Utilidad Neta: {formatCurrency(summary.netProfit, effectiveProfile.currency)}
                </span>
                <span>
                  Caja Final: {formatCurrency(summary.currentCash, effectiveProfile.currency)}
                </span>
              </div>
              <p className="mt-2.5 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
                Después de guardar el corte, los movimientos activos, los saldos del Balance General y los controles del Simulador pasarán a 0.
              </p>
            </div>

            <div className="mt-4">
              <label htmlFor="reset-note" className="block text-xs font-medium text-slate-700">
                Nota para identificar este corte automático (opcional)
              </label>
              <input
                id="reset-note"
                type="text"
                value={resetCutoffNote}
                onChange={(e) => setResetCutoffNote(e.target.value)}
                placeholder="Ej. Cierre final antes de iniciar nuevo periodo"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  setResetCutoffNote('');
                }}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmResetToZeroWithAutoCutoff()}
                className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-medium text-white hover:bg-rose-800 whitespace-nowrap"
              >
                Guardar corte y poner en ceros
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Indicador discreto cuando la PC está trabajando sin conexión a internet */}
      <OfflineIndicator />

      {/* Notificación discreta de confirmación */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-slate-800 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
