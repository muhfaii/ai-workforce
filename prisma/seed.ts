import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { ClarityTier, MatchStatus } from "../src/generated/prisma/enums";
import { recomputeTrustScore } from "../src/lib/trust-score";

const FIRST_NAMES = [
  "Sri", "Budi", "Dewi", "Agus", "Siti", "Andi", "Rina", "Joko", "Wati", "Hendra",
  "Putri", "Bambang", "Rizky", "Indah", "Fajar", "Ayu", "Rudi", "Lestari", "Dian", "Eko",
];
const LAST_NAMES = [
  "Santoso", "Wijaya", "Kusuma", "Pratama", "Hidayat", "Saputra", "Handayani", "Wulandari",
  "Setiawan", "Rahayu", "Gunawan", "Permata", "Nugroho", "Anggraini", "Firmansyah",
];
const ROLE_TITLES = ["Nurse", "Pharmacist", "Lab Technician", "Front Desk", "General Practitioner", "Radiographer"];

// Required skills per role — the denominator for "X of Y role skills
// assessed" on the employee detail page. Reuses the same names across roles
// where the skill genuinely applies to both, plus a couple of role-specific
// ones, so coverage numbers are real overlaps, not coincidence.
const ROLE_REQUIRED_SKILLS: Record<string, string[]> = {
  Nurse: ["Advanced wound care", "Patient triage", "Emergency response", "Electronic records entry", "Medication administration"],
  Pharmacist: ["Inventory management", "Electronic records entry", "Regulatory compliance", "Patient triage"],
  "Lab Technician": ["Inventory management", "Sample handling", "Electronic records entry", "Quality control checks"],
  "Front Desk": ["Electronic records entry", "Customer service", "Scheduling", "Insurance verification"],
  "General Practitioner": ["Patient triage", "Emergency response", "Electronic records entry", "Diagnostic assessment"],
  Radiographer: ["Equipment calibration", "Electronic records entry", "Patient triage", "Radiation safety"],
};
const SKILLS = Array.from(new Set(Object.values(ROLE_REQUIRED_SKILLS).flat()));

