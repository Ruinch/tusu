export const getEarliestTargetYear = () => new Date().getFullYear() + 1;

export function getDeadlineForTargetYear(deadline: string, label: string, targetYear: number) {
  const sourceYear = Number(deadline.slice(0, 4));

  return {
    date: deadline,
    label,
    sourceYear,
    targetYear,
    isTargetYear: sourceYear === targetYear,
  };
}
