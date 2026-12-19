ALTER TABLE "profiles" ADD COLUMN "role" varchar(20);--> statement-breakpoint
CREATE INDEX "profiles_role_idx" ON "profiles" USING btree ("role");--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_role_check" CHECK ("profiles"."role" IS NULL OR "profiles"."role" IN (
        'user',
        'admin',
        'super_admin'
      ));