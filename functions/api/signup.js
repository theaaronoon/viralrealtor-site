// Cloudflare Pages Function: POST /api/signup
// Saves each sign-up to the SIGNUPS KV namespace, and also forwards it to a
// Google Sheet if SHEET_WEBHOOK_URL is set (see README.md).

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

const clean = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

export async function onRequestPost({ request, env, waitUntil }) {
  let data;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, error: 'bad_request' }, 400);
  }

  // Bots fill the hidden "website" field; pretend it worked and drop it.
  if (clean(data.website)) return json({ ok: true });

  const rec = {
    at: new Date().toISOString(),
    name: clean(data.name, 120),
    phone: clean(data.phone, 40),
    email: clean(data.email, 160),
    agency: clean(data.agency, 120),
    instagram: clean(data.instagram, 80),
    consent: data.consent === true,
    event: clean(data.event || 'lesson-9', 60),
    page: clean(data.page, 300),
    country: request.cf?.country || '',
    // A short reference that is also sent to Stripe as client_reference_id, so a payment can be matched to this sign-up.
    ref: 'vr_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16),
    payment: data.pay === true ? 'awaiting payment' : '',
  };

  if (!rec.name || rec.phone.replace(/\D/g, '').length < 8 || !rec.consent) {
    return json({ ok: false, error: 'invalid' }, 422);
  }
  if (!env.SIGNUPS) {
    return json({ ok: false, error: 'storage_not_configured' }, 500);
  }

  try {
    if (env.SIGNUPS) {
      const id = `${rec.at}_${crypto.randomUUID().slice(0, 8)}`;
      await env.SIGNUPS.put(`signup:${id}`, JSON.stringify(rec));
    }
  } catch (e) {
    return json({ ok: false, error: 'save_failed' }, 500);
  }

  // Add the sign-up to the Google Sheet and email Aaron (see README.md). This runs after the
  // response is sent, and a failure here never stops the registration.
  if (env.SHEET_WEBHOOK_URL) {
    const send = fetch(env.SHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(rec),
    }).catch(() => {});
    if (waitUntil) waitUntil(send); else await send;
  }

  return json({ ok: true, ref: rec.ref });
}

