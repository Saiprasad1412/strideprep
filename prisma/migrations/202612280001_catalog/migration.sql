-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Curriculum" (
    "version" INTEGER NOT NULL,

    CONSTRAINT "Curriculum_pkey" PRIMARY KEY ("version")
);

-- CreateTable
CREATE TABLE "Question" (
    "version" INTEGER NOT NULL,
    "id" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "sourceDay" INTEGER NOT NULL,
    "sourceRow" INTEGER NOT NULL,
    "sourceKey" INTEGER NOT NULL,
    "concept" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "extension" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("version","id")
);

-- CreateTable
CREATE TABLE "Prerequisite" (
    "version" INTEGER NOT NULL,
    "questionId" TEXT NOT NULL,
    "requiredId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "Prerequisite_pkey" PRIMARY KEY ("version","questionId","requiredId")
);

-- CreateTable
CREATE TABLE "ActiveDay" (
    "version" INTEGER NOT NULL,
    "day" INTEGER NOT NULL,
    "minutes" INTEGER NOT NULL,

    CONSTRAINT "ActiveDay_pkey" PRIMARY KEY ("version","day")
);

-- CreateTable
CREATE TABLE "Slot" (
    "version" INTEGER NOT NULL,
    "day" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "questionId" TEXT NOT NULL,

    CONSTRAINT "Slot_pkey" PRIMARY KEY ("version","day","position")
);

-- CreateIndex
CREATE UNIQUE INDEX "Question_version_sourceRow_key" ON "Question"("version", "sourceRow");

-- CreateIndex
CREATE UNIQUE INDEX "Question_version_url_key" ON "Question"("version", "url");

-- CreateIndex
CREATE INDEX "Prerequisite_version_requiredId_idx" ON "Prerequisite"("version", "requiredId");

-- CreateIndex
CREATE UNIQUE INDEX "Prerequisite_version_questionId_position_key" ON "Prerequisite"("version", "questionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "Slot_version_questionId_key" ON "Slot"("version", "questionId");

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_version_fkey" FOREIGN KEY ("version") REFERENCES "Curriculum"("version") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prerequisite" ADD CONSTRAINT "Prerequisite_version_questionId_fkey" FOREIGN KEY ("version", "questionId") REFERENCES "Question"("version", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prerequisite" ADD CONSTRAINT "Prerequisite_version_requiredId_fkey" FOREIGN KEY ("version", "requiredId") REFERENCES "Question"("version", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActiveDay" ADD CONSTRAINT "ActiveDay_version_fkey" FOREIGN KEY ("version") REFERENCES "Curriculum"("version") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Slot" ADD CONSTRAINT "Slot_version_day_fkey" FOREIGN KEY ("version", "day") REFERENCES "ActiveDay"("version", "day") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Slot" ADD CONSTRAINT "Slot_version_questionId_fkey" FOREIGN KEY ("version", "questionId") REFERENCES "Question"("version", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

