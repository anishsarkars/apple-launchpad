"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function PlanPicker({
  appId,
  plans,
}: {
  appId: string;
  plans: Array<{ id: string; name: string; priceLabel: string }>;
}) {
  const [selected, setSelected] = useState(plans[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function startCheckout() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appId, plan: selected }),
      });
      const data = await res.json();
      if (res.ok) {
        window.location.assign(data.url);
        return; // Keep the button disabled while the checkout page loads.
      }
      setError(data.error || "Could not start checkout.");
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div className="space-y-5">
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="sr-only">Promotion length</legend>
        {plans.map((plan) => (
          <label
            key={plan.id}
            className={`cursor-pointer rounded-2xl border p-5 transition-colors has-focus-visible:outline-2 ${
              selected === plan.id
                ? "border-ink-soft bg-subtle"
                : "border-line-bold bg-surface hover:border-line-hover"
            }`}
          >
            <input
              type="radio"
              name="plan"
              value={plan.id}
              checked={selected === plan.id}
              onChange={() => setSelected(plan.id)}
              className="sr-only"
            />
            <span className="block text-sm font-semibold text-ink-soft">
              {plan.name}
            </span>
            <span className="mt-1 block text-2xl font-bold text-ink-soft">
              {plan.priceLabel}
            </span>
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="text-xs text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={startCheckout}
        disabled={loading}
        className="h-12 w-full rounded-xl bg-ink-soft text-sm font-bold text-on-ink hover:bg-ink-hover disabled:opacity-50"
      >
        {loading ? "Opening checkout..." : "Continue to payment"}
      </button>
      <p className="text-center text-xs text-ink-cool">
        One-time payment through Dodo Payments. Taxes may be added at checkout.
      </p>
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
