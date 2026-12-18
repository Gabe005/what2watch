CREATE TABLE "review_reply" (
	"id" text PRIMARY KEY NOT NULL,
	"reviewId" text NOT NULL,
	"userId" text NOT NULL,
	"body" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"editedAt" timestamp,
	CONSTRAINT "review_reply_body_length" CHECK (char_length("review_reply"."body") between 1 and 2000)
);
--> statement-breakpoint
CREATE TABLE "review" (
	"id" text PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"movieId" integer NOT NULL,
	"body" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"editedAt" timestamp,
	CONSTRAINT "review_user_movie" UNIQUE("userId","movieId"),
	CONSTRAINT "review_body_length" CHECK (char_length("review"."body") between 1 and 5000)
);
--> statement-breakpoint
ALTER TABLE "review_reply" ADD CONSTRAINT "review_reply_reviewId_review_id_fk" FOREIGN KEY ("reviewId") REFERENCES "public"."review"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_reply" ADD CONSTRAINT "review_reply_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "review_reply_review_idx" ON "review_reply" USING btree ("reviewId","createdAt");--> statement-breakpoint
CREATE INDEX "review_movie_idx" ON "review" USING btree ("movieId","createdAt");