import { accountContent, type CareerTrack } from '../i18n/accountContent';
import {
  BIG_FIVE_DIMENSIONS,
  BIG_FIVE_ITEMS,
  RIASEC_DIMENSIONS,
  RIASEC_ITEMS,
  type BigFiveDimension,
  type RiasecDimension,
} from '../data/discoveryAssessments';
import type { BigFiveProfile, RiasecProfile } from './discoveryScoring';

export const DISCOVERY_CHANGED_EVENT = 'tysu-discovery-changed';

const MBTI_KEY = 'tysu_mbti_v1';
const CAREER_KEY = 'tysu_career_v1';
const LEGACY_MBTI_KEY = 'tusu_mbti_v1';
const LEGACY_CAREER_KEY = 'tusu_career_v1';
const CAREER_PROFILE_KEY = 'tysu_career_profile_v2';
const PERSONALITY_PROFILE_KEY = 'tysu_personality_profile_v4';
const RIASEC_PROFILE_KEY = 'tysu_riasec_profile_v4';
const LEGACY_PERSONALITY_PROFILE_KEY = 'tysu_personality_profile_v3';
const LEGACY_RIASEC_PROFILE_KEY = 'tysu_riasec_profile_v3';
const CAREER_TRACKS: CareerTrack[] = ['it', 'social', 'creative', 'finance', 'management'];
const isCareerTrack = (value: unknown): value is CareerTrack => typeof value === 'string' && CAREER_TRACKS.includes(value as CareerTrack);

export type CareerSignalProfile = {
  version: 2;
  primary: CareerTrack;
  secondary: CareerTrack;
  scores: Record<CareerTrack, number>;
  completedAt: string;
};

const readStoredValue = (key: string, legacyKey: string) => localStorage.getItem(key) ?? localStorage.getItem(legacyKey);

const isDimensionScores = <D extends string>(value: unknown, dimensions: D[]): value is Record<D, number> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
  && dimensions.every(dimension => {
    const score = (value as Record<string, unknown>)[dimension];
    return typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100;
  })
);

const isRanking = <D extends string>(value: unknown, dimensions: D[]): value is D[] => (
  Array.isArray(value) && value.length === dimensions.length
  && new Set(value).size === dimensions.length
  && value.every(dimension => dimensions.includes(dimension as D))
);

const isAssessmentQuality = (value: unknown, answered: number) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const quality = value as Record<string, unknown>;
  return quality.answered === answered
    && typeof quality.straightLine === 'boolean'
    && typeof quality.responseSpread === 'number' && quality.responseSpread >= 0 && quality.responseSpread <= 4
    && typeof quality.neutralShare === 'number' && quality.neutralShare >= 0 && quality.neutralShare <= 100;
};

const readJson = (key: string): unknown => {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); }
  catch { return null; }
};

export const readThinkingProfile = (): BigFiveProfile | null => {
  const parsed = readJson(PERSONALITY_PROFILE_KEY) as Partial<BigFiveProfile> | null;
  return parsed?.version === 4
    && parsed.instrument === 'tysu-big-five-40'
    && parsed.itemSetVersion === '2026-09-expanded'
    && typeof parsed.completedAt === 'string'
    && isDimensionScores<BigFiveDimension>(parsed.scores, BIG_FIVE_DIMENSIONS)
    && isRanking<BigFiveDimension>(parsed.ranking, BIG_FIVE_DIMENSIONS)
    && isAssessmentQuality(parsed.quality, BIG_FIVE_ITEMS.length)
    ? parsed as BigFiveProfile
    : null;
};

export const readRiasecProfile = (): RiasecProfile | null => {
  const parsed = readJson(RIASEC_PROFILE_KEY) as Partial<RiasecProfile> | null;
  const codeIsValid = parsed?.code === '' || (
    typeof parsed?.code === 'string'
    && /^[RIASEC]{3}$/u.test(parsed.code)
    && new Set(parsed.code).size === 3
  );
  return parsed?.version === 4
    && parsed.instrument === 'tysu-riasec-42'
    && parsed.itemSetVersion === '2026-09-expanded'
    && typeof parsed.completedAt === 'string'
    && codeIsValid
    && isDimensionScores<RiasecDimension>(parsed.scores, RIASEC_DIMENSIONS)
    && isRanking<RiasecDimension>(parsed.ranking, RIASEC_DIMENSIONS)
    && isAssessmentQuality(parsed.quality, RIASEC_ITEMS.length)
    ? parsed as RiasecProfile
    : null;
};

export const hasLegacyThinkingProfile = () => Boolean(readJson(LEGACY_PERSONALITY_PROFILE_KEY));
export const hasLegacyRiasecProfile = () => Boolean(readJson(LEGACY_RIASEC_PROFILE_KEY));

export const readThinkingType = () => readStoredValue(MBTI_KEY, LEGACY_MBTI_KEY);

export const readCareerTrack = (): CareerTrack | null => {
  const stored = readStoredValue(CAREER_KEY, LEGACY_CAREER_KEY);
  if (!stored) return null;
  if (isCareerTrack(stored)) return stored;

  // Older releases saved the translated label instead of the stable track id.
  for (const content of Object.values(accountContent)) {
    const legacyMatch = Object.entries(content.careerTracks)
      .find(([, label]) => label === stored)?.[0] as CareerTrack | undefined;
    if (legacyMatch) return legacyMatch;
  }
  return null;
};

export const readCareerSignalProfile = (): CareerSignalProfile | null => {
  try {
    const parsed = JSON.parse(localStorage.getItem(CAREER_PROFILE_KEY) || 'null') as CareerSignalProfile | null;
    const hasScores = parsed?.scores && CAREER_TRACKS.every(track => Number.isFinite(parsed.scores[track]));
    return parsed?.version === 2 && isCareerTrack(parsed.primary) && isCareerTrack(parsed.secondary) && hasScores ? parsed : null;
  } catch {
    return null;
  }
};

const announceChange = () => {
  const eventTarget = globalThis as unknown as { dispatchEvent?: (event: Event) => boolean };
  eventTarget.dispatchEvent?.(new Event(DISCOVERY_CHANGED_EVENT));
};

export const saveThinkingType = (value: string) => {
  localStorage.setItem(MBTI_KEY, value);
  announceChange();
};

export const saveCareerTrack = (value: CareerTrack) => {
  localStorage.setItem(CAREER_KEY, value);
  announceChange();
};

export const saveCareerSignalProfile = (value: CareerSignalProfile) => {
  localStorage.setItem(CAREER_PROFILE_KEY, JSON.stringify(value));
  localStorage.setItem(CAREER_KEY, value.primary);
  announceChange();
};

export const saveThinkingProfile = (value: BigFiveProfile) => {
  localStorage.setItem(PERSONALITY_PROFILE_KEY, JSON.stringify(value));
  announceChange();
};

export const saveRiasecProfile = (value: RiasecProfile) => {
  localStorage.setItem(RIASEC_PROFILE_KEY, JSON.stringify(value));
  announceChange();
};
