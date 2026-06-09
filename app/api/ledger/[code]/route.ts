import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  const token = req.headers.get("x-admin-token");
  if (!token) {
    return NextResponse.json({ error: "x-admin-token 헤더 필요" }, { status: 401 });
  }
  const r = await fetch(
    `https://api.tripstore.kr/reservations/admin/v2/ledger/${code}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    },
  );
  if (r.status === 404) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (!r.ok) return NextResponse.json({ error: `API ${r.status}` }, { status: r.status });
  const data = await r.json();
  return NextResponse.json(data);
}