// resolveRate controls how much of the branch's identity data is already
// merged — this is what actually drives foundationMet via recomputeTrustScore,
// not a hand-set flag, so the gate is demonstrably real from the first seed.
const HERO_BRANCHES = [
  { name: "Jakarta Pusat", resolveRate: 0.9 },
  { name: "Cikarang", resolveRate: 0.85 }, // PRD changelog worked example (score 54)
  { name: "Bandung", resolveRate: 0.3 },
  { name: "Surabaya", resolveRate: 0.35 },
  { name: "Medan", resolveRate: 0.9 },
  { name: "Semarang", resolveRate: 0.85 },
];
const FILLER_BRANCH_CITIES = [
  "Yogyakarta", "Malang", "Denpasar", "Palembang", "Makassar", "Padang", "Balikpapan",
  "Pontianak", "Manado", "Batam", "Bogor", "Depok", "Tangerang", "Bekasi", "Solo",
  "Cirebon", "Sukabumi", "Tasikmalaya", "Serang", "Cilegon", "Kediri", "Madiun",
  "Jember", "Pekalongan", "Purwokerto", "Tegal", "Magelang", "Salatiga", "Klaten",
  "Sragen", "Kudus", "Pati", "Rembang", "Blora", "Grobogan", "Demak", "Jepara",
  "Banyumas", "Cilacap", "Kebumen", "Purworejo", "Wonosobo", "Temanggung", "Boyolali",
  "Karanganyar", "Wonogiri", "Sukoharjo", "Batang", "Pemalang", "Brebes", "Indramayu",
  "Subang", "Purwakarta", "Karawang", "Sumedang", "Garut", "Ciamis", "Kuningan",
  "Majalengka", "Bandung Barat", "Pangandaran", "Banjar", "Cimahi", "Bekasi Selatan",
  "Bekasi Utara", "Tangerang Selatan", "Cikupa", "Curug", "Balaraja", "Rangkasbitung",
  "Pandeglang", "Merak", "Anyer", "Labuan", "Cianjur", "Bogor Barat", "Bogor Timur",
  "Sentul", "Cibinong", "Gunung Putri", "Jonggol", "Cileungsi", "Parung", "Leuwiliang",
  "Ciampea", "Dramaga", "Cibungbulang",
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function randomName() {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}
function randomTierWeighted(): ClarityTier {
  const roll = Math.random();
  if (roll < 0.5) return ClarityTier.CONFIRMED;
  if (roll < 0.75) return ClarityTier.LIKELY;
  if (roll < 0.9) return ClarityTier.POSSIBLE;
  return ClarityTier.NO_DATA_YET;
}

// Flow 2: records arrive with no shared key. Most resolve immediately
// (auto-merge); the rest sit in Verify Queue as genuinely unmerged records
// with no Employee yet — that's what "no data yet" means structurally.
async function seedIdentityRecords(branchId: string, count: number, resolveRate: number) {
  // Deterministic split rather than a per-record coin flip — with only ~15
  // records a probabilistic roll can land the branch on the wrong side of
  // the foundation threshold and break the seeded narrative (e.g. Cikarang
  // must always end up foundationMet, Bandung must always end up gated).
  const resolvedCount = Math.round(count * resolveRate);

  for (let i = 0; i < count; i++) {
    const fullName = randomName();
    const roleTitle = pick(ROLE_TITLES);

    if (i < resolvedCount) {
      const employee = await prisma.employee.create({ data: { branchId, fullName, roleTitle } });
      const sourceRecord = await prisma.sourceRecord.create({
        data: {
          branchId,
          sourceSystem: pick(["HRIS", "ATS"]),
          rawFullName: fullName,
          rawRoleTitle: roleTitle,
          employeeId: employee.id,
        },
      });
      await prisma.identityMatch.create({
        data: {
          sourceRecordId: sourceRecord.id,
          employeeId: employee.id,
          confidenceTier: ClarityTier.CONFIRMED,
          status: MatchStatus.AUTO_MERGED,
          resolvedAt: new Date(),
        },
      });
    } else {
      const sourceRecord = await prisma.sourceRecord.create({
        data: {
          branchId,
          sourceSystem: pick(["HRIS", "ATS"]),
          rawFullName: fullName,
          rawRoleTitle: roleTitle,
        },
      });
      const match = await prisma.identityMatch.create({
        data: {
          sourceRecordId: sourceRecord.id,
          confidenceTier: Math.random() < 0.5 ? ClarityTier.POSSIBLE : ClarityTier.NO_DATA_YET,
          status: MatchStatus.PENDING,
        },
      });
      await prisma.verifyQueueItem.create({
        data: { sourceType: "IDENTITY_MATCH", identityMatchId: match.id },
      });
    }
  }
}

async function seedPulseAndSkills(branchId: string, name: string) {
  const score = 40 + Math.floor(Math.random() * 55);
  const trendDelta = Math.floor(Math.random() * 21) - 10;
  await prisma.branchPulseScore.create({ data: { branchId, score, trendDelta } });

  const employees = await prisma.employee.findMany({ where: { branchId }, take: 5 });
  for (const employee of employees) {
    const tier = randomTierWeighted();
    const roleSkills = ROLE_REQUIRED_SKILLS[employee.roleTitle ?? ""] ?? SKILLS;
    const finding = await prisma.skillGapFinding.create({
      data: { branchId, employeeId: employee.id, skillName: pick(roleSkills), confidenceTier: tier },
    });

    if (tier === ClarityTier.POSSIBLE || tier === ClarityTier.NO_DATA_YET) {
      await prisma.pulseAlert.create({
        data: { branchId, reason: `${employee.fullName} — ${finding.skillName} finding needs review`, tier },
      });
    }
  }

  if (score < 60) {
    await prisma.pulseAlert.create({
      data: { branchId, reason: `${name} branch health trending down`, tier: ClarityTier.LIKELY },
    });
  }
}

async function main() {
  console.log("Seeding...");

  // Required-skill reference data — role-level, not per-branch.
  for (const [roleTitle, skills] of Object.entries(ROLE_REQUIRED_SKILLS)) {
    await prisma.roleSkillRequirement.createMany({
      data: skills.map((skillName) => ({ roleTitle, skillName })),
    });
  }

  const heroBranchRecords: { id: string; name: string }[] = [];

  for (const hero of HERO_BRANCHES) {
    const branch = await prisma.branch.create({ data: { name: hero.name, foundationMet: false } });
    heroBranchRecords.push({ id: branch.id, name: hero.name });

    await seedIdentityRecords(branch.id, 15, hero.resolveRate);
    await recomputeTrustScore(branch.id);

    const refreshed = await prisma.branch.findUniqueOrThrow({ where: { id: branch.id } });
    if (refreshed.foundationMet) {
      await seedPulseAndSkills(branch.id, hero.name);
    }

    await prisma.roleMapEntry.createMany({
      data: ROLE_TITLES.map((title) => ({
        branchId: branch.id,
        rawTitle: title.toLowerCase(),
        standardTitle: title,
        signedOff: refreshed.foundationMet,
      })),
    });
  }

  // Cikarang: matches the PRD changelog's worked example (score 54, trending down).
  const cikarang = heroBranchRecords.find((b) => b.name === "Cikarang")!;
  await prisma.branchPulseScore.update({
    where: { branchId: cikarang.id },
    data: { score: 54, trendDelta: -4 },
  });

  // Jakarta Pusat: the "busiest" Action Plan state — incomplete records,
  // review callout shown.
  const jakartaPusat = heroBranchRecords.find((b) => b.name === "Jakarta Pusat")!;
  const jakartaEmployee = await prisma.employee.findFirst({ where: { branchId: jakartaPusat.id } });
  if (jakartaEmployee) {
    const finding = await prisma.skillGapFinding.create({
      data: {
        branchId: jakartaPusat.id,
        employeeId: jakartaEmployee.id,
        skillName: "Patient triage",
        confidenceTier: ClarityTier.LIKELY,
      },
    });
    await prisma.actionPlan.create({
      data: {
        skillGapFindingId: finding.id,
        decisionStatement: `Enroll ${jakartaEmployee.fullName} in the patient triage refresher`,
        confidenceTier: ClarityTier.LIKELY,
        completeCount: 8,
        totalCount: 12,
        status: "PROPOSED",
      },
    });
  }

  // Medan: "Confirmed, nothing to review" Action Plan state.
  const medan = heroBranchRecords.find((b) => b.name === "Medan")!;
  const medanEmployee = await prisma.employee.findFirst({ where: { branchId: medan.id } });
  if (medanEmployee) {
    const finding = await prisma.skillGapFinding.create({
      data: {
        branchId: medan.id,
        employeeId: medanEmployee.id,
        skillName: "Advanced wound care",
        confidenceTier: ClarityTier.CONFIRMED,
      },
    });
    await prisma.actionPlan.create({
      data: {
        skillGapFindingId: finding.id,
        decisionStatement: `Enroll ${medanEmployee.fullName} in the advanced wound care refresher`,
        confidenceTier: ClarityTier.CONFIRMED,
        completeCount: 12,
        totalCount: 12,
        status: "PROPOSED",
      },
    });
  }

  // Semarang: "No data yet, can't recommend anything" gated Action Plan state.
  const semarang = heroBranchRecords.find((b) => b.name === "Semarang")!;
  const semarangEmployee = await prisma.employee.findFirst({ where: { branchId: semarang.id } });
  if (semarangEmployee) {
    await prisma.skillGapFinding.create({
      data: {
        branchId: semarang.id,
        employeeId: semarangEmployee.id,
        skillName: "Inventory management",
        confidenceTier: ClarityTier.NO_DATA_YET,
      },
    });
  }

  // Filler branches — enough to reach 90 total, lightweight data only so the
  // network list and "View all 90 branches" CTA have real rows to show.
  // These are display-only: no SourceRecords, so they never appear in Verify
  // Queue and aren't wired to live gating recompute.
  const fillerCount = 90 - HERO_BRANCHES.length;
  for (let i = 0; i < fillerCount; i++) {
    const cityBase = FILLER_BRANCH_CITIES[i % FILLER_BRANCH_CITIES.length];
    const suffix = i >= FILLER_BRANCH_CITIES.length ? ` ${Math.floor(i / FILLER_BRANCH_CITIES.length) + 1}` : "";
    const name = `${cityBase}${suffix}`;
    const foundationMet = Math.random() < 0.75;

    const branch = await prisma.branch.create({ data: { name, foundationMet } });
    const verifiedCount = foundationMet ? 40 + Math.floor(Math.random() * 20) : 5 + Math.floor(Math.random() * 10);
    const inferredCount = foundationMet ? 5 + Math.floor(Math.random() * 5) : 5 + Math.floor(Math.random() * 5);
    const unknownCount = foundationMet ? Math.floor(Math.random() * 3) : 15 + Math.floor(Math.random() * 15);
    await prisma.trustScoreSnapshot.create({ data: { branchId: branch.id, verifiedCount, inferredCount, unknownCount } });

    if (foundationMet) {
      const score = 40 + Math.floor(Math.random() * 55);
      const trendDelta = Math.floor(Math.random() * 21) - 10;
      await prisma.branchPulseScore.create({ data: { branchId: branch.id, score, trendDelta } });
    }
  }

  const bandung = heroBranchRecords.find((b) => b.name === "Bandung")!;

  console.log("Seed complete. No login required — use the persona picker on \"/\".");
  console.log(`Try branch manager on "${cikarang.name}" (foundation met) or "${bandung.name}" (pre-foundation).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
