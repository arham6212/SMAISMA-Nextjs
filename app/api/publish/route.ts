// Rebuilds the customer site through its Vercel deploy hook, so it picks up the saved menu edits.
export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const hook = process.env.VERCEL_DEPLOY_HOOK_URL;
  if (!url || !key || !hook) return Response.json({ error: "Publishing is not configured" }, { status: 500 });

  const authorization = request.headers.get("authorization") ?? "";
  if (!/^Bearer \S+$/.test(authorization)) return Response.json({ error: "Not an admin" }, { status: 403 });
  // RLS returns the caller's own admins row only when the token belongs to an admin.
  const admin = await fetch(`${url}/rest/v1/admins?select=user_id`, { headers: { apikey: key, authorization } });
  if (admin.status === 401) return Response.json({ error: "Session expired" }, { status: 401 });
  if (!admin.ok || !(await admin.json()).length) return Response.json({ error: "Not an admin" }, { status: 403 });

  const deploy = await fetch(hook, { method: "POST" });
  if (!deploy.ok) return Response.json({ error: `Deploy hook returned ${deploy.status}` }, { status: 502 });
  // For the activity log. The rebuild has already started, so a failure here must not look like a failed publish.
  await fetch(`${url}/rest/v1/rpc/log_publish`, { method: "POST", headers: { apikey: key, authorization, "content-type": "application/json" }, body: "{}" })
    .then((log) => { if (!log.ok) console.error("Publish was not logged", log.status); })
    .catch((error) => console.error("Publish was not logged", error));
  return Response.json({ ok: true });
}
