-- CreateTable
CREATE TABLE "ReviewSettings" (
    "userId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "daily" INTEGER NOT NULL DEFAULT 10,
    "intervals" INTEGER[] DEFAULT ARRAY[1, 3, 7, 14, 30]::INTEGER[],

    CONSTRAINT "ReviewSettings_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "PracticeItem" (
    "userId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "version" INTEGER,
    "questionId" TEXT,
    "prompt" TEXT,
    "answer" TEXT,
    "state" TEXT NOT NULL DEFAULT 'Not Started',
    "notes" TEXT NOT NULL DEFAULT '',
    "bookmark" BOOLEAN NOT NULL DEFAULT false,
    "mistake" TEXT NOT NULL DEFAULT '',
    "confidence" INTEGER,
    "due" DATE,
    "stage" INTEGER NOT NULL DEFAULT -1,

    CONSTRAINT "PracticeItem_pkey" PRIMARY KEY ("userId","id")
);

-- CreateTable
CREATE TABLE "PracticeEvent" (
    "userId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL,
    "day" DATE NOT NULL,
    "state" TEXT,
    "confidence" INTEGER,
    "rating" TEXT,
    "nextDue" DATE,

    CONSTRAINT "PracticeEvent_pkey" PRIMARY KEY ("userId","revision")
);

-- CreateIndex
CREATE INDEX "PracticeItem_userId_due_idx" ON "PracticeItem"("userId", "due");

-- CreateIndex
CREATE UNIQUE INDEX "PracticeItem_userId_version_questionId_key" ON "PracticeItem"("userId", "version", "questionId");

-- CreateIndex
CREATE INDEX "PracticeEvent_userId_itemId_revision_idx" ON "PracticeEvent"("userId", "itemId", "revision");

-- CreateIndex
CREATE INDEX "PracticeEvent_userId_day_idx" ON "PracticeEvent"("userId", "day");

-- AddForeignKey
ALTER TABLE "ReviewSettings" ADD CONSTRAINT "ReviewSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeItem" ADD CONSTRAINT "PracticeItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeItem" ADD CONSTRAINT "PracticeItem_version_questionId_fkey" FOREIGN KEY ("version", "questionId") REFERENCES "Question"("version", "id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeEvent" ADD CONSTRAINT "PracticeEvent_userId_itemId_fkey" FOREIGN KEY ("userId", "itemId") REFERENCES "PracticeItem"("userId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ReviewSettings" ALTER COLUMN intervals SET NOT NULL, ADD CHECK (daily BETWEEN 1 AND 50 AND cardinality(intervals)=5);
ALTER TABLE "PracticeItem" ADD CHECK (
 (version IS NOT NULL AND "questionId" IS NOT NULL AND id="questionId" AND prompt IS NULL AND answer IS NULL)
 OR (version IS NULL AND "questionId" IS NULL AND prompt IS NOT NULL AND answer IS NOT NULL)
), ADD CHECK (confidence BETWEEN 1 AND 5 AND stage BETWEEN -1 AND 4),
ADD CHECK (state IN ('Not Started','In Progress','Solved','Needs Revision'));
ALTER TABLE "PracticeEvent" ADD CHECK ((state IS NULL) <> (rating IS NULL)),
ADD CHECK (rating IN ('Again','Hard','Good','Easy'));

-- Preserve historical solves across earlier challenge runs.
INSERT INTO "ReviewSettings" ("userId",revision)
 SELECT "userId",count(*) FROM "Completion" GROUP BY "userId";
INSERT INTO "PracticeItem" ("userId",id,version,"questionId",state,due,stage)
 SELECT c."userId","questionId",version,"questionId",'Solved',max(("completedAt" AT TIME ZONE p."timeZone")::date)+1,0
 FROM "Completion" c JOIN "Preferences" p USING ("userId") GROUP BY c."userId","questionId",version;
INSERT INTO "PracticeEvent" ("userId","itemId",revision,at,day,state)
 SELECT c."userId","questionId",row_number() OVER (PARTITION BY c."userId" ORDER BY "completedAt",run,"questionId"),"completedAt",("completedAt" AT TIME ZONE p."timeZone")::date,'Solved'
 FROM "Completion" c JOIN "Preferences" p USING ("userId");

DO $$ BEGIN
 IF EXISTS (SELECT FROM pg_roles WHERE rolname='strideprep_runtime') THEN
 GRANT SELECT, INSERT ON "ReviewSettings","PracticeItem","PracticeEvent" TO strideprep_runtime;
 GRANT UPDATE (revision,daily,intervals) ON "ReviewSettings" TO strideprep_runtime;
 GRANT UPDATE (state,confidence,notes,bookmark,mistake,prompt,answer,due,stage) ON "PracticeItem" TO strideprep_runtime;
 END IF;
END $$;
