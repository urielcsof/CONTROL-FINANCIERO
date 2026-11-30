/**
 * ============================================================================
 * ALTA DE EMPRESA Y CONFIGURACIÓN GENERAL
 * ============================================================================
 * Espacio dedicado y muy sencillo para que cualquier emprendedor dé de alta
 * su propia empresa (sin nombres inventados), configure su moneda, efectivo
 * inicial, datos fiscales opcionales para reportes PDF/Excel e instale el
 * programa directamente en su computadora.
 */

import React, { useEffect, useState } from 'react';
import { Building2, Check, Database } from 'lucide-react';
import { CURRENCY_OPTIONS } from '../data/initialData';
import { BalanceSheet, BusinessProfile, CurrencyCode } from '../types/finance';
import { PWAInstallButton } from './PWAInstallButton';

interface CompanySettingsViewProps {
  profile: BusinessProfile;
  balance: BalanceSheet;
  isFirstSetup?: boolean;
  onSaveCompany: (nextProfile: BusinessProfile, nextInitialCash?: number) => void;
  onLoadDemoData: () => void;
  onInstalledPC: () => void;
}

export const CompanySettingsView: React.FC<CompanySettingsViewProps> = ({
  profile,
  balance,
  isFirstSetup = false,
  onSaveCompany,
  onLoadDemoData,
  onInstalledPC,
}) => {
  const [name, setName] = useState(profile.name);
  const [legalName, setLegalName] = useState(profile.legalName ?? '');
  const [taxId, setTaxId] = useState(profile.taxId ?? '');
  const [industry, setIndustry] = useState(profile.industry);
  const [ownerName, setOwnerName] = useState(profile.ownerName);
  const [email, setEmail] = useState(profile.email ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [city, setCity] = useState(profile.city ?? '');
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [initialCash, setInitialCash] = useState<string>(String(balance.initialCash));
  const [error, setError] = useState('');

  useEffect(() => {
    setName(profile.name);
    setLegalName(profile.legalName ?? '');
    setTaxId(profile.taxId ?? '');
    setIndustry(profile.industry);
    setOwnerName(profile.ownerName);
    setEmail(profile.email ?? '');
    setPhone(profile.phone ?? '');
    setCity(profile.city ?? '');
    setCurrency(profile.currency);
    setInitialCash(String(balance.initialCash));
  }, [profile, balance.initialCash]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Escribe el nombre de tu empresa o emprendimiento para continuar.');
      return;
    }
    setError('');
    const parsedCash = Math.max(0, Number(initialCash) || 0);
    onSaveCompany(
      {
        name: name.trim(),
        legalName: legalName.trim() || undefined,
        taxId: taxId.trim() || undefined,
        industry: industry.trim() || 'Emprendimiento',
        ownerName: ownerName.trim() || 'Propietario',
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        city: city.trim() || undefined,
        currency,
        isConfigured: true,
      },
      parsedCash
    );
  };

  return (
    <div className="space-y-8">
      {/* Cabecera */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm text-slate-500">
            {isFirstSetup
              ? 'Paso inicial · Todo se guarda de forma privada en tu computadora'
              : 'Configuración general · Datos usados en tu panel y en reportes PDF y Excel'}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {isFirstSetup ? 'Da de alta tu empresa' : 'Mi Empresa y Configuración'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton variant="prominent" onInstalled={onInstalledPC} />
        </div>
      </div>

      {/* Formulario principal de Alta / Edición de Empresa */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div className="flex items-start gap-3 border-b border-slate-100 pb-5">
          <div className="rounded-lg bg-teal-50 p-2.5 text-teal-800">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Datos de tu negocio
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Solo necesitas el nombre de tu empresa y tu moneda para empezar. Los demás campos son opcionales y enriquecen tus reportes en PDF y Excel.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Nombre comercial (obligatorio) */}
          <div>
            <label htmlFor="co-name" className="block text-sm font-medium text-slate-800">
              Nombre de tu empresa o negocio *
            </label>
            <input
              id="co-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Café del Centro, Taller Rivera, Mi Tienda..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          {/* Giro / Actividad */}
          <div>
            <label htmlFor="co-industry" className="block text-sm font-medium text-slate-800">
              Giro o actividad principal
            </label>
            <input
              id="co-industry"
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="Ej. Cafetería, Servicios, Comercio, Consultoría..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          {/* Responsable */}
          <div>
            <label htmlFor="co-owner" className="block text-sm font-medium text-slate-800">
              Tu nombre (dueño o responsable)
            </label>
            <input
              id="co-owner"
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Ej. María López"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          {/* Moneda */}
          <div>
            <label htmlFor="co-currency" className="block text-sm font-medium text-slate-800">
              Moneda con la que operas
            </label>
            <select
              id="co-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Dinero inicial disponible en caja / banco */}
          <div>
            <label htmlFor="co-cash" className="block text-sm font-medium text-slate-800">
              Dinero inicial en caja / banco ({currency})
            </label>
            <input
              id="co-cash"
              type="number"
              min="0"
              step="any"
              value={initialCash}
              onChange={(e) => setInitialCash(e.target.value)}
              placeholder="0"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
            <p className="mt-1 text-xs text-slate-500">
              El efectivo con el que arrancas hoy. Puedes dejarlo en 0 o editarlo después.
            </p>
          </div>

          {/* Ciudad / Ubicación */}
          <div>
            <label htmlFor="co-city" className="block text-sm font-medium text-slate-800">
              Ciudad / País (opcional)
            </label>
            <input
              id="co-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ej. Ciudad de México, Monterrey, Bogotá..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
        </div>

        {/* Datos fiscales y contacto opcionales */}
        <div className="mt-8 border-t border-slate-100 pt-6">
          <h3 className="text-sm font-semibold text-slate-900">
            Datos fiscales y de contacto (opcionales para tus PDF)
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="co-legal" className="block text-xs font-medium text-slate-700">
                Razón social
              </label>
              <input
                id="co-legal"
                type="text"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="Opcional"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="co-taxid" className="block text-xs font-medium text-slate-700">
                RFC / NIT / RUC / NIF
              </label>
              <input
                id="co-taxid"
                type="text"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
                placeholder="Opcional"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="co-email" className="block text-xs font-medium text-slate-700">
                Correo electrónico
              </label>
              <input
                id="co-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@tuempresa.com"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="co-phone" className="block text-xs font-medium text-slate-700">
                Teléfono
              </label>
              <input
                id="co-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Opcional"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {error && (
          <p className="mt-4 text-sm font-medium text-rose-700" role="alert">
            {error}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
          {isFirstSetup ? (
            <button
              type="button"
              onClick={onLoadDemoData}
              className="text-sm font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900"
            >
              O cargar datos de ejemplo primero para probar el programa
            </button>
          ) : (
            <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Database className="h-3.5 w-3.5 text-teal-700" />
              Guardado automáticamente en la base de datos local de tu PC.
            </p>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
          >
            <Check className="h-4 w-4" />
            {isFirstSetup ? 'Dar de alta mi empresa y comenzar' : 'Guardar configuración'}
          </button>
        </div>
      </form>

      {/* Tarjeta clara sobre instalación en PC sin experiencia técnica */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Instalación fácil en tu computadora (funciona sin internet)
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Haz clic en <strong>Instalar en mi PC</strong> para crear un acceso directo en tu escritorio y abrir el programa en su propia ventana sin navegador ni internet. Si descargaste la carpeta en Windows, solo da doble clic en{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-900">
                INICIAR_EN_WINDOWS.bat
              </code>
              .
            </p>
          </div>
          <div className="shrink-0">
            <PWAInstallButton variant="prominent" onInstalled={onInstalledPC} />
          </div>
        </div>
      </section>
    </div>
  );
};
