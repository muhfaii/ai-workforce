// The gate that decides when a branch's data is trustworthy enough for
// Skill Radar and Branch Pulse to show real numbers (PRD Section 1,
// "Sequencing"). Verified must clear this share of all identity records
// before the branch crosses its Day 30 foundation milestone.
export const FOUNDATION_THRESHOLD = 0.7;

export function isFoundationMet(
  verifiedCount: number,
  inferredCount: number,
  unknownCount: number
): boolean {
  const total = verifiedCount + inferredCount + unknownCount;
  if (total === 0) return false;
  return verifiedCount / total >= FOUNDATION_THRESHOLD;
}
