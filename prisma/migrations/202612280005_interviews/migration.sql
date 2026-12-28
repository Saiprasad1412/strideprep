-- CreateTable
CREATE TABLE "LessonDone" (
    "userId" TEXT NOT NULL,
    "lesson" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LessonDone_pkey" PRIMARY KEY ("userId","lesson")
);

-- CreateTable
CREATE TABLE "MockAttempt" (
    "userId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "request" TEXT NOT NULL,
    "setKey" TEXT NOT NULL,
    "started" TIMESTAMP(3) NOT NULL,
    "deadline" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MockAttempt_pkey" PRIMARY KEY ("userId","id")
);

-- CreateTable
CREATE TABLE "MockAnswer" (
    "userId" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "question" INTEGER NOT NULL,
    "response" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MockAnswer_pkey" PRIMARY KEY ("userId","attemptId","revision")
);

-- CreateTable
CREATE TABLE "MockResult" (
    "userId" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "submitted" TIMESTAMP(3) NOT NULL,
    "expired" BOOLEAN NOT NULL,
    "correct" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,

    CONSTRAINT "MockResult_pkey" PRIMARY KEY ("userId","attemptId")
);

-- CreateTable
CREATE TABLE "MockRating" (
    "userId" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "question" INTEGER NOT NULL,
    "rating" TEXT NOT NULL,

    CONSTRAINT "MockRating_pkey" PRIMARY KEY ("userId","attemptId","question")
);

-- CreateIndex
CREATE UNIQUE INDEX "MockAttempt_userId_request_key" ON "MockAttempt"("userId", "request");

-- AddForeignKey
ALTER TABLE "LessonDone" ADD CONSTRAINT "LessonDone_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockAttempt" ADD CONSTRAINT "MockAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockAnswer" ADD CONSTRAINT "MockAnswer_userId_attemptId_fkey" FOREIGN KEY ("userId", "attemptId") REFERENCES "MockAttempt"("userId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockResult" ADD CONSTRAINT "MockResult_userId_attemptId_fkey" FOREIGN KEY ("userId", "attemptId") REFERENCES "MockAttempt"("userId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MockRating" ADD CONSTRAINT "MockRating_userId_attemptId_fkey" FOREIGN KEY ("userId", "attemptId") REFERENCES "MockResult"("userId", "attemptId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MockResult" ADD CHECK(correct BETWEEN 0 AND total);
ALTER TABLE "MockAttempt" ADD CHECK(deadline > started);
ALTER TABLE "MockRating" ADD CHECK(rating IN ('Again','Partial','Clear'));
DO $$ BEGIN
 IF EXISTS (SELECT FROM pg_roles WHERE rolname='strideprep_runtime') THEN
 GRANT SELECT, INSERT ON "LessonDone","MockAttempt","MockAnswer","MockResult","MockRating" TO strideprep_runtime;
 END IF;
END $$;
