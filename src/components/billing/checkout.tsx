"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function PayButton({ appId, price }: { appId: string; price: number }) {
  const [currentPrice, setCurrentPrice] = useState(price);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function pay() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId, price: currentPrice }),
      });
      const data = await res.json();
      if (res.ok) {
        window.location.assign(data.url);
        return; // Keep the button disabled while the payment page loads.
      }
      if (data.price) setCurrentPrice(data.price);
      setError(data.error || "Could not open the payment page.");
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div>
      <button
        type="button"
        onClick={pay}
        disabled={loading}
        className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover disabled:opacity-50"
      >
        {loading ? "Opening payment…" : `Pay $${currentPrice} and submit`}
      </button>
      {error && (
        <p role="alert" className="mt-2 max-w-xs text-[13px] text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

/** The payment confirmation can arrive a few seconds after the buyer does. */
export function PendingOrderRefresh() {
  const router = useRouter();
  useEffect(() => {
    let checks = 0;
    const timer = setInterval(() => {
      router.refresh();
      if (++checks >= 20) clearInterval(timer);
    }, 3000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
