// POST /api/verify-payment {razorpay_order_id, razorpay_payment_id, razorpay_signature}
// Checks the signature Razorpay returns to the browser, using the secret that only the server has.
import { keys, json, hmacHex, sameHex } from "../_lib/razorpay.js";

export async function onRequestPost({ request, env }) {
  const k = keys(env);
  if (!k) return json({ error: "Online payment isn't switched on yet." }, 503);

  let d;
  try { d = await request.json(); } catch { return json({ error: "Bad request." }, 400); }
  const orderId = d && d.razorpay_order_id;
  const paymentId = d && d.razorpay_payment_id;
  const signature = d && d.razorpay_signature;
  if (![orderId, paymentId, signature].every((v) => typeof v === "string" && v.length > 0 && v.length < 200)) {
    return json({ error: "Missing payment details." }, 400);
  }

  const expected = await hmacHex(k.secret, orderId + "|" + paymentId);
  if (!sameHex(expected, signature.toLowerCase())) {
    console.log("razorpay signature mismatch", orderId);
    return json({ ok: false, error: "We couldn't confirm this payment. Please message me on WhatsApp with your payment ID." }, 400);
  }
  return json({ ok: true, payment_id: paymentId });
}
