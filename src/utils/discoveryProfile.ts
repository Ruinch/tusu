import { accountContent, type CareerTrack } from '../i18n/accountContent';

export const DISCOVERY_CHANGED_EVENT = 'tysu-discovery-changed';

const MBTI_KEY = 'tysu_mbti_v1';
const CAREER_KEY = 'tysu_career_v1';
const LEGACY_MBTI_KEY = 'tusu_mbti_v1';
const LEGACY_CAREER_KEY = 'tusu_career_v1';
const CAREER_PROFILE_KEY = 'tysu_career_profile_v2';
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

const announceChange = () => window.dispatchEvent(new Event(DISCOVERY_CHANGED_EVENT));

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
