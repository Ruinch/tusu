import React from 'react';
import { useApp } from '../../context/AppContext';
import { getDeadlineForTargetYear } from '../../utils/admissionCycle';
import { evaluateAdmissionDataTrust } from '../../utils/admissionDataRegistry';
import { useLanguage } from '../../context/LanguageContext';
import { formatDate, getLocalizedUniversityData } from '../../i18n/localizedData';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { useAdmissionRegistry } from '../../context/AdmissionRegistryContext';
import { readAdmissionFieldObject, readAdmissionNumber, readAdmissionString } from '../../lib/admissionRegistry';
import { AdmissionDataReportForm } from '../admission/AdmissionDataReportForm';
import {
  X,
  ExternalLink,
  Check,
  ShieldCheck,
  CircleAlert,
  FileText,
  Building2
} from 'lucide-react';

export const UniversityDetailModal: React.FC = () => {
  const { language } = useLanguage();
  const { getRecord } = useAdmissionRegistry();
  const copy = language === 'kk' ? {
    closeLabel: 'Университет мәліметтерін жабу', programmeInfo: 'Бағдарлама деректері ресми дереккөзбен тексерілді', strengths: 'Бағдарлама туралы:', funding: 'Қаржыландыру', thresholds: 'Қабылдау шектері:', minGpa: 'Мин. GPA', admissions: 'Қабылдау мерзімі:', targetCycle: 'Мақсатты цикл:', career: 'Мансап бағыты:', official: 'Ресми сайт', reportIssue: 'Қате ақпаратты хабарлау', explore: 'TYSU Atlas-та зерттеу', essay: 'Эссе дайындау', close: 'Жабу', full: 'Толық қаржыландыру', partial: 'Ішінара қаржыландыру', competitive: 'Конкурстық қаржыландыру',
  } : language === 'en' ? {
    closeLabel: 'Close university details', programmeInfo: 'Programme data checked against an official source', strengths: 'About the programme:', funding: 'Funding', thresholds: 'Entry thresholds:', minGpa: 'Min. GPA', admissions: 'Admission deadline:', targetCycle: 'Target cycle:', career: 'Career direction:', official: 'Official website', reportIssue: 'Report incorrect information', explore: 'Explore in TYSU Atlas', essay: 'Draft an essay', close: 'Close', full: 'Full funding', partial: 'Partial funding', competitive: 'Competitive funding',
  } : {
    closeLabel: 'Закрыть детали университета', programmeInfo: 'Данные программы проверены по официальному источнику', strengths: 'О программе:', funding: 'Финансирование', thresholds: 'Входные пороги:', minGpa: 'Мин. GPA', admissions: 'Сроки приёма:', targetCycle: 'Целевой цикл:', career: 'Карьерный вектор:', official: 'Официальный сайт', reportIssue: 'Сообщить о неточности', explore: 'Исследовать в TYSU Atlas', essay: 'Составить эссе', close: 'Закрыть', full: 'Полное финансирование', partial: 'Частичное финансирование', competitive: 'Конкурсное финансирование',
  };
  const {
    selectedUniForDetail,
    setSelectedUniForDetail,
    setIsEssayModalOpen,
    setCampusExplorerOpen,
    profile
  } = useApp();

  useModalAccessibility(Boolean(selectedUniForDetail), () => setSelectedUniForDetail(null));

  if (!selectedUniForDetail) return null;

  const uni = selectedUniForDetail;
  const localizedUniversity = getLocalizedUniversityData(uni, language);
  const admissionRecord = getRecord(uni.id, profile.targetYear);
  const admissionTrust = admissionRecord
    ? evaluateAdmissionDataTrust(admissionRecord, profile.targetYear)
    : null;
  const sourceCheckedForTargetCycle = admissionTrust?.canPresentAsConfirmed ?? false;
  const evidenceCopy = language === 'kk' ? {
    planning: 'Жоспарлық жазба - осы цикл үшін қайта тексеріңіз',
    verify: 'Ағымдағы бағдарлама бетінен тексеріңіз',
    noNumbers: 'Бұл цикл үшін расталған сандық дерек жоқ',
    neverChecked: 'Күні көрсетілген тексеру жоқ',
    lastChecked: 'Соңғы тексеру',
  } : language === 'en' ? {
    planning: 'Planning record - recheck for this cycle',
    verify: 'Verify on the current programme page',
    noNumbers: 'No source-checked numeric data for this cycle',
    neverChecked: 'No dated verification yet',
    lastChecked: 'Last checked',
  } : {
    planning: 'Планировочная запись - перепроверьте для этого цикла',
    verify: 'Проверьте на актуальной странице программы',
    noNumbers: 'Нет проверенных числовых данных для этого цикла',
    neverChecked: 'Нет датированной проверки',
    lastChecked: 'Последняя проверка',
  };
  const sourceUrl = admissionRecord?.source.url ?? uni.officialSourceUrl;
  const lastChecked = admissionTrust?.lastCheckedAt
    ? new Intl.DateTimeFormat(language === 'ru' ? 'ru-RU' : language === 'kk' ? 'kk-KZ' : 'en-GB', { dateStyle: 'medium' }).format(new Date(admissionTrust.lastCheckedAt))
    : null;
  const sourceDeadline = admissionRecord
    ? readAdmissionString(admissionRecord, 'deadlines', 'applicationDeadline')
    : null;
  const sourceDeadlineLabel = admissionRecord
    ? readAdmissionString(admissionRecord, 'deadlines', 'label')
    : null;
  const deadlineData = sourceDeadline
    ? getDeadlineForTargetYear(sourceDeadline, sourceDeadlineLabel ?? sourceDeadline, profile.targetYear)
    : null;
  const deadline = sourceCheckedForTargetCycle && deadlineData
    ? sourceDeadlineLabel ?? formatDate(deadlineData.date, language)
    : evidenceCopy.verify;
  const thresholds = admissionRecord && sourceCheckedForTargetCycle ? [
    { label: copy.minGpa, value: readAdmissionNumber(admissionRecord, 'admission_requirements', 'minGpa') },
    { label: 'IELTS', value: readAdmissionNumber(admissionRecord, 'language_requirements', 'minIelts') },
    { label: 'SAT', value: readAdmissionNumber(admissionRecord, 'admission_requirements', 'minSat') },
    { label: language === 'en' ? 'UNT' : language === 'kk' ? 'ҰБТ' : 'ЕНТ', value: readAdmissionNumber(admissionRecord, 'admission_requirements', 'minEnt') },
  ].filter((item): item is { label: string; value: number } => item.value !== null) : [];
  const scholarship = admissionRecord && sourceCheckedForTargetCycle
    ? readAdmissionFieldObject(admissionRecord, 'scholarships')
    : null;
  const scholarshipName = typeof scholarship?.name === 'string' ? scholarship.name : null;
  const scholarshipDetails = typeof scholarship?.details === 'string' ? scholarship.details : null;
  const strengths = sourceCheckedForTargetCycle && language === 'ru'
    ? uni.keyStrengths
    : [evidenceCopy.planning, localizedUniversity.careerProspects];

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="university-detail-title" className="tool-modal university-detail-modal mobile-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm " onMouseDown={event => { if (event.target === event.currentTarget) setSelectedUniForDetail(null); }}>
      <div className="mobile-modal-panel mobile-modal-panel--fullscreen bg-zinc-900 border border-zinc-700 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 flex shrink-0 items-start justify-between gap-3 bg-zinc-950/70">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 id="university-detail-title" className="break-words text-lg font-semibold text-white">{uni.name}</h3>
              <span className="text-xs text-zinc-400">({uni.nativeName})</span>
            </div>
            <div className="text-xs font-semibold text-zinc-300 mt-0.5">{localizedUniversity.programName}</div>
            <div className="text-xs font-sans text-zinc-500 mt-1">
              {localizedUniversity.city}, {localizedUniversity.countryName} • {sourceCheckedForTargetCycle ? copy.programmeInfo : evidenceCopy.planning}
            </div>
          </div>

          <button
            onClick={() => setSelectedUniForDetail(null)}
            aria-label={copy.closeLabel}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="mobile-modal-scroll min-h-0 p-5 overflow-y-auto overscroll-contain space-y-4 text-sm text-zinc-300">
          {/* Key Strengths */}
          <div className="space-y-2">
            <div className="font-sans text-xs normal-case tracking-normal text-zinc-400 font-semibold">
              {copy.strengths}
            </div>
            <div className="space-y-2">
              {strengths.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-xl bg-zinc-950/70 border border-zinc-800/80 text-zinc-300 leading-relaxed"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Scholarship & Funding */}
          {sourceCheckedForTargetCycle && (scholarshipName || scholarshipDetails) ? (
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1">
              <div className="font-sans text-xs normal-case tracking-normal text-zinc-400 font-semibold">
                {copy.funding}{scholarshipName ? `: ${scholarshipName}` : ''}
              </div>
              {scholarshipDetails && <p className="text-zinc-300 leading-relaxed">{scholarshipDetails}</p>}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300">{evidenceCopy.noNumbers}</div>
          )}

          {/* Requirements & Deadlines */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-1 font-sans text-xs">
              <div className="text-zinc-400 font-semibold normal-case text-xs">{copy.thresholds}</div>
              {thresholds.length > 0 ? thresholds.map(item => (
                <div key={item.label} className="text-zinc-200">• {item.label}: {item.value}+</div>
              )) : <div className="text-zinc-300">{evidenceCopy.noNumbers}</div>}
            </div>

            <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-1">
              <div className="text-xs font-sans font-semibold normal-case text-zinc-400">{copy.admissions}</div>
              <div className="font-semibold text-zinc-200">{deadline}</div>
              <div className="text-xs text-zinc-400 mt-1">
                {copy.targetCycle} {profile.targetYear}
              </div>
            </div>
          </div>

          {/* Career */}
          <div className="p-4 rounded-xl bg-zinc-950/60 border border-zinc-800 space-y-1">
            <div className="text-xs font-sans font-semibold normal-case text-zinc-400">{copy.career}</div>
            <p className="text-zinc-300 leading-relaxed">{localizedUniversity.careerProspects}</p>
            <div className="pt-2 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 text-xs font-sans text-zinc-400">
              <div className="flex items-center gap-1">
                {sourceCheckedForTargetCycle
                  ? <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  : <CircleAlert className="w-3 h-3 text-amber-400" />}
                <span>{lastChecked ? `${evidenceCopy.lastChecked}: ${lastChecked}` : evidenceCopy.neverChecked}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <a href={sourceUrl} target="_blank" rel="noreferrer" className="text-zinc-300 hover:text-white underline flex min-h-11 items-center gap-1 sm:min-h-0">
                  <span>{copy.official}</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
                {admissionRecord && (
                  <AdmissionDataReportForm
                    key={admissionRecord.id}
                    language={language}
                    record={admissionRecord}
                    institutionName={uni.name}
                    programmeName={admissionRecord.programmeName || localizedUniversity.programName}
                    triggerLabel={copy.reportIssue}
                    triggerClassName="flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 text-amber-300 underline transition-colors hover:text-amber-200 sm:min-h-0"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950/80 flex shrink-0 flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="grid gap-2 sm:flex sm:flex-wrap">
            <button
              onClick={() => {
                setSelectedUniForDetail(null);
                setCampusExplorerOpen(true, { name: uni.name, city: uni.city, country: localizedUniversity.countryName });
              }}
              className="px-4 py-2 rounded-xl bg-emerald-950/30 hover:bg-emerald-950/60 text-emerald-300 text-xs font-medium border border-emerald-900/80 flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>{copy.explore}</span>
            </button>
            <button
              onClick={() => {
                setIsEssayModalOpen(true);
                window.setTimeout(() => setSelectedUniForDetail(null), 0);
              }}
              className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-medium border border-zinc-700 flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{copy.essay}</span>
            </button>
          </div>

          <button
            onClick={() => setSelectedUniForDetail(null)}
            className="w-full px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium cursor-pointer sm:w-auto"
          >
            {copy.close}
          </button>
        </div>
      </div>
    </div>
  );
};
