CREATE TABLE "talk_to_us_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"visitor_id" uuid NOT NULL,
	"reference" varchar(20) NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(254) NOT NULL,
	"message" text NOT NULL,
	"source" varchar(50) DEFAULT 'website' NOT NULL,
	"status" varchar(20) DEFAULT 'submitted' NOT NULL,
	"email_status" varchar(20) DEFAULT 'pending' NOT NULL,
	"email_error" text,
	"idempotency_key" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "talk_to_us_messages_reference_unique" UNIQUE("reference"),
	CONSTRAINT "talk_to_us_messages_status_check" CHECK ("talk_to_us_messages"."status" IN (
        'submitted',
        'reviewed',
        'resolved'
      )),
	CONSTRAINT "talk_to_us_messages_email_status_check" CHECK ("talk_to_us_messages"."email_status" IN (
        'pending',
        'sent',
        'failed'
      )),
	CONSTRAINT "talk_to_us_messages_message_length_check" CHECK (char_length("talk_to_us_messages"."message") BETWEEN 10 AND 1000)
);
--> statement-breakpoint
ALTER TABLE "feedback" DROP CONSTRAINT "feedback_status_check";--> statement-breakpoint
ALTER TABLE "talk_to_us_messages" ADD CONSTRAINT "talk_to_us_messages_visitor_id_visitors_id_fk" FOREIGN KEY ("visitor_id") REFERENCES "public"."visitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "talk_to_us_messages_visitor_id_idempotency_key_uidx" ON "talk_to_us_messages" USING btree ("visitor_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "talk_to_us_messages_visitor_id_created_at_idx" ON "talk_to_us_messages" USING btree ("visitor_id","created_at");--> statement-breakpoint
CREATE INDEX "talk_to_us_messages_status_idx" ON "talk_to_us_messages" USING btree ("status");--> statement-breakpoint
CREATE INDEX "talk_to_us_messages_created_at_idx" ON "talk_to_us_messages" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_status_check" CHECK ("feedback"."status" IN (
        'submitted',
        'reviewed',
        'approved',
        'rejected',
        'resolved'
      ));