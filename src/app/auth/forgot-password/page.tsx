"use client";

import Link from "next/link";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send recovery email.");
      } else {
        setStatus(data.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-[#DDDDDD] bg-white p-8 shadow-[0_6px_24px_rgba(0,0,0,0.08)]">
        <h1 className="text-2xl font-bold text-[#18181B]">
          Reset your password
        </h1>
        <p className="mt-1.5 text-sm text-[#6B7280]">
          Enter your email address to receive a password recovery link.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </div>
          )}
          {status && (
            <div className="rounded-xl border border-[#DDDDDD] bg-[#F7F7F7] px-3.5 py-2.5 text-xs text-[#18181B]">
              {status}
            </div>
          )}

          <div>
            <label
              htmlFor="recover-email"
              className="block text-xs font-semibold text-[#18181B] mb-1.5"
            >
              Email
            </label>
            <input
              suppressHydrationWarning
              id="recover-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-xl border border-[#DDDDDD] bg-white px-3.5 text-sm focus:border-[#18181B] focus:outline-none"
            />
          </div>

          <button
            suppressHydrationWarning
            type="submit"
            disabled={loading}
            className="h-12 w-full rounded-xl bg-[#18181B] text-sm font-bold text-white disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send recovery link"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#6B7280]">
          <Link href="/auth/login" className="font-semibold text-[#18181B] underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
