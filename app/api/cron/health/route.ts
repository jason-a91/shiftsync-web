import { NextResponse } from "next/server";

// Reference implementation for the CRON_SECRET-protected cron pattern —
// real scheduled jobs (invoice generation, shift reminders, etc.) follow
// this same shape as their phases land; see vercel.json for the schedule.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");

  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  return NextResponse.json({ ok: true, ts: new Date().toISOString() });
}
