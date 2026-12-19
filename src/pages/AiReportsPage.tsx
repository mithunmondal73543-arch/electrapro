import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileBarChart2,
  FileText,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleRouteId } from '../types/index.ts';
import {
  getLanguageMetadata,
  SUPPORTED_LANGUAGES,
  type SupportedLanguageCode,
} from '../i18n/languages.ts';
import {
  generateMaintenanceReport,
  type GeneratedAiReportResponse,
} from '../services/aiReportService.ts';
import { EmptyState, ErrorState } from '../components/StatePrimitives.tsx';
import { formatFullDate } from '../utils/formatters.ts';

interface AiReportsPageProps {
  onNavigate: (route: ModuleRouteId) => void;
}

export function AiReportsPage({ onNavigate }: AiReportsPageProps) {
  const { t, i18n } = useTranslation();
  const activeUiLang = getLanguageMetadata(i18n.language);

  const [reportLanguage, setReportLanguage] = useState<SupportedLanguageCode>(
    activeUiLang.code
  );
  const [assetCode, setAssetCode] = useState('SWG-M4-01');
  const [equipmentName, setEquipmentName] = useState('ABB UniGear ZS1 13.8kV Switchgear');
  const [specifications, setSpecifications] = useState('13.8 kV, 1250 A, 3-Phase 50 Hz');
  const [measurements, setMeasurements] = useState(
    'Phase B termination: 68.4 °C (ambient 28.0 °C), Load: 840 A'
  );
  const [observations, setObservations] = useState(
    'Elevated temperature noted on Phase B busbar bolted joint during thermographic inspection. No visible arc tracking; enclosure seals intact.'
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<GeneratedAiReportResponse | null>(null);

  // Editable report draft fields
  const [editableTitle, setEditableTitle] = useState('');
  const [editableSummary, setEditableSummary] = useState('');
  const [editableFindings, setEditableFindings] = useState('');
  const [editableRecommendations, setEditableRecommendations] = useState('');

  // Mandatory technician verification before approval
  const [technicianName, setTechnicianName] = useState('');
  const [verifiedChecked, setVerifiedChecked] = useState(false);
  const [approvedAt, setApprovedAt] = useState<string | null>(null);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedAsset = assetCode.trim();
    const trimmedName = equipmentName.trim();
    const trimmedObs = observations.trim();
    if (!trimmedAsset || !trimmedName || !trimmedObs) {
      setError('Equipment ID, equipment name, and technician observations are required.');
      return;
    }

    setLoading(true);
    setError(null);
    setApprovedAt(null);
    setVerifiedChecked(false);

    try {
      const result = await generateMaintenanceReport({
        languageCode: reportLanguage,
        assetCode: trimmedAsset,
        equipmentName: trimmedName,
        specifications: specifications.trim(),
        measurements: measurements.trim(),
        observations: trimmedObs,
      });

      setReport(result);
      setEditableTitle(result.reportTitle);
      setEditableSummary(result.executiveSummary);
      setEditableFindings(result.technicalFindings);
      setEditableRecommendations(result.recommendations.join('\n'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate report.');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = () => {
    if (!technicianName.trim() || !verifiedChecked) return;
    setApprovedAt(new Date().toISOString());
  };

  const handlePrintPdf = () => {
    document.body.classList.add('printing-report');
    const cleanup = () => {
      document.body.classList.remove('printing-report');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 1000);
  };

  const reportLangMeta = getLanguageMetadata(report?.languageCode || reportLanguage);
  const canApprove = Boolean(report && technicianName.trim().length > 0 && verifiedChecked);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center no-print">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white dark:bg-[#1E3A8A]">
            <FileBarChart2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('aiReports.kicker')}
            </div>
            <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('aiReports.title')}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t('aiReports.subtitle')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          {t('nav.backToDashboard')}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Input Form */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A] xl:col-span-5 no-print">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {t('aiReports.formTitle')}
          </h2>

          <form onSubmit={(e) => void handleGenerate(e)} className="mt-4 space-y-4">
            {/* Report Output Language Selector */}
            <div>
              <label
                htmlFor="ai-report-language"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t('aiReports.reportLanguageLabel')}
              </label>
              <select
                id="ai-report-language"
                value={reportLanguage}
                onChange={(e) => setReportLanguage(e.target.value as SupportedLanguageCode)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-blue-500"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.englishName})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="asset-code-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t('aiReports.assetCodeLabel')}
                </label>
                <input
                  id="asset-code-input"
                  type="text"
                  dir="ltr"
                  required
                  value={assetCode}
                  onChange={(e) => setAssetCode(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="equipment-name-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t('aiReports.equipmentNameLabel')}
                </label>
                <input
                  id="equipment-name-input"
                  type="text"
                  required
                  value={equipmentName}
                  onChange={(e) => setEquipmentName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="specs-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t('aiReports.specificationsLabel')}
              </label>
              <input
                id="specs-input"
                type="text"
                dir="ltr"
                value={specifications}
                onChange={(e) => setSpecifications(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="measurements-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t('aiReports.measurementsLabel')}
              </label>
              <textarea
                id="measurements-input"
                rows={2}
                value={measurements}
                onChange={(e) => setMeasurements(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="observations-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                {t('aiReports.observationsLabel')}
              </label>
              <textarea
                id="observations-input"
                rows={4}
                required
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
              {t('aiReports.measurementGuardNotice')}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E3A8A] disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {loading ? t('aiReports.generatingBtn') : t('aiReports.generateBtn')}
            </button>
          </form>
        </section>

        {/* Right: Editable Report & Printable PDF Sheet */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F172A] xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 no-print">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {t('aiReports.editorTitle')}
              </h2>
            </div>

            {report && (
              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                {t('aiReports.exportPdfBtn')}
              </button>
            )}
          </div>

          {error && (
            <div className="mt-4 no-print">
              <ErrorState title={t('aiReports.errorTitle')} message={error} />
            </div>
          )}

          {!report && !loading && !error && (
            <div className="mt-6">
              <EmptyState
                title={t('aiReports.emptyReportTitle')}
                description={t('aiReports.emptyReportDesc')}
              />
            </div>
          )}

          {loading && (
            <div className="mt-6 space-y-4 animate-pulse">
              <div className="h-9 rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="h-24 rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="h-32 rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          )}

          {report && !loading && (
            <div
              dir={reportLangMeta.dir}
              lang={reportLangMeta.code}
              className="electrapro-print-sheet mt-5 space-y-5"
            >
              {/* Print header visible in PDF */}
              <div className="hidden print:flex items-center justify-between border-b border-slate-300 pb-4">
                <div>
                  <div className="font-display text-lg font-bold text-slate-900">ElectraPro</div>
                  <div className="text-xs text-slate-600">{reportLangMeta.nativeName}</div>
                </div>
                <div dir="ltr" className="font-mono text-xs text-slate-700">
                  {report.assetCode} · {report.equipmentName}
                </div>
              </div>

              {/* Verbatim Preserved Technical Metadata Bar */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/70">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-slate-700 dark:text-slate-300">
                  <span dir="ltr" className="font-semibold text-[#1E3A8A] dark:text-blue-400">
                    {report.assetCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span dir="ltr">{report.equipmentName}</span>
                  {report.specifications && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span dir="ltr">{report.specifications}</span>
                    </>
                  )}
                </div>
                {report.measurements && (
                  <div dir="ltr" className="mt-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {report.measurements}
                  </div>
                )}
              </div>

              {/* Editable Fields */}
              <div>
                <label
                  htmlFor="editable-report-title"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t('aiReports.reportTitleField')}
                </label>
                <input
                  id="editable-report-title"
                  type="text"
                  value={editableTitle}
                  onChange={(e) => {
                    setEditableTitle(e.target.value);
                    setApprovedAt(null);
                  }}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-display text-sm font-semibold text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="editable-report-summary"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t('aiReports.summaryField')}
                </label>
                <textarea
                  id="editable-report-summary"
                  rows={3}
                  value={editableSummary}
                  onChange={(e) => {
                    setEditableSummary(e.target.value);
                    setApprovedAt(null);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm leading-relaxed text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="editable-report-findings"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t('aiReports.findingsField')}
                </label>
                <textarea
                  id="editable-report-findings"
                  rows={4}
                  value={editableFindings}
                  onChange={(e) => {
                    setEditableFindings(e.target.value);
                    setApprovedAt(null);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm leading-relaxed text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="editable-report-recommendations"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  {t('aiReports.recommendationsField')}
                </label>
                <textarea
                  id="editable-report-recommendations"
                  rows={4}
                  value={editableRecommendations}
                  onChange={(e) => {
                    setEditableRecommendations(e.target.value);
                    setApprovedAt(null);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm leading-relaxed text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {/* Mandatory Technician Verification Gate */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                  <ShieldCheck className="h-4 w-4 text-[#1E3A8A] dark:text-blue-400" aria-hidden="true" />
                  <span>{t('aiReports.verificationBoxTitle')}</span>
                </div>

                <div className="mt-3 space-y-3">
                  <div>
                    <label
                      htmlFor="tech-verify-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t('aiReports.technicianNameLabel')}
                    </label>
                    <input
                      id="tech-verify-name"
                      type="text"
                      value={technicianName}
                      onChange={(e) => {
                        setTechnicianName(e.target.value);
                        setApprovedAt(null);
                      }}
                      placeholder={t('aiReports.technicianNamePlaceholder')}
                      className="mt-1.5 h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={verifiedChecked}
                      onChange={(e) => {
                        setVerifiedChecked(e.target.checked);
                        if (!e.target.checked) setApprovedAt(null);
                      }}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F172A] focus:ring-blue-700"
                    />
                    <span>{t('aiReports.verificationCheckbox')}</span>
                  </label>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      disabled={!canApprove}
                      onClick={handleApprove}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E3A8A] disabled:opacity-45 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors cursor-pointer no-print"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('aiReports.approveBtn')}
                    </button>

                    {approvedAt && (
                      <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {t('aiReports.verifiedAtText', {
                            name: technicianName.trim(),
                            date: formatFullDate(approvedAt, reportLangMeta.intlLocale),
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
