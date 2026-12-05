/*
  Warnings:

  - Added the required column `host_id` to the `games` table without a default value. This is not possible if the table is not empty.
  - Made the column `hashed_password` on table `users` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "games" ADD COLUMN     "host_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "hashed_password" SET NOT NULL;

-- CreateIndex
CREATE INDEX "games_host_id_idx" ON "games"("host_id");

-- AddForeignKey
ALTER TABLE "games" ADD CONSTRAINT "games_host_id_fkey" FOREIGN KEY ("host_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
