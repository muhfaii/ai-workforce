-- CreateTable
CREATE TABLE "RoleSkillRequirement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "roleTitle" TEXT NOT NULL,
    "skillName" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "RoleSkillRequirement_roleTitle_skillName_key" ON "RoleSkillRequirement"("roleTitle", "skillName");
