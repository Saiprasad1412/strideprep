CREATE TABLE "ChallengeRevision" (
 "userId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE ON UPDATE CASCADE,
 revision INTEGER NOT NULL CHECK (revision > 0),
 plan JSONB NOT NULL,
 action JSONB NOT NULL,
 "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY ("userId",revision)
);
CREATE TABLE "Completion" (
 "userId" TEXT NOT NULL,
 run INTEGER NOT NULL,
 version INTEGER NOT NULL,
 "questionId" TEXT NOT NULL,
 assigned DATE NOT NULL,
 "completedAt" TIMESTAMPTZ(3) NOT NULL,
 PRIMARY KEY ("userId",run,"questionId"),
 FOREIGN KEY ("userId",run) REFERENCES "ChallengeRevision"("userId",revision) ON DELETE CASCADE ON UPDATE CASCADE,
 FOREIGN KEY (version,"questionId") REFERENCES "Question"(version,id) ON UPDATE CASCADE
);
DO $$ BEGIN
 IF EXISTS (SELECT FROM pg_roles WHERE rolname='strideprep_runtime') THEN
 GRANT SELECT, INSERT ON "ChallengeRevision","Completion" TO strideprep_runtime;
 END IF;
END $$;
