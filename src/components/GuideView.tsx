/**
 * ============================================================================
 * GUÍA RÁPIDA, INSTALACIÓN FÁCIL EN PC Y RESPALDOS LOCALES
 * ============================================================================
 * Redactada en lenguaje 100% claro para personas sin experiencia técnica:
 * - Instalación en 1 clic con el botón "Instalar en mi PC" (PWA sin internet)
 * - Ejecución con doble clic usando INICIAR_EN_WINDOWS.bat / INICIAR_EN_MAC_LINUX.sh
 * - Respaldo y restauración local de toda la base de datos IndexedDB en JSON
 */

import React, { useRef } from 'react';
import { Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface GuideViewProps {
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
  onInstalledPC: () => void;
}

export const GuideView: React.FC<GuideViewProps> = ({
  onExportBackup,
  onImportBackup,
  onLoadSampleData,
  onClearAllData,
  onInstalledPC,
}) => {
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackup(file);
    }
    if (backupInputRef.current) backupInputRef.current.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Cabecera */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            Manual sin tecnicismos · Funciona 100% en tu PC sin conexión a internet
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Cómo Instalar y Usar el Programa en tu PC
          </h1>
        </div>
        <PWAInstallButton variant="prominent" onInstalled={onInstalledPC} />
      </div>

      {/* Instalación pensada para personas sin experiencia */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Instalación súper fácil en tu computadora (2 opciones)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Elige la forma que te resulte más cómoda. En ambos casos tus datos quedan guardados únicamente en tu PC y puedes trabajar sin internet.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Opción 1 (La más fácil — 1 clic, sin descargas técnicas)
            </h3>
            <ol className="mt-2.5 space-y-2 text-sm leading-relaxed text-slate-600">
              <li>
                <strong className="text-slate-900">1.</strong> Presiona el botón negro{' '}
                <strong className="text-slate-900">"Instalar en mi PC"</strong> que aparece arriba o en el menú izquierdo.
              </li>
              <li>
                <strong className="text-slate-900">2.</strong> Confirma dando clic en{' '}
                <strong className="text-slate-900">Instalar</strong>.
              </li>
              <li>
                <strong className="text-slate-900">3.</strong> Se creará el ícono en tu escritorio y menú Inicio. A partir de ese momento se abre en su propia ventana y{' '}
                <strong className="text-slate-900">funciona aunque desconectes el internet</strong>.
              </li>
            </ol>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Opción 2 (Carpeta local en tu PC con doble clic)
            </h3>
            <ol className="mt-2.5 space-y-2 text-sm leading-relaxed text-slate-600">
              <li>
                <strong className="text-slate-900">1.</strong> Descarga y descomprime la carpeta del proyecto en tu computadora (por ejemplo en Documentos).
              </li>
              <li>
                <strong className="text-slate-900">2.</strong> Si es tu primera vez, instala Node.js desde{' '}
                <span className="font-mono text-xs text-slate-800">nodejs.org</span> (botón verde LTS, siguiente → siguiente → finalizar).
              </li>
              <li>
                <strong className="text-slate-900">3.</strong> Da <strong className="text-slate-900">doble clic</strong> en{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900 border border-slate-200">
                  INICIAR_EN_WINDOWS.bat
                </code>{' '}
                (o{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-slate-900 border border-slate-200">
                  INICIAR_EN_MAC_LINUX.sh
                </code>{' '}
                en Mac/Linux). El programa se prepara y abre solo sin escribir comandos.
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* Guía de uso diario en 4 pasos */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Cómo llevar tus finanzas paso a paso
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          {[
            {
              num: '01',
              title: 'Da de alta tu empresa en "Mi Empresa"',
              body: 'Registra el nombre de tu negocio, moneda y efectivo inicial. Todos los reportes PDF y Excel saldrán personalizados con los datos de tu empresa.',
            },
            {
              num: '02',
              title: 'Anota cada entrada y salida en "Movimientos"',
              body: 'Separa tus salidas en Costo de Ventas (lo que te cuesta producir o comprar lo que vendes) y Gastos Operativos (renta, sueldos, luz, publicidad). El sistema calcula los márgenes por ti.',
            },
            {
              num: '03',
              title: 'Haz cortes mensuales, trimestrales o anuales',
              body: 'En "Cortes y BD" congela cierres mensuales, bimestrales, trimestrales, semestrales o anuales. Si necesitas iniciar de cero, usa "Poner todo en ceros": antes de borrar, guarda un corte automático.',
            },
            {
              num: '04',
              title: 'Simula escenarios y descarga tus reportes',
              body: 'Mueve los controles deslizables del Simulador para ver qué pasa si subes precios o bajas costos, y exporta tus informes en PDF o Excel (.xlsx) con un clic.',
            },
          ].map((step) => (
            <div key={step.num} className="border-t border-slate-100 pt-4">
              <p className="font-mono text-xs font-semibold text-teal-800">{step.num}.</p>
              <h3 className="mt-1 text-base font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Gestión de Respaldos Locales y Datos */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Base de datos local offline (IndexedDB) y copias de seguridad
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Puedes descargar una copia de toda tu base de datos (empresa, movimientos, balance y cortes guardados) en un archivo JSON para guardarlo en una memoria USB o pasar tus datos a otra PC.
        </p>

        <input
          ref={backupInputRef}
          type="file"
          accept=".json"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Descargar respaldo BD (.json)
          </button>

          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            Restaurar respaldo (.json)
          </button>

          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            Cargar datos de ejemplo
          </button>

          <button
            type="button"
            onClick={onClearAllData}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-800 transition-colors hover:bg-rose-100 whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            Poner todo en ceros (genera corte automático)
          </button>
        </div>
      </section>
    </div>
  );
};
