"use client";

import Image from "next/image";
import { signIn, useSession } from "next-auth/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRatings } from "@/lib/ratingsStore";
import type { Author, Review, ReviewReply, Stars } from "@/lib/types";
import { StarRating } from "./StarRating";

// Same limits as the database (src/db/schema.ts); the server checks them again.
const REVIEW_MAX = 5000;
const REPLY_MAX = 2000;

type Viewer = { id: string } | null;

/**
 * Text reviews of a movie and replies to them. Anyone can read; signed-in people can write one
 * review per movie, reply to any review, and edit or delete what they wrote.
 * A review always comes with a star rating: the author's rating of the movie.
 */
export function Reviews({ movieId, title, authEnabled }: { movieId: number; title: string; authEnabled: boolean }) {
  // useSession only works inside the SessionProvider, which exists only when sign-in is set up.
  return authEnabled ? (
    <WithSession movieId={movieId} title={title} />
  ) : (
    <ReviewList movieId={movieId} title={title} viewer={null} canSignIn={false} />
  );
}

function WithSession({ movieId, title }: { movieId: number; title: string }) {
  const { data, status } = useSession();
  const viewer = status === "authenticated" && data.user?.id ? { id: data.user.id } : null;
  return <ReviewList movieId={movieId} title={title} viewer={viewer} canSignIn={status === "unauthenticated"} />;
}

