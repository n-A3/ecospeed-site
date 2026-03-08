import { NextRequest, NextResponse } from "next/server";
import { completeTripSession, getRealTripData } from "@/lib/trip-session-store";

type Body = {
  tripId: string;
};

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  if (!body?.tripId) return NextResponse.json({ error: "Missing tripId" }, { status: 400 });

  const session = completeTripSession(body.tripId);
  if (!session) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  const realData = getRealTripData(body.tripId);

  return NextResponse.json({ ok: true, session, realData });
}
