/**
 * ============================================================================
 * BASE DE DATOS LOCAL OFFLINE (INDEXEDDB) — CAUDAL
 * ============================================================================
 * Motor de almacenamiento estructurado 100% local en la PC del usuario que
 * funciona sin conexión a internet y soporta grandes volúmenes de registros.
 *
 * Estructura de la base de datos "CaudalLocalDB" (Versión 1):
 *   - Store "transactions": Entradas y salidas indexadas por fecha y tipo.
 *   - Store "cutoffs": Cortes financieros cerrados (mensuales, bimestrales,
 *     trimestrales, semestrales, anuales y automáticos al reiniciar en ceros).
 *   - Store "settings": Perfil del negocio, balance general, configuración de
 *     KPIs y parámetros activos del simulador.
 */

import {
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_KPI_CONFIGS,
  DEFAULT_SCENARIO_PARAMS,
  EMPTY_BALANCE_SHEET,
} from '../data/initialData';
import {
  BalanceSheet,
  BusinessProfile,
  FinancialCutoff,
  KPIConfig,
  ScenarioParams,
  Transaction,
} from '../types/finance';

const DB_NAME = 'CaudalLocalDB';
const DB_VERSION = 1;

const STORE_TRANSACTIONS = 'transactions';
const STORE_CUTOFFS = 'cutoffs';
const STORE_SETTINGS = 'settings';

/** Clave heredada de localStorage para migración automática sin pérdida de datos */
const LEGACY_LOCAL_STORAGE_KEY = 'caudal_entrepreneur_finance_v1';

export interface LocalDatabaseState {
  profile: BusinessProfile;
  balance: BalanceSheet;
  transactions: Transaction[];
  kpiConfigs: KPIConfig[];
  scenarioParams: ScenarioParams;
  cutoffs: FinancialCutoff[];
}

export interface LocalDatabaseStats {
  engineName: string;
  dbName: string;
  transactionsCount: number;
  cutoffsCount: number;
  estimatedSizeKB: number;
  offlineReady: boolean;
}

/** Abre o inicializa la base de datos IndexedDB local */
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB no está disponible en este entorno.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      // Almacén de movimientos financieros con índices para consultas rápidas
      if (!db.objectStoreNames.contains(STORE_TRANSACTIONS)) {
        const txStore = db.createObjectStore(STORE_TRANSACTIONS, { keyPath: 'id' });
        txStore.createIndex('by_date', 'date', { unique: false });
        txStore.createIndex('by_type', 'type', { unique: false });
      }

      // Almacén de cortes históricos cerrados
      if (!db.objectStoreNames.contains(STORE_CUTOFFS)) {
        const cutoffStore = db.createObjectStore(STORE_CUTOFFS, { keyPath: 'id' });
        cutoffStore.createIndex('by_createdAt', 'createdAt', { unique: false });
        cutoffStore.createIndex('by_periodType', 'periodType', { unique: false });
      }

      // Almacén de configuración general y balance
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Error al abrir IndexedDB'));
  });
}

/** Helper genérico para leer todos los registros de un objectStore */
function getAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

/** Helper genérico para guardar un registro clave-valor en settings */
export async function saveSettingToDB<T>(key: string, value: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SETTINGS, 'readwrite');
    tx.objectStore(STORE_SETTINGS).put({ key, value });
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Sincroniza el conjunto completo de movimientos activos en IndexedDB */
export async function saveTransactionsToDB(transactions: Transaction[]): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRANSACTIONS, 'readwrite');
    const store = tx.objectStore(STORE_TRANSACTIONS);
    store.clear();
    for (const item of transactions) {
      store.put(item);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Guarda un nuevo corte financiero inmutable en el historial de IndexedDB */
export async function saveCutoffToDB(cutoff: FinancialCutoff): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CUTOFFS, 'readwrite');
    tx.objectStore(STORE_CUTOFFS).put(cutoff);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Elimina un corte guardado por su ID */
export async function deleteCutoffFromDB(cutoffId: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CUTOFFS, 'readwrite');
    tx.objectStore(STORE_CUTOFFS).delete(cutoffId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/** Reemplaza todo el estado completo dentro de una transacción atómica en IndexedDB */
export async function replaceAllDataInDB(state: LocalDatabaseState): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      [STORE_TRANSACTIONS, STORE_CUTOFFS, STORE_SETTINGS],
      'readwrite'
    );

    const txStore = tx.objectStore(STORE_TRANSACTIONS);
    txStore.clear();
    for (const item of state.transactions) {
      txStore.put(item);
    }

    const cutoffStore = tx.objectStore(STORE_CUTOFFS);
    cutoffStore.clear();
    for (const cutoff of state.cutoffs) {
      cutoffStore.put(cutoff);
    }

    const settingsStore = tx.objectStore(STORE_SETTINGS);
    settingsStore.put({ key: 'initialized', value: true });
    settingsStore.put({ key: 'profile', value: state.profile });
    settingsStore.put({ key: 'balance', value: state.balance });
    settingsStore.put({ key: 'kpiConfigs', value: state.kpiConfigs });
    settingsStore.put({ key: 'scenarioParams', value: state.scenarioParams });

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

