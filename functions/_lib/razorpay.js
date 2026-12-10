// Shared helpers for Razorpay Standard Checkout (Cloudflare Pages Functions).
// Keys come only from Cloudflare environment variables: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.
// The secret never leaves the server.
import site from "../../src/_data/site.json";

// Plan ids look like "run-3" or "tri-12". Prices come from site.json on the server,
// so a visitor can't change what they pay by editing the page.
export function findPlan(id) {
  if (typeof id !== "string") return null;
  const m = /^(run|tri)-(1|3|6|12)$/.exec(id);
  if (!m) return null;
  const group = site.plans[m[1]];
  const option = group && group.options.find((o) => o.months === Number(m[2]));
  if (!option) return null;
  return { id, group: group.label, label: option.label, rupees: option.price, paise: option.price * 100 };
}

export function keys(env) {
  const id = (env.RAZORPAY_KEY_ID || "").trim();
  const secret = (env.RAZORPAY_KEY_SECRET || "").trim();
  return id && secret ? { id, secret, mode: id.startsWith("rzp_live_") ? "live" : "test" } : null;
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function sameHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
