import { initTRPC, TRPCError } from "@trpc/server";
import type { Database } from "@hsk/db";
import type { RazorpayConfig } from "./razorpay";

export interface TRPCContext {
  db: Database | null;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  razorpay?: RazorpayConfig | null;
}

const t = initTRPC.context<TRPCContext>().create();

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user || !ctx.db) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Please sign in first." });
  }
  return next({ ctx: { ...ctx, user: ctx.user, db: ctx.db } });
});

export const teacherProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "teacher" && ctx.user.role !== "admin" && ctx.user.role !== "super_admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Teacher role required." });
  }
  return next({ ctx });
});

export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin" && ctx.user.role !== "super_admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin role required." });
  }
  return next({ ctx });
});

export const superAdminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "super_admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Super Admin role required." });
  }
  return next({ ctx });
});
