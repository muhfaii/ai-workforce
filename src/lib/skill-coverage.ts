// Assessment coverage, not mastery coverage: Skill Radar only stores gap
// findings (SkillGapFinding — every row is a candidate gap, tiered by
// confidence), so there's no record anywhere of skills an employee actually
// has. "Coverage" here means how many of the role's required skills have
// been looked at (found a gap-tier finding for, including "no data yet"),
// never how many skills this person "has" — that would fabricate certainty
// the data doesn't support.
export interface SkillCoverage {
  assessedCount: number;
  totalRequired: number;
  assessedSkillNames: string[];
  unassessedSkillNames: string[];
}

export function computeSkillCoverage(
  requiredSkillNames: string[],
  findingSkillNames: string[]
): SkillCoverage {
  const found = new Set(findingSkillNames);
  const assessedSkillNames = requiredSkillNames.filter((s) => found.has(s));
  const unassessedSkillNames = requiredSkillNames.filter((s) => !found.has(s));
  return {
    assessedCount: assessedSkillNames.length,
    totalRequired: requiredSkillNames.length,
    assessedSkillNames,
    unassessedSkillNames,
  };
}
