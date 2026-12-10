// POST /api/create-order  {plan: "run-3"}  -> {order_id, amount, currency, key_id, ...}
// GET  /api/create-order                    -> {enabled, mode}  (lets the Plans page know whether to show "Pay now")
import { findPlan, keys, json } from "../_lib/razorpay.js";

export async function onRequestGet({ env }) {
  const k = keys(env);
  return json({ enabled: Boolean(k), mode: k ? k.mode : null });
}

export async function onRequestPost({ request, env }) {
  const k = keys(env);
  if (!k) return json({ error: "Online payment isn't switched on yet." }, 503);

  let data;
  try { data = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  const plan = findPlan(data && data.plan);
  if (!plan) return json({ error: "Unknown plan." }, 400);
  if (plan.paise < 100) return json({ error: "Amount too small." }, 400);

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Basic " + btoa(k.id + ":" + k.secret) },
    body: JSON.stringify({
      amount: plan.paise,
      currency: "INR",
      receipt: ("pe-" + plan.id + "-" + Date.now()).slice(0, 40),
      notes: { plan: plan.group + ", " + plan.label },
    }),
  }).catch(() => null);

  if (!res) return json({ error: "Couldn't reach Razorpay. Please try again." }, 500);
  if (res.status === 401) {
    console.log("razorpay auth failed");
    return json({ error: "Payment setup problem on our side (keys). Please message me on WhatsApp instead." }, 401);
  }
  const order = await res.json().catch(() => ({}));
  if (!res.ok || !order.id) {
    console.log("razorpay order failed", res.status, order.error && order.error.description);
    return json({ error: "Couldn't start the payment. Please try again." }, 500);
  }

  return json({
    order_id: order.id,
    amount: order.amount,
    currency: order.currency,
    key_id: k.id, // the key id is public by design; the secret stays here
    mode: k.mode,
    description: plan.group + " coaching, " + plan.label,
  });
}
