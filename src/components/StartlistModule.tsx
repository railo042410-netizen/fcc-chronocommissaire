import React, { useState } from 'react';
import { 
  Rider, 
  RiderCategory, 
  LicenseStatus 
} from '../types/cycling';
import { storageService } from '../services/storageService';
import { 
  Users, 
  Search, 
  Filter, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Plus, 
  Download, 
  Upload, 
  ShieldAlert,
  ShieldCheck,
  FileCheck2,
  Calendar,
  X
} from 'lucide-react';

interface StartlistModuleProps {
  riders: Rider[];
  onRidersUpdated: () => void;
  highContrastMode: boolean;
}

export const StartlistModule: React.FC<StartlistModuleProps> = ({
  riders,
  onRidersUpdated,
  highContrastMode,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLicenseStatus, setSelectedLicenseStatus] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedRiderDetail, setSelectedRiderDetail] = useState<Rider | null>(null);

  // Form state for adding/editing a rider
  const [formBib, setFormBib] = useState<number>(riders.length > 0 ? Math.max(...riders.map((r) => r.bib)) + 1 : 1);
  const [formFirstName, setFormFirstName] = useState('');
  const [formLastName, setFormLastName] = useState('');
  const [formTeam, setFormTeam] = useState('');
  const [formTeamCode, setFormTeamCode] = useState('');
  const [formCategory, setFormCategory] = useState<RiderCategory>('Élite');
  const [formUciId, setFormUciId] = useState('');
  const [formFccLicense, setFormFccLicense] = useState('');
  const [formLicenseStatus, setFormLicenseStatus] = useState<LicenseStatus>('active');
  const [formInsurer, setFormInsurer] = useState('Seguros Sura Ciclismo Pro');
  const [formPolicy, setFormPolicy] = useState('SUR-2026-');
  const [formInsuranceValidUntil, setFormInsuranceValidUntil] = useState('2026-12-31');
  const [formInsuranceVerified, setFormInsuranceVerified] = useState(true);

  // Filtered riders
  const filteredRiders = riders.filter((rider) => {
    const matchesSearch =
      searchTerm === '' ||
      rider.bib.toString().includes(searchTerm) ||
      rider.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rider.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rider.team.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rider.uciId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = selectedCategory === 'all' || rider.category === selectedCategory;
    const matchesLicense = selectedLicenseStatus === 'all' || rider.licenseStatus === selectedLicenseStatus;

    return matchesSearch && matchesCategory && matchesLicense;
  });

  // Metric stats
  const totalRiders = riders.length;
  const activeLicenses = riders.filter((r) => r.licenseStatus === 'active').length;
  const expiredLicenses = riders.filter((r) => r.licenseStatus === 'expired').length;
  const verifiedInsurance = riders.filter((r) => r.medicalInsurance?.verified).length;

  const handleSaveRider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formFirstName || !formLastName || !formTeam) return;

    const newRider: Rider = {
      bib: Number(formBib),
      firstName: formFirstName.trim(),
      lastName: formLastName.trim(),
      team: formTeam.trim(),
      teamCode: formTeamCode.trim().toUpperCase() || formTeam.substring(0, 3).toUpperCase(),
      category: formCategory,
      uciId: formUciId.trim() || `100 ${Math.floor(10000000 + Math.random() * 90000000)}`,
      fccLicense: formFccLicense.trim() || `FCC-2026-${String(formBib).padStart(3, '0')}`,
      licenseStatus: formLicenseStatus,
      medicalInsurance: {
        policyNumber: formPolicy.trim(),
        insurer: formInsurer.trim(),
        validUntil: formInsuranceValidUntil,
        verified: formInsuranceVerified,
      },
      generalRank: Number(formBib),
      country: 'Colombia',
    };

    storageService.saveRider(newRider);
    onRidersUpdated();
    setShowAddModal(false);
    resetForm();
  };

  const resetForm = () => {
    setFormBib(riders.length > 0 ? Math.max(...riders.map((r) => r.bib)) + 1 : 1);
    setFormFirstName('');
    setFormLastName('');
    setFormTeam('');
    setFormTeamCode('');
    setFormCategory('Élite');
    setFormUciId('');
    setFormFccLicense('');
    setFormLicenseStatus('active');
  };

  const handleExportCSV = () => {
    const headers = 'Dorsal,Nombres,Apellidos,Equipo,Código,Categoría,UCI ID,Licencia FCC,Estado Licencia,Aseguradora,Póliza,Vigencia Seguro,Seguro Verificado\n';
    const rows = riders.map((r) => 
      `${r.bib},"${r.firstName}","${r.lastName}","${r.team}","${r.teamCode}","${r.category}","${r.uciId}","${r.fccLicense}","${r.licenseStatus}","${r.medicalInsurance.insurer}","${r.medicalInsurance.policyNumber}","${r.medicalInsurance.validUntil}",${r.medicalInsurance.verified}`
    ).join('\n');
    
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FCC_Startlist_Oficial_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const jsonStr = JSON.stringify(riders, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FCC_Startlist_Data_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Module Header & Summary Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#1E2536]">
        <div>
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-rose-500" />
            Inscripciones & Verificación de Licencias
          </h2>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">
            Colegio Nacional de Comisarios · Startlist Oficial y Validación Técnica de Seguro Médico Obligatorio
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Nuevo Corredor
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141A28] hover:bg-[#1C253B] border border-[#232D42] text-slate-300 text-xs font-medium transition"
            title="Exportar Startlist oficial en formato CSV"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            CSV
          </button>

          <button
            onClick={handleExportJSON}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#141A28] hover:bg-[#1C253B] border border-[#232D42] text-slate-300 text-xs font-medium transition"
            title="Exportar respaldo JSON para portapapeles o sincronización"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            JSON
          </button>
        </div>
      </div>

      {/* Metric Cards Banner */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-[#101420] border border-[#1E2538]">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Inscritos Totales</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-extrabold text-white font-mono-numbers">{totalRiders}</span>
            <span className="text-xs text-slate-400">corredores</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#101420] border border-[#1E2538]">
          <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider block">Licencias Activas</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-extrabold text-emerald-400 font-mono-numbers">{activeLicenses}</span>
            <span className="text-xs text-slate-400">habilitados</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#101420] border border-[#1E2538]">
          <span className="text-[11px] font-semibold text-rose-400 uppercase tracking-wider block">Licencias Observadas</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-extrabold text-rose-400 font-mono-numbers">{expiredLicenses}</span>
            <span className="text-xs text-rose-300/80">requieren trámite</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#101420] border border-[#1E2538]">
          <span className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider block">Póliza Médica Validada</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-extrabold text-blue-400 font-mono-numbers">{verifiedInsurance}</span>
            <span className="text-xs text-slate-400">de {totalRiders}</span>
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-[#0E121D] p-3 rounded-xl border border-[#1B2234]">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por dorsal, corredor, equipo o código UCI..."
            className="w-full bg-[#141A28] border border-[#232D42] text-white pl-9 pr-4 py-2 rounded-lg text-xs md:text-sm placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Category Filter */}
          <div className="flex items-center gap-1.5 bg-[#141A28] border border-[#232D42] rounded-lg px-2.5 py-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#141A28]">Todas las categorías</option>
              <option value="Élite" className="bg-[#141A28]">Élite</option>
              <option value="Sub-23" className="bg-[#141A28]">Sub-23</option>
              <option value="Junior" className="bg-[#141A28]">Junior</option>
              <option value="Damas" className="bg-[#141A28]">Damas</option>
            </select>
          </div>

          {/* License Status Filter */}
          <div className="flex items-center gap-1.5 bg-[#141A28] border border-[#232D42] rounded-lg px-2.5 py-1.5">
            <select
              value={selectedLicenseStatus}
              onChange={(e) => setSelectedLicenseStatus(e.target.value)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="all" className="bg-[#141A28]">Todos los estados</option>
              <option value="active" className="bg-[#141A28]">Licencia Activa</option>
              <option value="expired" className="bg-[#141A28]">Licencia Vencida</option>
              <option value="pending" className="bg-[#141A28]">En Trámite</option>
            </select>
          </div>
        </div>
      </div>

      {/* Startlist Table */}
      <div className="rounded-xl border border-[#1E2538] overflow-hidden bg-[#0D111A]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs md:text-sm">
            <thead className="bg-[#121724] text-slate-400 border-b border-[#1E2538] uppercase font-mono text-[11px] tracking-wider">
              <tr>
                <th className="py-3 px-3.5 text-center w-16">Dorsal</th>
                <th className="py-3 px-4">Corredor</th>
                <th className="py-3 px-4">Equipo / Código</th>
                <th className="py-3 px-3">Categoría</th>
                <th className="py-3 px-3">Código UCI ID</th>
                <th className="py-3 px-3">Licencia FCC</th>
                <th className="py-3 px-3">Seguro Médico</th>
                <th className="py-3 px-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A2133]">
              {filteredRiders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No se encontraron corredores con los criterios de búsqueda.
                  </td>
                </tr>
              ) : (
                filteredRiders.map((rider) => {
                  const isLicenseActive = rider.licenseStatus === 'active';
                  const isInsuranceOk = rider.medicalInsurance?.verified;

                  return (
                    <tr 
                      key={rider.bib} 
                      className="hover:bg-[#131926] transition-colors cursor-pointer"
                      onClick={() => setSelectedRiderDetail(rider)}
                    >
                      {/* Dorsal */}
                      <td className="py-3 px-3.5 text-center">
                        <span className="inline-flex items-center justify-center min-w-[32px] h-7 px-1.5 rounded bg-rose-600/20 border border-rose-500/40 text-rose-300 font-extrabold font-mono text-sm">
                          {rider.bib}
                        </span>
                      </td>

                      {/* Corredor */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-white tracking-tight">
                          {rider.lastName.toUpperCase()}, {rider.firstName}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                          <span>{rider.country}</span>
                          <span>·</span>
                          <span className="font-mono">Puesto Previo GC: #{rider.generalRank || rider.bib}</span>
                        </div>
                      </td>

                      {/* Equipo */}
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-200">{rider.team}</div>
                        <span className="font-mono text-[10px] text-slate-400 px-1 py-0.2 bg-[#1A2234] rounded">
                          {rider.teamCode}
                        </span>
                      </td>

                      {/* Categoría */}
                      <td className="py-3 px-3">
                        <span className="text-slate-300 font-medium">
                          {rider.category}
                        </span>
                      </td>

                      {/* UCI ID */}
                      <td className="py-3 px-3 font-mono text-xs text-slate-300 tracking-wider">
                        {rider.uciId}
                      </td>

                      {/* Licencia FCC */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          {isLicenseActive ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : rider.licenseStatus === 'pending' ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          )}
                          <span className={`text-xs font-semibold ${
                            isLicenseActive ? 'text-emerald-300' : rider.licenseStatus === 'pending' ? 'text-amber-300' : 'text-rose-300'
                          }`}>
                            {isLicenseActive ? 'ACTIVA' : rider.licenseStatus === 'pending' ? 'TRÁMITE' : 'VENCIDA'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                          {rider.fccLicense}
                        </span>
                      </td>

                      {/* Seguro Médico */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          {isInsuranceOk ? (
                            <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          ) : (
                            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          )}
                          <span className={`text-xs ${isInsuranceOk ? 'text-blue-300' : 'text-amber-300 font-medium'}`}>
                            {isInsuranceOk ? 'Validado' : 'Observación'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block truncate max-w-[130px]" title={rider.medicalInsurance.insurer}>
                          {rider.medicalInsurance.insurer}
                        </span>
                      </td>

                      {/* Acciones */}
                      <td className="py-3 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => setSelectedRiderDetail(rider)}
                          className="px-2.5 py-1 text-xs rounded bg-[#171E2F] hover:bg-[#20293F] text-slate-300 border border-[#27334D] transition"
                        >
                          Ficha
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Agregar Nuevo Corredor */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0F1420] border border-[#242D42] rounded-2xl p-6 shadow-2xl relative text-left my-8">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-1">
              <Plus className="w-5 h-5 text-rose-500" />
              Inscripción Técnica de Corredor
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Registro para Startlist de la Federación Colombiana de Ciclismo
            </p>

            <form onSubmit={handleSaveRider} className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Dorsal *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={999}
                    value={formBib}
                    onChange={(e) => setFormBib(Number(e.target.value))}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono text-sm focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Nombres *</label>
                  <input
                    type="text"
                    required
                    value={formFirstName}
                    onChange={(e) => setFormFirstName(e.target.value)}
                    placeholder="Ej. Egan Arley"
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Apellidos *</label>
                  <input
                    type="text"
                    required
                    value={formLastName}
                    onChange={(e) => setFormLastName(e.target.value)}
                    placeholder="Ej. Bernal Gómez"
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Equipo *</label>
                  <input
                    type="text"
                    required
                    value={formTeam}
                    onChange={(e) => setFormTeam(e.target.value)}
                    placeholder="Ej. Team Medellín-EPM"
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Sigla Código (3 letras)</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={formTeamCode}
                    onChange={(e) => setFormTeamCode(e.target.value)}
                    placeholder="Ej. MED"
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg uppercase font-mono focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Categoría</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as RiderCategory)}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg focus:border-rose-500"
                  >
                    <option value="Élite">Élite</option>
                    <option value="Sub-23">Sub-23</option>
                    <option value="Junior">Junior</option>
                    <option value="Damas">Damas</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Estado de Licencia FCC</label>
                  <select
                    value={formLicenseStatus}
                    onChange={(e) => setFormLicenseStatus(e.target.value as LicenseStatus)}
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg focus:border-rose-500"
                  >
                    <option value="active">Activa / Verificada</option>
                    <option value="pending">En Trámite de Registro</option>
                    <option value="expired">Vencida / No autorizada</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Código UCI ID (11 dígitos)</label>
                  <input
                    type="text"
                    value={formUciId}
                    onChange={(e) => setFormUciId(e.target.value)}
                    placeholder="100 000 000 00"
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">No. Licencia Federación</label>
                  <input
                    type="text"
                    value={formFccLicense}
                    onChange={(e) => setFormFccLicense(e.target.value)}
                    placeholder="FCC-2026-XXX"
                    className="w-full bg-[#161C2C] border border-[#263148] text-white p-2 rounded-lg font-mono focus:border-rose-500"
                  />
                </div>
              </div>

              {/* Seguro Médico */}
              <div className="p-3 bg-[#131825] border border-[#20293D] rounded-xl space-y-2">
                <span className="text-[11px] font-bold uppercase text-blue-400 block tracking-wider">
                  Póliza de Seguro Médico y Accidentes Personales
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 text-[10px]">Aseguradora</label>
                    <input
                      type="text"
                      value={formInsurer}
                      onChange={(e) => setFormInsurer(e.target.value)}
                      className="w-full bg-[#182030] border border-[#26334A] text-white p-1.5 rounded text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 text-[10px]">No. Póliza</label>
                    <input
                      type="text"
                      value={formPolicy}
                      onChange={(e) => setFormPolicy(e.target.value)}
                      className="w-full bg-[#182030] border border-[#26334A] text-white p-1.5 rounded text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="insVerified"
                      checked={formInsuranceVerified}
                      onChange={(e) => setFormInsuranceVerified(e.target.checked)}
                      className="rounded accent-rose-600"
                    />
                    <label htmlFor="insVerified" className="text-slate-300 text-xs">
                      Póliza física validada en reunión de directores
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#232D42]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg bg-[#171E2F] text-slate-300 hover:bg-[#20293F] transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold transition"
                >
                  Registrar Corredor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Ficha Detallada de Corredor */}
      {selectedRiderDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0F1422] border border-[#263148] rounded-2xl p-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedRiderDetail(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start gap-3 mb-4">
              <span className="w-12 h-12 rounded-xl bg-rose-600/20 border border-rose-500/50 text-rose-300 font-extrabold font-mono text-xl flex items-center justify-center shrink-0">
                {selectedRiderDetail.bib}
              </span>
              <div>
                <h3 className="text-lg font-bold text-white leading-tight">
                  {selectedRiderDetail.firstName} {selectedRiderDetail.lastName}
                </h3>
                <p className="text-xs text-rose-400 font-medium">
                  {selectedRiderDetail.team} ({selectedRiderDetail.teamCode})
                </p>
                <span className="text-[11px] text-slate-400">
                  Categoría: {selectedRiderDetail.category} · {selectedRiderDetail.country}
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs border-t border-b border-[#212A3E] py-4 my-2">
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-400">Código UCI ID:</span>
                <span className="font-mono text-white tracking-wider">{selectedRiderDetail.uciId}</span>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="text-slate-400">Licencia Federación:</span>
                <span className="font-mono text-slate-200">{selectedRiderDetail.fccLicense}</span>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="text-slate-400">Estado de Licencia:</span>
                <span className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                  selectedRiderDetail.licenseStatus === 'active' 
                    ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-950/60 text-rose-300 border border-rose-500/30'
                }`}>
                  {selectedRiderDetail.licenseStatus.toUpperCase()}
                </span>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="text-slate-400">Aseguradora Médica:</span>
                <span className="text-white text-right font-medium">{selectedRiderDetail.medicalInsurance?.insurer}</span>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="text-slate-400">Póliza de Cobertura:</span>
                <span className="font-mono text-slate-300">{selectedRiderDetail.medicalInsurance?.policyNumber}</span>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="text-slate-400">Vigencia Póliza:</span>
                <span className="font-mono text-slate-300">{selectedRiderDetail.medicalInsurance?.validUntil}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSelectedRiderDetail(null)}
                className="w-full py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-semibold text-xs transition"
              >
                Cerrar Ficha
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
