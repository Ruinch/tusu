import type { UserProfile } from '../types/index.js';

// Route access depends on education choices, never an applicant's identity.
export const isEducationRouteComplete = (profile: UserProfile) => {
  if (profile.fields.length === 0) return false;
  const goal = profile.educationGoal ?? 'university';
  if (goal !== 'university') return true;
  if ((profile.level === 'college_student' || profile.level === 'college_graduate')
    && (profile.universityRouteVariant ?? 'full') !== 'full') return Boolean(profile.tvetField);
  if (profile.targetCountries.length === 0) return false;
  return !profile.targetCountries.includes('kz') || Boolean(profile.entCombination);
};
