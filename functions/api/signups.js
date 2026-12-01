// Cloudflare Pages Function: GET /api/signups?key=YOUR_ADMIN_KEY
// Downloads every sign-up saved in the SIGNUPS KV namespace as a CSV file.

const COLS = ['at', 'name', 'phone', 'email', 'agency', 'instagram', 'consent', 'event', 'country', 'payment', 'ref'];

const cell = (v) => {
  const s = String(v ?? '');
  // Stop spreadsheet apps from treating a value as a formula.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export async function onRequestGet({ request, env }) {
  const key = new URL(request.url).searchParams.get('key');
  if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) {
    return new Response('Not found', { status: 404 });
  }
  if (!env.SIGNUPS) {
    return new Response('The SIGNUPS KV namespace is not bound to this project.', { status: 500 });
  }

  const rows = [];
  let cursor;
  do {
    const page = await env.SIGNUPS.list({ prefix: 'signup:', cursor });
    const values = await Promise.all(page.keys.map((k) => env.SIGNUPS.get(k.name, 'json')));
    for (const v of values) if (v) rows.push(v);
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  rows.sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const csv = [COLS.join(','), ...rows.map((r) => COLS.map((c) => cell(r[c])).join(','))].join('\r\n');

  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="viralrealtor-signups.csv"',
      'cache-control': 'no-store',
    },
  });
}
