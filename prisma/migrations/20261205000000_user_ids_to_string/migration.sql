-- Preserve existing numeric IDs as strings while aligning Better Auth user IDs.
ALTER TABLE "Groups" DROP CONSTRAINT "Groups_created_by_fkey";
ALTER TABLE "GroupMembers" DROP CONSTRAINT "GroupMembers_user_id_fkey";
ALTER TABLE "Friends" DROP CONSTRAINT "Friends_user_id_fkey";
ALTER TABLE "Friends" DROP CONSTRAINT "Friends_friend_id_fkey";
ALTER TABLE "ChatMessages" DROP CONSTRAINT "ChatMessages_user_id_fkey";
ALTER TABLE "session" DROP CONSTRAINT "session_userId_fkey";
ALTER TABLE "account" DROP CONSTRAINT "account_userId_fkey";

ALTER TABLE "Users" ALTER COLUMN "id" DROP DEFAULT;
ALTER TABLE "Users" ALTER COLUMN "id" TYPE TEXT USING "id"::TEXT;
ALTER TABLE "Groups" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "GroupMembers" ALTER COLUMN "user_id" TYPE TEXT USING "user_id"::TEXT;
ALTER TABLE "Friends" ALTER COLUMN "user_id" TYPE TEXT USING "user_id"::TEXT;
ALTER TABLE "Friends" ALTER COLUMN "friend_id" TYPE TEXT USING "friend_id"::TEXT;
ALTER TABLE "ChatMessages" ALTER COLUMN "user_id" TYPE TEXT USING "user_id"::TEXT;
ALTER TABLE "session" ALTER COLUMN "userId" TYPE TEXT USING "userId"::TEXT;
ALTER TABLE "account" ALTER COLUMN "userId" TYPE TEXT USING "userId"::TEXT;

DROP SEQUENCE IF EXISTS "Users_id_seq";

ALTER TABLE "Groups" ADD CONSTRAINT "Groups_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "GroupMembers" ADD CONSTRAINT "GroupMembers_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Friends" ADD CONSTRAINT "Friends_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Friends" ADD CONSTRAINT "Friends_friend_id_fkey"
  FOREIGN KEY ("friend_id") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ChatMessages" ADD CONSTRAINT "ChatMessages_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "session" ADD CONSTRAINT "session_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "account" ADD CONSTRAINT "account_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