/**
 * Carga todo el estado desde IndexedDB.
 * Si la base de datos se abre por primera vez:
 *  - Migra automáticamente cualquier dato previo en localStorage si existiera.
 *  - Si es una instalación limpia, siembra los datos iniciales de ejemplo.
 */
export async function loadAppStateFromDB(): Promise<LocalDatabaseState> {
  const db = await openDatabase();
  try {
    const settingsRows = await getAllFromStore<{ key: string; value: unknown }>(
      db,
      STORE_SETTINGS
    );
    const settingsMap = new Map(settingsRows.map((row) => [row.key, row.value]));
    const isInitialized = Boolean(settingsMap.get('initialized'));

    if (!isInitialized) {
      // Instalación limpia: arranca sin empresa inventada ni datos falsos para que
      // el usuario dé de alta su propia empresa en segundos.
      let seedState: LocalDatabaseState = {
        profile: DEFAULT_BUSINESS_PROFILE,
        balance: EMPTY_BALANCE_SHEET,
        transactions: [],
        kpiConfigs: DEFAULT_KPI_CONFIGS,
        scenarioParams: DEFAULT_SCENARIO_PARAMS,
        cutoffs: [],
      };

      try {
        const legacyRaw = window.localStorage.getItem(LEGACY_LOCAL_STORAGE_KEY);
        if (legacyRaw) {
          const parsed = JSON.parse(legacyRaw) as Partial<LocalDatabaseState>;
          const legacyName = parsed.profile?.name ?? '';
          const isOldFictionalName = legacyName === 'Taller Nórdico Estudio';
          if (!isOldFictionalName && legacyName.trim().length > 0) {
            seedState = {
              profile: {
                ...DEFAULT_BUSINESS_PROFILE,
                ...(parsed.profile ?? {}),
                isConfigured: true,
              },
              balance: { ...EMPTY_BALANCE_SHEET, ...(parsed.balance ?? {}) },
              transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
              kpiConfigs:
                Array.isArray(parsed.kpiConfigs) && parsed.kpiConfigs.length > 0
                  ? parsed.kpiConfigs
                  : DEFAULT_KPI_CONFIGS,
              scenarioParams: {
                ...DEFAULT_SCENARIO_PARAMS,
                ...(parsed.scenarioParams ?? {}),
              },
              cutoffs: Array.isArray(parsed.cutoffs) ? parsed.cutoffs : [],
            };
          }
        }
      } catch {
        // Ignora errores de lectura de almacenamiento heredado
      }

      db.close();
      await replaceAllDataInDB(seedState);
      return seedState;
    }

    const [transactions, cutoffs] = await Promise.all([
      getAllFromStore<Transaction>(db, STORE_TRANSACTIONS),
      getAllFromStore<FinancialCutoff>(db, STORE_CUTOFFS),
    ]);

    db.close();

    // Ordenamos los cortes del más reciente al más antiguo
    const sortedCutoffs = cutoffs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const savedProfile = (settingsMap.get('profile') as Partial<BusinessProfile>) ?? {};
    // Si quedó el nombre de ejemplo anterior de una versión previa, pedimos dar de alta la empresa real
    const hadOldDemoName =
      savedProfile.name === 'Taller Nórdico Estudio' && savedProfile.isConfigured === undefined;

    const normalizedProfile: BusinessProfile = hadOldDemoName
      ? { ...DEFAULT_BUSINESS_PROFILE }
      : {
          ...DEFAULT_BUSINESS_PROFILE,
          ...savedProfile,
          isConfigured:
            savedProfile.isConfigured ??
            Boolean(savedProfile.name && savedProfile.name.trim().length > 0),
        };

    return {
      profile: normalizedProfile,
      balance: {
        ...EMPTY_BALANCE_SHEET,
        ...((settingsMap.get('balance') as Partial<BalanceSheet>) ?? {}),
      },
      transactions,
      kpiConfigs:
        Array.isArray(settingsMap.get('kpiConfigs')) &&
        (settingsMap.get('kpiConfigs') as KPIConfig[]).length > 0
          ? (settingsMap.get('kpiConfigs') as KPIConfig[])
          : DEFAULT_KPI_CONFIGS,
      scenarioParams: {
        ...DEFAULT_SCENARIO_PARAMS,
        ...((settingsMap.get('scenarioParams') as Partial<ScenarioParams>) ?? {}),
      },
      cutoffs: sortedCutoffs,
    };
  } catch (err) {
    db.close();
    throw err;
  }
}

/** Calcula estadísticas reales del almacenamiento local offline para mostrar en la vista de Cortes y BD */
export function computeLocalDBStats(
  transactions: Transaction[],
  cutoffs: FinancialCutoff[]
): LocalDatabaseStats {
  const approxBytes = new Blob([JSON.stringify({ transactions, cutoffs })]).size;
  return {
    engineName: 'IndexedDB Local (Offline)',
    dbName: DB_NAME,
    transactionsCount: transactions.length,
    cutoffsCount: cutoffs.length,
    estimatedSizeKB: Math.max(1, Math.round(approxBytes / 1024)),
    offlineReady: typeof window !== 'undefined' && 'indexedDB' in window,
  };
}
