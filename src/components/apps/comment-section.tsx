"use client";

import Link from "next/link";
import { useState } from "react";
import { Flag, MessageSquare, Reply, Trash2 } from "lucide-react";
import type { CommentItem, UserRole } from "@/lib/types";
import { formatRelativeDate } from "@/lib/utils";
import { useToast } from "@/components/ui/toast-provider";

function CommentNode({
  comment,
  appId,
  viewerId,
  viewerRole,
  onReplyCreated,
  onDeleted,
  depth = 0,
}: {
  comment: CommentItem;
  appId: string;
  viewerId: string | null;
  viewerRole: UserRole | null;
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
    <div className={depth > 0 ? "ml-6 border-l border-[#ECEEF2] pl-4" : ""}>
      <div className="py-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link
              href={`/u/${comment.author.username}`}
              className="text-[13.5px] font-bold text-[#18181B] hover:text-[#18181B]"
            >
              {comment.author.fullName}
            </Link>
            <span className="text-xs text-[#6B7280]">
              @{comment.author.username}
            </span>
            {comment.author.role === "admin" && (
              <span className="rounded-full bg-[#F4F4F5] px-2 py-0.5 text-[10px] font-semibold text-[#18181B]">
                Curator
              </span>
            )}
            <span className="text-xs text-[#B0B0B0]">·</span>
            <span className="text-xs text-[#6B7280]">
              {formatRelativeDate(comment.createdAt)}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-[#6B7280]">
            {viewerId && depth < 2 && (
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setReplyOpen(!replyOpen)}
                className="inline-flex items-center gap-1 font-medium hover:text-[#18181B]"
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
                className="hover:text-[#18181B]"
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
                className="hover:text-red-600"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        <p className="mt-1.5 whitespace-pre-wrap text-[14px] leading-relaxed text-[#18181B]">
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
              className="h-9 flex-1 rounded-full border border-[#DDDDDD] bg-[#F7F7F7] px-4 text-sm focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
            <button
              suppressHydrationWarning
              type="submit"
              disabled={submitting || !replyBody.trim()}
              className="h-9 rounded-full bg-[#18181B] px-4 text-xs font-semibold text-white disabled:opacity-40"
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
}: {
  appId: string;
  appSlug: string;
  initialComments: CommentItem[];
  viewerId: string | null;
  viewerRole: UserRole | null;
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
    <section className="space-y-5 pt-6 border-t border-[#ECEEF2]">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-[#18181B]" />
        <h2 className="text-lg font-bold text-[#18181B]">
          Community Discussion
        </h2>
      </div>

      {viewerId ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            suppressHydrationWarning
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share your workflow, tips, or thoughtful feedback..."
            className="w-full rounded-2xl border border-[#DDDDDD] bg-white p-4 text-sm text-[#18181B] placeholder:text-[#6B7280] focus:border-[#18181B] focus:outline-none"
          />
          <div className="flex justify-end">
            <button
              suppressHydrationWarning
              type="submit"
              disabled={submitting || body.trim().length < 2}
              className="rounded-full bg-[#18181B] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-40 hover:bg-black"
            >
              {submitting ? "Posting..." : "Post comment"}
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl border border-[#DDDDDD] bg-[#F7F7F7] p-5 flex items-center justify-between gap-4">
          <p className="text-sm text-[#6B7280]">
            Sign in to share feedback or join the conversation.
          </p>
          <Link
            href={`/auth/login?next=/apps/${appSlug}`}
            className="shrink-0 rounded-full bg-[#18181B] px-5 py-2 text-xs font-semibold text-white"
          >
            Sign in
          </Link>
        </div>
      )}

      <div className="divide-y divide-[#ECEEF2] rounded-2xl border border-[#ECEEF2] bg-white px-5">
        {comments.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#6B7280]">
            No comments yet. Start the discussion above.
          </p>
        ) : (
          comments.map((c) => (
            <CommentNode
              key={c.id}
              comment={c}
              appId={appId}
              viewerId={viewerId}
              viewerRole={viewerRole}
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
