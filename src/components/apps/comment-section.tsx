"use client";

import Link from "next/link";
import { useState } from "react";
import { Flag, Reply, Trash2 } from "lucide-react";
import type { CommentItem, UserRole } from "@/lib/types";
import { formatRelativeDate } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

function CommentNode({
  comment,
  appId,
  viewerId,
  viewerRole,
  makerId,
  onReplyCreated,
  onDeleted,
  depth = 0,
}: {
  comment: CommentItem;
  appId: string;
  viewerId: string | null;
  viewerRole: UserRole | null;
  makerId: string | null;
  onReplyCreated: (parentId: string, reply: CommentItem) => void;
  onDeleted: (commentId: string) => void;
  depth?: number;
}) {
  const { showToast } = useToast();
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canDelete = viewerId === comment.userId || viewerRole === "admin";

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyBody.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/apps/${appId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body: replyBody.trim(),
          parentId: comment.id,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onReplyCreated(comment.id, data.comment);
        setReplyBody("");
        setReplyOpen(false);
      } else {
        const d = await res.json().catch(() => ({}));
        showToast(d.error || "Could not post reply.", "error");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this comment?")) return;
    const res = await fetch(`/api/comments/${comment.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      onDeleted(comment.id);
      showToast("Comment removed.", "success");
    } else {
      showToast("Failed to delete comment.", "error");
    }
  }

  async function handleReport() {
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "comment",
        targetCommentId: comment.id,
        reason: "Abusive or spam comment",
      }),
    });
    if (res.ok) {
      showToast("Comment reported for moderator review.", "success");
    } else {
      showToast("Sign in to report comments.", "info");
    }
  }

  return (
    <div className={depth > 0 ? "ml-6 border-l border-line-soft pl-4" : ""}>
      <div className="py-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link
              href={`/u/${comment.author.username}`}
              className="text-[13.5px] font-semibold text-ink-soft hover:text-ink-soft"
            >
              {comment.author.fullName}
            </Link>
            <span className="text-xs text-ink-cool">
              @{comment.author.username}
            </span>
            {comment.userId === makerId && (
              <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-on-accent">
                Maker
              </span>
            )}
            {comment.author.role === "admin" && (
              <span className="rounded-full bg-subtle px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
                Curator
              </span>
            )}
            <span className="text-xs text-ink-ghost">·</span>
            <span className="text-xs text-ink-cool">
              {formatRelativeDate(comment.createdAt)}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-ink-cool">
            {viewerId && depth < 2 && (
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setReplyOpen(!replyOpen)}
                className="inline-flex items-center gap-1 font-medium hover:text-ink-soft"
              >
                <Reply className="h-3 w-3" />
                Reply
              </button>
            )}
            {viewerId && (
              <button
                suppressHydrationWarning
                type="button"
                onClick={handleReport}
                title="Report comment"
                className="hover:text-ink-soft"
              >
                <Flag className="h-3 w-3" />
              </button>
            )}
            {canDelete && (
              <button
                suppressHydrationWarning
                type="button"
                onClick={handleDelete}
                title="Delete comment"
                className="hover:text-red-600 dark:hover:text-red-400"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <p className="mt-1.5 whitespace-pre-wrap text-[14px] leading-relaxed text-ink-soft">
          {comment.body}
        </p>

        {replyOpen && (
          <form onSubmit={handleReply} className="mt-3 flex gap-2">
            <input
              suppressHydrationWarning
              type="text"
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              placeholder={`Reply to ${comment.author.fullName}...`}
              className="h-9 flex-1 rounded-full border border-line-bold bg-faint px-4 text-sm focus:border-accent focus:bg-surface focus:outline-none"
            />
            <button
              suppressHydrationWarning
              type="submit"
              disabled={submitting || !replyBody.trim()}
              className="h-9 rounded-full bg-accent px-4 text-[13px] font-medium text-on-accent disabled:opacity-40"
            >
              Reply
            </button>
          </form>
        )}
      </div>

      {comment.replies.map((reply) => (
        <CommentNode
          key={reply.id}
          comment={reply}
          appId={appId}
          viewerId={viewerId}
          viewerRole={viewerRole}
          makerId={makerId}
          onReplyCreated={onReplyCreated}
          onDeleted={onDeleted}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}

export function CommentSection({
  appId,
  appSlug,
  initialComments,
  viewerId,
  viewerRole,
  makerId,
}: {
  appId: string;
  appSlug: string;
  initialComments: CommentItem[];
  viewerId: string | null;
  viewerRole: UserRole | null;
  makerId: string | null;
}) {
  const { showToast } = useToast();
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/apps/${appId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setComments((prev) => [...prev, data.comment]);
        setBody("");
        showToast("Comment posted.", "success");
      } else {
        const d = await res.json().catch(() => ({}));
        showToast(d.error || "Could not post comment.", "error");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function insertReply(
    nodes: CommentItem[],
    parentId: string,
    reply: CommentItem
  ): CommentItem[] {
    return nodes.map((n) =>
      n.id === parentId
        ? { ...n, replies: [...n.replies, reply] }
        : { ...n, replies: insertReply(n.replies, parentId, reply) }
    );
  }

  function removeNode(nodes: CommentItem[], id: string): CommentItem[] {
    return nodes
      .filter((n) => n.id !== id)
      .map((n) => ({ ...n, replies: removeNode(n.replies, id) }));
  }

  return (
    <section className="space-y-5 border-t border-line pt-10">
      <h2 className="text-2xl font-semibold tracking-[-0.025em]">Comments</h2>

      {viewerId ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            suppressHydrationWarning
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={
              viewerId === makerId
                ? "Say hello: why did you make this app?"
                : "What do you think of this app?"
            }
            className="w-full rounded-2xl border border-line-bold bg-surface p-4 text-sm text-ink-soft placeholder:text-ink-cool focus:border-accent focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              suppressHydrationWarning
              type="submit"
              disabled={submitting || body.trim().length < 2}
              className="rounded-full bg-accent px-5 py-2.5 text-[13px] font-medium text-on-accent disabled:opacity-40 hover:bg-accent-hover"
            >
              {submitting ? "Posting..." : "Post comment"}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl bg-faint p-5 flex items-center justify-between gap-4">
          <p className="text-sm text-ink-cool">
            Sign in to comment.
          </p>
          <Link
            href={`/auth/login?next=/apps/${appSlug}`}
            className="shrink-0 rounded-full bg-accent px-5 py-2 text-[13px] font-medium text-on-accent"
          >
            Sign in
          </Link>
        </div>
      )}

      <div className="divide-y divide-line">
        {comments.length === 0 ? (
          <p className="py-4 text-sm text-ink-cool">
            No comments yet.
          </p>
        ) : (
          comments.map((c) => (
            <CommentNode
              key={c.id}
              comment={c}
              appId={appId}
              viewerId={viewerId}
              viewerRole={viewerRole}
              makerId={makerId}
              onReplyCreated={(parentId, reply) =>
                setComments((prev) => insertReply(prev, parentId, reply))
              }
              onDeleted={(id) => setComments((prev) => removeNode(prev, id))}
            />
          ))
        )}
      </div>
    </section>
  );
}
