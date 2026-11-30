/**
 * ============================================================================
 * BOTÓN DE INSTALACIÓN EN PC (1 CLIC) E INDICADOR OFFLINE
 * ============================================================================
 * Diseñado para personas sin experiencia técnica:
 * - Si Chrome/Edge permite instalación directa, el botón instala el programa
 *   en el escritorio y menú Inicio con un solo clic.
 * - Si ya está abierto como programa instalado en la PC, el botón se oculta.
 * - Si el navegador actual no dispara la instalación automática (ej. vista
 *   previa incrustada o Safari), muestra una guía visual muy simple en 3 pasos.
 */

import React, { useState } from 'react';
import { Download, MonitorDown, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'prominent';
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'sidebar',
  onInstalled,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showManualModal, setShowManualModal] = useState(false);

  // Si ya está ejecutándose como app instalada en la PC, no estorba
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted && onInstalled) onInstalled();
      return;
    }
    setShowManualModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          variant === 'prominent'
            ? 'inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap'
            : 'flex w-full items-center gap-2.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap'
        }
      >
        {variant === 'prominent' ? (
          <MonitorDown className="h-4 w-4 shrink-0" />
        ) : (
          <Download className="h-4 w-4 shrink-0" />
        )}
        <span>Instalar en mi PC</span>
      </button>

      {showManualModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="pwa-guide-title" className="text-base font-semibold text-slate-900">
                  Instalar el programa en tu computadora
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Una vez instalado funciona como programa propio en tu PC y sin internet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Cerrar instrucciones"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-700">
                <li>
                  <span className="font-semibold text-slate-900">1.</span> Toca el botón{' '}
                  <span className="font-semibold">Compartir</span> en Safari.
                </li>
                <li>
                  <span className="font-semibold text-slate-900">2.</span> Desliza hacia abajo y
                  toca <span className="font-semibold">Agregar a inicio</span>.
                </li>
              </ol>
            ) : (
              <div className="mt-4 space-y-4 text-sm text-slate-700">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs font-semibold text-slate-900">
                    Opción más fácil (en Chrome o Edge — sin descargar archivos):
                  </p>
                  <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
                    <li>
                      <strong>1.</strong> Abre esta página en una pestaña directa de{' '}
                      <strong>Google Chrome</strong> o <strong>Microsoft Edge</strong>.
                    </li>
                    <li>
                      <strong>2.</strong> Haz clic en el ícono de computadora con flecha{' '}
                      <strong>(Instalar)</strong> al extremo derecho de la barra de direcciones, o
                      en el menú <strong>⋮ → Guardar y compartir → Instalar página como app</strong>.
                    </li>
                    <li>
                      <strong>3.</strong> Listo: aparecerá el ícono en tu escritorio y funcionará
                      incluso cuando desconectes el internet.
                    </li>
                  </ol>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs font-semibold text-slate-900">
                    Si descargaste la carpeta del proyecto en tu PC:
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    Solo haz doble clic en el archivo{' '}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono text-slate-900 border border-slate-200">
                      INICIAR_EN_WINDOWS.bat
                    </code>{' '}
                    (en Windows) o{' '}
                    <code className="rounded bg-white px-1.5 py-0.5 font-mono text-slate-900 border border-slate-200">
                      INICIAR_EN_MAC_LINUX.sh
                    </code>{' '}
                    (en Mac/Linux) y el programa se abre solo.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

/** Banner discreto que solo aparece cuando la PC está trabajando sin internet */
export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-5 left-5 z-40 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900 shadow-md"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-700" />
      <span>Modo sin internet activo — Tus datos se guardan en esta PC.</span>
    </div>
  );
};
