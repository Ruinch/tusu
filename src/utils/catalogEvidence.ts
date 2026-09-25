import type { UniversityProgram } from '../types/index.js';

const COMPLETE_FIELDS = new Set(['requirements', 'tuition', 'livingCost', 'funding', 'deadline']);

export function hasSourceCheckedCatalogueRecord(university: UniversityProgram) {
  const evidence = university.catalogEvidence;
  const verifiedFields = new Set<string>(evidence?.verifiedFields ?? []);
  return evidence?.status === 'source_checked'
    && Number.isInteger(evidence.sourceCycle)
    && COMPLETE_FIELDS.size === verifiedFields.size
    && [...COMPLETE_FIELDS].every(field => verifiedFields.has(field));
}

export function isSourceCheckedForTargetCycle(university: UniversityProgram, targetYear: number) {
  return hasSourceCheckedCatalogueRecord(university)
    && university.catalogEvidence?.sourceCycle === targetYear;
}

export function catalogueSourceYear(university: UniversityProgram) {
  return Number.isInteger(university.catalogEvidence?.sourceCycle)
    ? university.catalogEvidence?.sourceCycle ?? null
    : null;
}
