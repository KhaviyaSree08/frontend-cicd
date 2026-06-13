import { GraphQLError } from "graphql";
import type { GraphQLContext } from "@/graphql/context/context";

export function requireAuth(ctx: GraphQLContext) {
  if (!ctx.user) {
    throw new GraphQLError("Authentication required", { extensions: { code: "UNAUTHENTICATED" } });
  }
  if (ctx.user.isBlocked) {
    throw new GraphQLError("Your account has been blocked", { extensions: { code: "FORBIDDEN" } });
  }
  return ctx.user;
}

export function requireAdmin(ctx: GraphQLContext) {
  const user = requireAuth(ctx);
  if (user.role !== "ADMIN") {
    throw new GraphQLError("Admin access required", { extensions: { code: "FORBIDDEN" } });
  }
  return user;
}

export function normalizeSearch(value?: string | null) {
  return value?.trim() || undefined;
}
