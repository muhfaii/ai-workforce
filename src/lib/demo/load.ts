import "server-only";
import { readFileSync } from "fs";
import path from "path";
import { parse } from "csv-parse/sync";

const DATA_ROOT = path.join(process.cwd(), "data");

function loadCsv<T>(relativePath: string): T[] {
  const file = readFileSync(path.join(DATA_ROOT, relativePath), "utf-8");
  return parse(file, { columns: true, skip_empty_lines: true }) as T[];
}

// --- Dataset A (messy, raw source exports) ---------------------------------

export interface HrisEmployeeRow {
  employee_id: string;
  full_name: string;
  job_title: string;
  branch: string;
  start_date: string;
  employee_status: string;
  manager_id: string;
}

export interface AtsCandidateRow {
  candidate_id: string;
  candidate_name: string;
  position_title: string;
  branch_applied: string;
  offer_start_date: string;
  recruitment_source: string;
}

export interface SkillsSelfReportedRow {
  employee_id: string;
  skill_1: string;
  skill_2: string;
  skill_3: string;
  skill_4: string;
  last_updated: string;
}

export function loadDatasetA() {
  return {
    hris: loadCsv<HrisEmployeeRow>("dataset-a/hris_employees.csv"),
    ats: loadCsv<AtsCandidateRow>("dataset-a/ats_recruitment.csv"),
    skills: loadCsv<SkillsSelfReportedRow>("dataset-a/skills_selfreported.csv"),
  };
}

// --- Dataset B (clean, resolved decision output) ----------------------------

export interface EmployeeMasterRow {
  unified_id: string;
  full_name: string;
  standardized_role: string;
  role_match_method: string;
  role_confidence: string;
  branch: string;
  hris_start_date: string;
  ats_candidate_id: string;
  identity_match_method: string;
  identity_confidence: string;
  start_date_conflict_flag: string;
  skill_data_confidence: string;
  overall_confidence_score: string;
  flagged_for_human_review: string;
  review_reasons: string;
}

export interface SkillResolvedRow {
  employee_id: string;
  skill: string;
  status: string; // "Verified" | "Inferred" | "No data yet"
  confidence: string;
  confidence_band: string;
}

export function loadDatasetB() {
  return {
    master: loadCsv<EmployeeMasterRow>("dataset-b/employee_master_dataset_B.csv"),
    skillsResolved: loadCsv<SkillResolvedRow>("dataset-b/skills_resolved_dataset_B.csv"),
  };
}
