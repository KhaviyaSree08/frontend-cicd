import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 7
};

export async function POST(req: NextRequest) {
  const { token } = (await req.json()) as { token?: string };
  if (!verifyToken(token)) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set("campus_token", token!, cookieOptions);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("campus_token", "", { ...cookieOptions, maxAge: 0 });
  return res;
}
