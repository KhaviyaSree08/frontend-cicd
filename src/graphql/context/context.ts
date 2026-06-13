import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken, type AuthUser } from "@/lib/auth";

export type GraphQLContext = {
  prisma: typeof prisma;
  user: AuthUser | null;
};

export async function createContext(req: NextRequest): Promise<GraphQLContext> {
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const cookieToken = req.cookies.get("campus_token")?.value;
  const user = verifyToken(bearer ?? cookieToken);
  return { prisma, user };
}