async function send(url: string, method: string, payload?: Record<string, unknown>) {
  const res = await fetch(url, {
    method,
    headers: payload === undefined ? undefined : { "Content-Type": "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? "Something went wrong. Try again.");
  }
}

async function fetchReviews(movieId: number, signal?: AbortSignal): Promise<Review[]> {
  const res = await fetch(`/api/movies/${movieId}/reviews`, { cache: "no-store", signal });
  if (!res.ok) throw new Error(String(res.status));
  return (await res.json()) as Review[];
}

function ReviewList({
  movieId,
  title,
  viewer,
  canSignIn,
}: {
  movieId: number;
  title: string;
  viewer: Viewer;
  canSignIn: boolean;
}) {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const myStars = useRatings()[movieId];

  const reload = useCallback(
    () =>
      fetchReviews(movieId).then(
        (data) => {
          setReviews(data);
          setLoadError(false);
        },
        () => setLoadError(true),
      ),
    [movieId],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchReviews(movieId, controller.signal).then(
      (data) => {
        setReviews(data);
        setLoadError(false);
      },
      () => {
        if (!controller.signal.aborted) setLoadError(true);
      },
    );
    return () => controller.abort();
  }, [movieId]);

  // Your own review goes first.
  const mine = viewer && reviews?.find((r) => r.author.id === viewer.id);
  const shown = reviews ? (mine ? [mine, ...reviews.filter((r) => r !== mine)] : reviews) : [];

  return (
    <section aria-labelledby="reviews-heading" className="max-w-3xl">
      <h2 id="reviews-heading" className="mb-4 text-xl font-semibold">
        Reviews
        {reviews && reviews.length > 0 && (
          <span className="ml-2 text-zinc-500">
            <span className="sr-only">(</span>
            {reviews.length}
            <span className="sr-only">)</span>
          </span>
        )}
      </h2>

      {viewer && reviews && !mine && (
        <div className="mb-6">
          <TextForm
            label={`Your review of ${title}`}
            header={<RatingPicker movieId={movieId} title={title} stars={myStars} />}
            placeholder={`What did you think of ${title}?`}
            max={REVIEW_MAX}
            rows={4}
            submitLabel="Post review"
            blockedReason={myStars ? undefined : "Rate the movie to post your review"}
            onSubmit={async (text) => {
              await send(`/api/movies/${movieId}/reviews`, "POST", { body: text, stars: myStars });
              await reload();
            }}
            clearOnSubmit
          />
        </div>
      )}

      {canSignIn && (
        <p className="mb-6 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-sm text-zinc-300">
          <button type="button" onClick={() => signIn("google")} className="text-amber-300 hover:underline">
            Sign in
          </button>{" "}
          to write a review or reply to one.
        </p>
      )}

      {loadError ? (
        <p className="text-sm text-red-300">
          Couldn’t load reviews.{" "}
          <button type="button" onClick={() => void reload()} className="underline">
            Try again
          </button>
        </p>
      ) : reviews === null ? (
        <p className="text-sm text-zinc-500">Loading reviews…</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-zinc-400">No reviews yet.{viewer ? " Be the first." : ""}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {shown.map((review) => (
            <ReviewItem key={review.id} review={review} title={title} viewer={viewer} reload={reload} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ReviewItem({
  review,
  title,
  viewer,
  reload,
}: {
  review: Review;
  title: string;
  viewer: Viewer;
  reload: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [replying, setReplying] = useState(false);
  const isMine = viewer?.id === review.author.id;
  // Your own stars come from your ratings, so changing them anywhere on the page shows here at once.
  const myStars = useRatings()[review.movieId];
  const stars = isMine ? myStars : review.stars;

  return (
    <li className={`rounded-xl border p-4 ${isMine ? "border-amber-400/30 bg-amber-400/[0.03]" : "border-zinc-800"}`}>
      <PostHeader author={review.author} createdAt={review.createdAt} editedAt={review.editedAt} isMine={isMine}>
        {stars && (
          <span className="text-amber-400" aria-label={`rated it ${stars} out of 5`}>
            {"★".repeat(stars)}
            <span className="text-zinc-700">{"★".repeat(5 - stars)}</span>
          </span>
        )}
      </PostHeader>

      {editing ? (
        <div className="mt-3">
          <TextForm
            label="Edit your review"
            header={<RatingPicker movieId={review.movieId} title={title} stars={myStars} />}
            initial={review.body}
            max={REVIEW_MAX}
            rows={4}
            submitLabel="Save"
            blockedReason={myStars ? undefined : "Rate the movie to save your review"}
            allowUnchanged={myStars !== review.stars}
            autoFocus
            onSubmit={async (text) => {
              await send(`/api/reviews/${review.id}`, "PATCH", { body: text, stars: myStars });
              await reload();
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <p className="mt-3 whitespace-pre-wrap break-words text-zinc-200">{review.body}</p>
      )}

      {!editing && (
        <Actions
          onReply={viewer ? () => setReplying((v) => !v) : undefined}
          onEdit={isMine ? () => setEditing(true) : undefined}
          onDelete={
            isMine
              ? async () => {
                  const replies = review.replies.length;
                  const extra = replies ? ` Its ${replies} repl${replies === 1 ? "y" : "ies"} will be deleted too.` : "";
                  if (!confirm(`Delete your review?${extra}`)) return;
                  await send(`/api/reviews/${review.id}`, "DELETE");
                  await reload();
                }
              : undefined
          }
          deleteLabel="Delete review"
        />
      )}

      {(review.replies.length > 0 || replying) && (
        <ul className="mt-4 flex flex-col gap-3 border-l border-zinc-800 pl-4">
          {review.replies.map((reply) => (
            <ReplyItem key={reply.id} reply={reply} viewer={viewer} reload={reload} />
          ))}
          {replying && (
            <li>
              <TextForm
                label={`Reply to ${review.author.name}`}
                placeholder={`Reply to ${review.author.name}…`}
                max={REPLY_MAX}
                rows={2}
                submitLabel="Reply"
                autoFocus
                onSubmit={async (text) => {
                  await send(`/api/reviews/${review.id}/replies`, "POST", { body: text });
                  await reload();
                  setReplying(false);
                }}
                onCancel={() => setReplying(false)}
              />
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

function ReplyItem({ reply, viewer, reload }: { reply: ReviewReply; viewer: Viewer; reload: () => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const isMine = viewer?.id === reply.author.id;

  return (
    <li>
      <PostHeader author={reply.author} createdAt={reply.createdAt} editedAt={reply.editedAt} isMine={isMine} small />
      {editing ? (
        <div className="mt-2">
          <TextForm
            label="Edit your reply"
            initial={reply.body}
            max={REPLY_MAX}
            rows={2}
            submitLabel="Save"
            autoFocus
            onSubmit={async (text) => {
              await send(`/api/replies/${reply.id}`, "PATCH", { body: text });
              await reload();
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        </div>
      ) : (
        <>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-300">{reply.body}</p>
          {isMine && (
            <Actions
              onEdit={() => setEditing(true)}
              onDelete={async () => {
                if (!confirm("Delete your reply?")) return;
                await send(`/api/replies/${reply.id}`, "DELETE");
                await reload();
              }}
              deleteLabel="Delete reply"
            />
          )}
        </>
      )}
    </li>
  );
}

/** The stars at the top of the review form. They are your rating of the movie, saved as soon as you pick. */
function RatingPicker({ movieId, title, stars }: { movieId: number; title: string; stars?: Stars }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className={stars ? "text-zinc-400" : "text-zinc-200"}>
        Your rating{!stars && <span className="text-amber-400"> (required)</span>}
      </span>
      <StarRating movieId={movieId} title={title} size="sm" removable={false} />
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });

function PostHeader({
  author,
  createdAt,
  editedAt,
  isMine,
  small = false,
  children,
}: {
  author: Author;
  createdAt: string;
  editedAt?: string;
  isMine: boolean;
  small?: boolean;
  children?: React.ReactNode;
}) {
  const size = small ? 20 : 28;
  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${small ? "text-xs" : "text-sm"}`}>
      {author.image ? (
        <Image
          src={author.image}
          alt=""
          width={size}
          height={size}
          unoptimized
          referrerPolicy="no-referrer"
          className="rounded-full"
        />
      ) : (
        <span
          aria-hidden
          style={{ width: size, height: size }}
          className="flex items-center justify-center rounded-full bg-zinc-800 text-[0.7em] font-semibold text-zinc-300"
        >
          {author.name.slice(0, 1).toUpperCase()}
        </span>
      )}
      <span className="font-medium text-zinc-100">
        {author.name}
        {isMine && <span className="ml-1 font-normal text-zinc-500">(you)</span>}
      </span>
      {children}
      <span className="text-zinc-500">
        <time dateTime={createdAt}>{dateFormat.format(new Date(createdAt))}</time>
        {editedAt && (
          <span title={`Edited ${dateFormat.format(new Date(editedAt))}`}> · edited</span>
        )}
      </span>
    </div>
  );
}

function Actions({
  onReply,
  onEdit,
  onDelete,
  deleteLabel,
}: {
  onReply?: () => void;
  onEdit?: () => void;
  onDelete?: () => Promise<void>;
  deleteLabel: string;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (!onReply && !onEdit && !onDelete) return null;
  const link = "text-zinc-400 hover:text-zinc-100 disabled:opacity-50";

  return (
    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs">
      {onReply && <button type="button" onClick={onReply} className={link}>Reply</button>}
      {onEdit && <button type="button" onClick={onEdit} className={link}>Edit</button>}
      {onDelete && (
        <button
          type="button"
          disabled={busy}
          aria-label={deleteLabel}
          onClick={async () => {
            setBusy(true);
            setProblem(null);
            try {
              await onDelete();
            } catch (e) {
              setProblem((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
          className="text-zinc-400 hover:text-red-300 disabled:opacity-50"
        >
          {busy ? "Deleting…" : "Delete"}
        </button>
      )}
      {problem && <span role="alert" className="text-red-300">{problem}</span>}
    </div>
  );
}

function TextForm({
  label,
  header,
  blockedReason,
  allowUnchanged = false,
  placeholder,
  initial = "",
  max,
  rows,
  submitLabel,
  onSubmit,
  onCancel,
  clearOnSubmit = false,
  autoFocus = false,
}: {
  label: string;
  /** Shown above the text box, such as the star rating for a review. */
  header?: React.ReactNode;
  /** Why it can't be submitted yet; shown next to the disabled button. */
  blockedReason?: string;
  /** Allow saving without text changes, when something else in the form changed. */
  allowUnchanged?: boolean;
  placeholder?: string;
  initial?: string;
  max: number;
  rows: number;
  submitLabel: string;
  onSubmit: (text: string) => Promise<void>;
  onCancel?: () => void;
  clearOnSubmit?: boolean;
  autoFocus?: boolean;
}) {
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(initial);

  // Focus with the cursor after the existing text, ready to type.
  useEffect(() => {
    const el = box.current;
    if (!autoFocus || !el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [autoFocus]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const length = [...text.trim()].length;
  const tooLong = length > max;
  const unchanged = text.trim() === initial.trim();

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || length === 0 || tooLong || blockedReason) return;
        setBusy(true);
        setProblem(null);
        try {
          await onSubmit(text);
          if (clearOnSubmit) setText("");
        } catch (err) {
          setProblem((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
      className="flex flex-col gap-2"
    >
      {header}
      <label htmlFor={id} className="sr-only">{label}</label>
      <textarea
        id={id}
        ref={box}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && onCancel) onCancel();
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();
        }}
        placeholder={placeholder}
        rows={rows}
        className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-900/80 px-3 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-amber-400"
      />
      <div className="flex items-center gap-3 text-xs">
        <button
          type="submit"
          disabled={busy || length === 0 || tooLong || !!blockedReason || (!clearOnSubmit && unchanged && !allowUnchanged)}
          className="rounded-full bg-amber-400 px-4 py-1.5 text-sm font-medium text-zinc-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-zinc-400 hover:text-zinc-100">
            Cancel
          </button>
        )}
        {problem && <span role="alert" className="text-red-300">{problem}</span>}
        {!problem && blockedReason && length > 0 && <span className="text-zinc-400">{blockedReason}</span>}
        <span className={`ml-auto tabular-nums ${tooLong ? "text-red-300" : "text-zinc-500"}`}>
          {length > max * 0.8 || tooLong ? `${length.toLocaleString()}/${max.toLocaleString()}` : ""}
        </span>
      </div>
    </form>
  );
}
