// Razorpay Standard Checkout for the Plans page.
// Buttons start as WhatsApp links. If the server says online payment is on, they become "Pay now"
// and open the Razorpay popup. If anything fails, the WhatsApp link still works.
(function () {
  var buttons = document.querySelectorAll(".plan [data-plan]");
  var status = document.getElementById("pay-status");
  if (!buttons.length || !status) return;

  function say(html, kind) {
    status.innerHTML = html;
    status.className = "pay-status" + (kind ? " " + kind : "");
    status.hidden = false;
  }
  function esc(s) { var d = document.createElement("div"); d.textContent = String(s); return d.innerHTML; }

  var whatsapp = (document.querySelector('.pay-note[data-when="online"] a[href*="wa.me"]') || {}).href || "";

  function loadScript() {
    return new Promise(function (resolve, reject) {
      if (window.Razorpay) return resolve();
      var s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function post(url, body) {
    return fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, d: d }; }); });
  }

  function pay(btn) {
    btn.setAttribute("aria-busy", "true");
    say("Opening the payment window…");
    loadScript()
      .then(function () { return post("/api/create-order", { plan: btn.getAttribute("data-plan") }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.d.error || "Couldn't start the payment.");
        var o = res.d;
        var rzp = new window.Razorpay({
          key: o.key_id,
          amount: o.amount,
          currency: o.currency,
          order_id: o.order_id,
          name: "PondiExpress",
          description: o.description,
          image: location.origin + "/images/site/icon-512.png",
          theme: { color: "#0e7a75" },
          handler: function (r) {
            say("Confirming your payment…");
            post("/api/verify-payment", r).then(function (v) {
              if (v.ok && v.d.ok) {
                say("Payment received, thank you! I'll message you within a day to set your start date. Your payment ID is <strong>" + esc(r.razorpay_payment_id) + "</strong>." +
                  (whatsapp ? ' You can also <a href="' + whatsapp + '" rel="noopener">message me on WhatsApp</a>.' : ""), "ok");
              } else {
                say(esc(v.d.error || "We couldn't confirm this payment.") + " Payment ID: <strong>" + esc(r.razorpay_payment_id) + "</strong>", "error");
              }
            }).catch(function () {
              say("Your payment went through, but we couldn't confirm it here. Please send me your payment ID on WhatsApp: <strong>" + esc(r.razorpay_payment_id) + "</strong>", "error");
            });
          },
          modal: {
            ondismiss: function () { say("Payment cancelled. You can try again, or message me on WhatsApp if you'd rather pay by bank transfer."); }
          }
        });
        rzp.on("payment.failed", function (resp) {
          var reason = resp && resp.error && resp.error.description;
          say("The payment didn't go through" + (reason ? ": " + esc(reason) : ".") + " No money has been taken. Please try again, or message me on WhatsApp.", "error");
        });
        rzp.open();
        status.hidden = true;
      })
      .catch(function (e) {
        say(esc(e.message || "Couldn't start the payment.") + " You can also sign up on WhatsApp and pay by UPI or bank transfer.", "error");
      })
      .then(function () { btn.removeAttribute("aria-busy"); });
  }

  fetch("/api/create-order", { cache: "no-store" })
    .then(function (r) { return r.ok ? r.json() : { enabled: false }; })
    .then(function (s) {
      if (!s.enabled) return;
      document.querySelectorAll('.pay-note[data-when="offline"]').forEach(function (n) { n.hidden = true; });
      document.querySelectorAll('.pay-note[data-when="online"]').forEach(function (n) { n.hidden = false; });
      if (s.mode === "test") say("Test mode: payments here use Razorpay's test system and no real money is charged.", "test");
      buttons.forEach(function (btn) {
        btn.textContent = "Pay now";
        btn.addEventListener("click", function (e) { e.preventDefault(); pay(btn); });
      });
    })
    .catch(function () { /* leave the WhatsApp links as they are */ });
})();
