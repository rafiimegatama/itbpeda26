-- AlterTable
ALTER TABLE "ArchitectureNode" ADD COLUMN "progress" INTEGER;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ArchitectureRelationship" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceNodeId" TEXT NOT NULL,
    "targetNodeId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "label" TEXT,
    "lineStyle" TEXT,
    "state" TEXT NOT NULL DEFAULT 'OK',
    "createdByUserId" TEXT,
    "dataConfidence" TEXT NOT NULL DEFAULT 'PLACEHOLDER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ArchitectureRelationship_sourceNodeId_fkey" FOREIGN KEY ("sourceNodeId") REFERENCES "ArchitectureNode" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ArchitectureRelationship_targetNodeId_fkey" FOREIGN KEY ("targetNodeId") REFERENCES "ArchitectureNode" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_ArchitectureRelationship" ("createdAt", "dataConfidence", "id", "label", "sourceNodeId", "targetNodeId", "type") SELECT "createdAt", "dataConfidence", "id", "label", "sourceNodeId", "targetNodeId", "type" FROM "ArchitectureRelationship";
DROP TABLE "ArchitectureRelationship";
ALTER TABLE "new_ArchitectureRelationship" RENAME TO "ArchitectureRelationship";
CREATE INDEX "ArchitectureRelationship_sourceNodeId_idx" ON "ArchitectureRelationship"("sourceNodeId");
CREATE INDEX "ArchitectureRelationship_targetNodeId_idx" ON "ArchitectureRelationship"("targetNodeId");
CREATE UNIQUE INDEX "ArchitectureRelationship_sourceNodeId_targetNodeId_type_key" ON "ArchitectureRelationship"("sourceNodeId", "targetNodeId", "type");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
