import { z } from "zod";
import { ALL_LESSONS, HSK1_LESSONS, HSK2_LESSONS, HSK3_LESSONS, HSK4_LESSONS, getLesson } from "@hsk/curriculum";
import {
  and,
  assessmentAttempts,
  assignments,
  classMembers,
  classes,
  count,
  coupons,
  desc,
  eq,
  flashcardReviews,
  isNotNull,
  lessonProgress,
  liveSessions,
  moocModules,
  moocs,
  or,
  payments,
  sessionBookings,
  sql,
  studentAccessGrants,
  subscriptions,
  teacherInvites,
  user,
  videoLessons,
} from "@hsk/db";
import {
  createRazorpayOrder,
  createRazorpaySubscription,
  verifyRazorpaySignature,
  type RazorpayConfig,
} from "./razorpay";
export { verifyRazorpaySignature, type RazorpayConfig };
import { adminProcedure, protectedProcedure, publicProcedure, router, superAdminProcedure, teacherProcedure } from "./trpc";

export const appRouter = router({
  curriculum: router({
    list: publicProcedure
      .input(z.object({ course: z.enum(["HSK1", "HSK2", "HSK3", "HSK4", "ALL"]).default("ALL") }).optional())
      .query(({ input }) => {
        const c = input?.course ?? "ALL";
        const source =
          c === "HSK1"
            ? HSK1_LESSONS
            : c === "HSK2"
              ? HSK2_LESSONS
              : c === "HSK3"
                ? HSK3_LESSONS
                : c === "HSK4"
                  ? HSK4_LESSONS
                  : ALL_LESSONS;
        return source.map((l) => ({
          course: l.course,
          lesson_num: l.lesson_num,
          title_zh: l.title_zh,
          title_en: l.title_en,
          vocabCount: l.vocabulary.length,
          grammarCount: l.grammar.length,
          exerciseCount: l.exercises.reduce((acc, ex) => acc + ex.items.length, 0),
        }));
      }),
    byLesson: publicProcedure
      .input(z.object({ course: z.enum(["HSK1", "HSK2", "HSK3", "HSK4"]), lessonNum: z.number().int().min(1).max(20) }))
      .query(({ input }) => {
        return getLesson(input.course, input.lessonNum) ?? null;
      }),
  }),

  teacherOnboarding: router({
    createInvite: adminProcedure
      .input(z.object({ maxStudentSeats: z.number().int().min(1).max(1000).default(50) }))
      .mutation(async ({ ctx, input }) => {
        const code = `TCH-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        const id = crypto.randomUUID();
        await ctx.db.insert(teacherInvites).values({
          id,
          code,
          createdByUserId: ctx.user.id,
          maxStudentSeats: input.maxStudentSeats,
          status: "open",
          createdAt: new Date(),
        });
        return { id, code, maxStudentSeats: input.maxStudentSeats };
      }),

    claimInvite: protectedProcedure
      .input(z.object({ code: z.string().min(4) }))
      .mutation(async ({ ctx, input }) => {
        const cleanCode = input.code.trim().toUpperCase();
        const [invite] = await ctx.db
          .select()
          .from(teacherInvites)
          .where(and(eq(teacherInvites.code, cleanCode), eq(teacherInvites.status, "open")))
          .limit(1);

        if (!invite) {
          throw new Error("Invalid or already claimed teacher invite code.");
        }

        const now = new Date();
        await ctx.db
          .update(teacherInvites)
          .set({ status: "claimed", claimedByUserId: ctx.user.id, claimedAt: now })
          .where(eq(teacherInvites.id, invite.id));

        await ctx.db.update(user).set({ role: "teacher", updatedAt: now }).where(eq(user.id, ctx.user.id));

        return { ok: true, role: "teacher", maxStudentSeats: invite.maxStudentSeats };
      }),
  }),

  classroom: router({
    createClass: teacherProcedure
      .input(z.object({ name: z.string().min(2), courseLevel: z.enum(["HSK1", "HSK2", "HSK3", "HSK4", "BOTH"]).default("HSK1") }))
      .mutation(async ({ ctx, input }) => {
        const id = crypto.randomUUID();
        const joinCode = `${input.courseLevel === "HSK2" ? "H2" : "H1"}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        await ctx.db.insert(classes).values({
          id,
          teacherId: ctx.user.id,
          name: input.name,
          joinCode,
          courseLevel: input.courseLevel,
          createdAt: new Date(),
        });
        return { id, joinCode, name: input.name };
      }),

    joinByCode: protectedProcedure
      .input(z.object({ joinCode: z.string().min(3) }))
      .mutation(async ({ ctx, input }) => {
        const [targetClass] = await ctx.db
          .select()
          .from(classes)
          .where(eq(classes.joinCode, input.joinCode.trim().toUpperCase()))
          .limit(1);
        if (!targetClass) {
          throw new Error("Class code not found.");
        }
        await ctx.db
          .insert(classMembers)
          .values({
            id: crypto.randomUUID(),
            classId: targetClass.id,
            studentId: ctx.user.id,
            joinedAt: new Date(),
          })
          .onConflictDoNothing();
        return targetClass;
      }),

    addStudentByEmail: teacherProcedure
      .input(
        z.object({
          classId: z.string().optional(),
          studentEmail: z.string().email(),
          grantAccess: z.boolean().default(true),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const emailLower = input.studentEmail.trim().toLowerCase();
        let targetClassId = input.classId;
        if (!targetClassId) {
          const [existingClass] = await ctx.db
            .select()
            .from(classes)
            .where(eq(classes.teacherId, ctx.user.id))
            .limit(1);
          if (existingClass) {
            targetClassId = existingClass.id;
          } else {
            targetClassId = crypto.randomUUID();
            await ctx.db.insert(classes).values({
              id: targetClassId,
              teacherId: ctx.user.id,
              name: `${ctx.user.name}'s Class`,
              joinCode: `H1-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
              courseLevel: "BOTH",
              createdAt: new Date(),
            });
          }
        }

        const [studentRow] = await ctx.db.select().from(user).where(eq(user.email, emailLower)).limit(1);
        if (studentRow) {
          await ctx.db
            .insert(classMembers)
            .values({
              id: crypto.randomUUID(),
              classId: targetClassId,
              studentId: studentRow.id,
              joinedAt: new Date(),
            })
            .onConflictDoNothing();
        }

        if (input.grantAccess) {
          await ctx.db
            .insert(studentAccessGrants)
            .values({
              id: crypto.randomUUID(),
              teacherId: ctx.user.id,
              studentEmail: emailLower,
              studentId: studentRow?.id ?? null,
              classId: targetClassId,
              courseScope: "ALL",
              status: "active",
              createdAt: new Date(),
            })
            .onConflictDoUpdate({
              target: [studentAccessGrants.teacherId, studentAccessGrants.studentEmail],
              set: { status: "active", classId: targetClassId, studentId: studentRow?.id ?? null },
            });
        }

        return { ok: true, linkedImmediately: Boolean(studentRow), studentEmail: emailLower };
      }),

    addTeacherByEmail: protectedProcedure
      .input(z.object({ teacherEmail: z.string().email() }))
      .mutation(async ({ ctx, input }) => {
        const emailLower = input.teacherEmail.trim().toLowerCase();
        const [teacherRow] = await ctx.db.select().from(user).where(eq(user.email, emailLower)).limit(1);
        if (
          !teacherRow ||
          (teacherRow.role !== "teacher" && teacherRow.role !== "admin" && teacherRow.role !== "super_admin")
        ) {
          throw new Error("No teacher account found with that email.");
        }

        let [teacherClass] = await ctx.db
          .select()
          .from(classes)
          .where(eq(classes.teacherId, teacherRow.id))
          .limit(1);

        if (!teacherClass) {
          const newId = crypto.randomUUID();
          await ctx.db.insert(classes).values({
            id: newId,
            teacherId: teacherRow.id,
            name: `${teacherRow.name}'s Class`,
            joinCode: `H1-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
            courseLevel: "BOTH",
            createdAt: new Date(),
          });
          [teacherClass] = await ctx.db.select().from(classes).where(eq(classes.id, newId)).limit(1);
        }

        if (teacherClass) {
          await ctx.db
            .insert(classMembers)
            .values({
              id: crypto.randomUUID(),
              classId: teacherClass.id,
              studentId: ctx.user.id,
              joinedAt: new Date(),
            })
            .onConflictDoNothing();
        }

        return { ok: true, teacherName: teacherRow.name, className: teacherClass?.name ?? "" };
      }),

    myTeachers: protectedProcedure.query(async ({ ctx }) => {
      const memberships = await ctx.db
        .select({
          classId: classes.id,
          className: classes.name,
          teacherName: user.name,
          teacherEmail: user.email,
        })
        .from(classMembers)
        .innerJoin(classes, eq(classMembers.classId, classes.id))
        .innerJoin(user, eq(classes.teacherId, user.id))
        .where(eq(classMembers.studentId, ctx.user.id));
      return memberships;
    }),

    myAssignments: protectedProcedure.query(async ({ ctx }) => {
      const memberships = await ctx.db
        .select({ classId: classMembers.classId })
        .from(classMembers)
        .where(eq(classMembers.studentId, ctx.user.id));

      if (memberships.length === 0) return [];
      const myProg = await ctx.db
        .select()
        .from(lessonProgress)
        .where(eq(lessonProgress.userId, ctx.user.id));

      const allAssigns = [];
      for (const m of memberships) {
        const rows = await ctx.db
          .select()
          .from(assignments)
          .where(eq(assignments.classId, m.classId))
          .orderBy(desc(assignments.createdAt));
        for (const a of rows) {
          const prog = myProg.find((p) => p.course === a.course && p.lessonNum === a.lessonNum);
          const isDone =
            a.skillType === "vocab"
              ? Boolean(prog?.vocabDone)
              : a.skillType === "grammar"
                ? Boolean(prog?.grammarDone)
                : a.skillType === "writing"
                  ? Boolean(prog?.writingDone)
                  : a.skillType === "video"
                    ? Boolean(prog?.videoDone)
                    : a.skillType === "quiz"
                      ? (prog?.quizScore ?? 0) >= 60
                      : Boolean(prog && (prog.quizScore >= 60 || (prog.vocabDone && prog.writingDone)));
          allAssigns.push({
            id: a.id,
            title: a.title,
            course: a.course,
            lessonNum: a.lessonNum,
            skillType: a.skillType,
            dueAt: a.dueAt,
            completed: isDone,
            quizScore: prog?.quizScore ?? 0,
          });
        }
      }
      return allAssigns;
    }),

    dashboardData: teacherProcedure.query(async ({ ctx }) => {
      const teacherClasses = await ctx.db
        .select()
        .from(classes)
        .where(eq(classes.teacherId, ctx.user.id));

      const classIds = teacherClasses.map((c) => c.id);
      const studentMap = new Map<
        string,
        {
          id: string;
          name: string;
          email: string;
          xp: number;
          streakDays: number;
          progress: Array<{
            course: string;
            lessonNum: number;
            vocabDone: boolean;
            writingDone: boolean;
            videoDone: boolean;
            quizScore: number;
            masteryStatus: string;
          }>;
        }
      >();

      for (const cid of classIds) {
        const members = await ctx.db
          .select({
            id: user.id,
            name: user.name,
            email: user.email,
            xp: user.xp,
            streakDays: user.streakDays,
          })
          .from(classMembers)
          .innerJoin(user, eq(classMembers.studentId, user.id))
          .where(eq(classMembers.classId, cid));

        for (const st of members) {
          if (!studentMap.has(st.id)) {
            const prog = await ctx.db
              .select({
                course: lessonProgress.course,
                lessonNum: lessonProgress.lessonNum,
                vocabDone: lessonProgress.vocabDone,
                writingDone: lessonProgress.writingDone,
                videoDone: lessonProgress.videoDone,
                quizScore: lessonProgress.quizScore,
                masteryStatus: lessonProgress.masteryStatus,
              })
              .from(lessonProgress)
              .where(eq(lessonProgress.userId, st.id));
            studentMap.set(st.id, { ...st, progress: prog });
          }
        }
      }

      const students = Array.from(studentMap.values());
      const assignmentList = [];
      for (const cid of classIds) {
        const rows = await ctx.db
          .select()
          .from(assignments)
          .where(eq(assignments.classId, cid))
          .orderBy(desc(assignments.createdAt));

        for (const a of rows) {
          const completedBy: string[] = [];
          const missingBy: string[] = [];
          for (const st of students) {
            const p = st.progress.find((pr) => pr.course === a.course && pr.lessonNum === a.lessonNum);
            const done =
              a.skillType === "vocab"
                ? Boolean(p?.vocabDone)
                : a.skillType === "writing"
                  ? Boolean(p?.writingDone)
                  : a.skillType === "video"
                    ? Boolean(p?.videoDone)
                    : a.skillType === "quiz"
                      ? (p?.quizScore ?? 0) >= 60
                      : Boolean(p && (p.quizScore >= 60 || (p.vocabDone && p.writingDone)));
            if (done) completedBy.push(st.name);
            else missingBy.push(st.name);
          }
          assignmentList.push({
            id: a.id,
            classId: a.classId,
            title: a.title,
            course: a.course,
            lessonNum: a.lessonNum,
            skillType: a.skillType,
            dueAt: a.dueAt,
            completedBy,
            missingBy,
          });
        }
      }

      return {
        classes: teacherClasses,
        students,
        assignments: assignmentList,
      };
    }),

    leaderboard: protectedProcedure.query(async ({ ctx }) => {
      return ctx.db
        .select({
          id: user.id,
          name: user.name,
          xp: user.xp,
          streakDays: user.streakDays,
        })
        .from(user)
        .where(eq(user.role, "student"))
        .orderBy(desc(user.xp))
        .limit(10);
    }),

    assignHomework: teacherProcedure
      .input(
        z.object({
          classId: z.string(),
          title: z.string().min(2),
          course: z.enum(["HSK1", "HSK2", "HSK3", "HSK4"]),
          lessonNum: z.number().int().min(1).max(15),
          skillType: z.enum(["full_lesson", "vocab", "grammar", "writing", "quiz", "video"]).default("full_lesson"),
          dueAtIso: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const id = crypto.randomUUID();
        await ctx.db.insert(assignments).values({
          id,
          classId: input.classId,
          teacherId: ctx.user.id,
          title: input.title,
          course: input.course,
          lessonNum: input.lessonNum,
          skillType: input.skillType,
          dueAt: input.dueAtIso ? new Date(input.dueAtIso) : null,
          createdAt: new Date(),
        });
        return { id };
      }),
  }),

  access: router({
    grantStudentAccess: teacherProcedure
      .input(
        z.object({
          studentEmail: z.string().email(),
          classId: z.string().optional(),
          courseScope: z.enum(["HSK1", "HSK2", "HSK3", "HSK4", "ALL"]).default("ALL"),
          note: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const emailLower = input.studentEmail.trim().toLowerCase();
        const [studentRow] = await ctx.db.select().from(user).where(eq(user.email, emailLower)).limit(1);

        await ctx.db
          .insert(studentAccessGrants)
          .values({
            id: crypto.randomUUID(),
            teacherId: ctx.user.id,
            studentEmail: emailLower,
            studentId: studentRow?.id ?? null,
            classId: input.classId ?? null,
            courseScope: input.courseScope,
            status: "active",
            note: input.note ?? null,
            createdAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [studentAccessGrants.teacherId, studentAccessGrants.studentEmail],
            set: {
              status: "active",
              courseScope: input.courseScope,
              studentId: studentRow?.id ?? null,
              classId: input.classId ?? null,
              note: input.note ?? null,
            },
          });

        return { ok: true, studentEmail: emailLower };
      }),

    revokeStudentAccess: teacherProcedure
      .input(z.object({ grantId: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await ctx.db
          .update(studentAccessGrants)
          .set({ status: "revoked" })
          .where(and(eq(studentAccessGrants.id, input.grantId), eq(studentAccessGrants.teacherId, ctx.user.id)));
        return { ok: true };
      }),

    listMyGrants: teacherProcedure.query(async ({ ctx }) => {
      return ctx.db
        .select()
        .from(studentAccessGrants)
        .where(eq(studentAccessGrants.teacherId, ctx.user.id))
        .orderBy(desc(studentAccessGrants.createdAt));
    }),

    checkMyAccess: protectedProcedure.query(async ({ ctx }) => {
      if (ctx.user.role === "teacher" || ctx.user.role === "admin" || ctx.user.role === "super_admin") {
        return { hasFullAccess: true, source: "teacher_role" as const, scope: "ALL" as const };
      }

      const [activeSub] = await ctx.db
        .select()
        .from(subscriptions)
        .where(and(eq(subscriptions.userId, ctx.user.id), eq(subscriptions.status, "active")))
        .limit(1);

      if (activeSub) {
        return { hasFullAccess: true, source: "razorpay_subscription" as const, scope: "ALL" as const };
      }

      const [grant] = await ctx.db
        .select()
        .from(studentAccessGrants)
        .where(
          and(
            eq(studentAccessGrants.status, "active"),
            or(
              eq(studentAccessGrants.studentId, ctx.user.id),
              eq(studentAccessGrants.studentEmail, ctx.user.email.toLowerCase())
            )
          )
        )
        .limit(1);

      if (grant) {
        return { hasFullAccess: true, source: "teacher_grant" as const, scope: grant.courseScope };
      }

      return { hasFullAccess: false, source: "free_preview" as const, scope: "PREVIEW" as const };
    }),
  }),

  billing: router({
    createSubscription: protectedProcedure
      .input(
        z.object({
          planId: z.string().optional(),
          planTier: z.enum(["student_monthly", "student_yearly", "teacher_pro"]),
        })
      )
      .mutation(async ({ ctx, input }) => {
        if (!ctx.razorpay) {
          throw new Error("Razorpay is not configured on the server.");
        }
        const resolvedPlanId = input.planId ?? ctx.razorpay.plans?.[input.planTier];
        if (!resolvedPlanId) {
          throw new Error(`Razorpay Plan ID not configured for ${input.planTier}.`);
        }
        const sub = await createRazorpaySubscription(ctx.razorpay, {
          planId: resolvedPlanId,
          notes: { userId: ctx.user.id, planTier: input.planTier },
        });
        const now = new Date();
        await ctx.db.insert(subscriptions).values({
          id: crypto.randomUUID(),
          userId: ctx.user.id,
          razorpaySubscriptionId: sub.id,
          planId: resolvedPlanId,
          planTier: input.planTier,
          status: "created",
          createdAt: now,
          updatedAt: now,
        });
        return {
          subscriptionId: sub.id,
          keyId: ctx.razorpay.keyId,
          shortUrl: sub.short_url,
        };
      }),

    verifyCheckoutSignature: protectedProcedure
      .input(
        z.object({
          razorpayPaymentId: z.string(),
          razorpaySubscriptionId: z.string(),
          razorpaySignature: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        if (!ctx.razorpay) {
          throw new Error("Razorpay is not configured on the server.");
        }
        const valid = await verifyRazorpaySignature(
          `${input.razorpayPaymentId}|${input.razorpaySubscriptionId}`,
          input.razorpaySignature,
          ctx.razorpay.keySecret
        );
        if (!valid) {
          throw new Error("Invalid Razorpay signature.");
        }
        await ctx.db
          .update(subscriptions)
          .set({ status: "active", updatedAt: new Date() })
          .where(
            and(
              eq(subscriptions.razorpaySubscriptionId, input.razorpaySubscriptionId),
              eq(subscriptions.userId, ctx.user.id)
            )
          );
        return { ok: true, status: "active" };
      }),

    mySubscription: protectedProcedure.query(async ({ ctx }) => {
      const [sub] = await ctx.db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.userId, ctx.user.id))
        .orderBy(desc(subscriptions.createdAt))
        .limit(1);
      return sub ?? null;
    }),
  }),

  admin: router({
    usageStats: adminProcedure.query(async ({ ctx }) => {
      const [totalUsers] = await ctx.db.select({ value: count() }).from(user);
      const [students] = await ctx.db.select({ value: count() }).from(user).where(eq(user.role, "student"));
      const [teachers] = await ctx.db.select({ value: count() }).from(user).where(eq(user.role, "teacher"));
      const [totalClasses] = await ctx.db.select({ value: count() }).from(classes);
      const [activeSubs] = await ctx.db
        .select({ value: count() })
        .from(subscriptions)
        .where(eq(subscriptions.status, "active"));
      const [activeGrants] = await ctx.db
        .select({ value: count() })
        .from(studentAccessGrants)
        .where(eq(studentAccessGrants.status, "active"));
      const [lessonsCompleted] = await ctx.db.select({ value: count() }).from(lessonProgress);
      const [flashcardCount] = await ctx.db.select({ value: count() }).from(flashcardReviews);
      const [paymentsCount] = await ctx.db
        .select({ value: count() })
        .from(payments)
        .where(eq(payments.status, "captured"));

      return {
        totalUsers: totalUsers?.value ?? 0,
        students: students?.value ?? 0,
        teachers: teachers?.value ?? 0,
        totalClasses: totalClasses?.value ?? 0,
        activeSubscriptions: activeSubs?.value ?? 0,
        activeGrants: activeGrants?.value ?? 0,
        lessonsCompleted: lessonsCompleted?.value ?? 0,
        flashcardReviews: flashcardCount?.value ?? 0,
        capturedPayments: paymentsCount?.value ?? 0,
      };
    }),

    revenueStats: superAdminProcedure.query(async ({ ctx }) => {
      const [grossRow] = await ctx.db
        .select({ total: sql<number>`coalesce(sum(${payments.amountInPaise}), 0)` })
        .from(payments)
        .where(eq(payments.status, "captured"));

      const [paidSubs] = await ctx.db
        .select({ value: count() })
        .from(subscriptions)
        .where(eq(subscriptions.status, "active"));

      const [paidBookings] = await ctx.db
        .select({ value: count() })
        .from(sessionBookings)
        .where(and(eq(sessionBookings.status, "confirmed"), isNotNull(sessionBookings.razorpayPaymentId)));

      const [freeGrants] = await ctx.db
        .select({ value: count() })
        .from(studentAccessGrants)
        .where(eq(studentAccessGrants.status, "active"));

      return {
        grossRevenueInr: Math.round((grossRow?.total ?? 0) / 100),
        paidSubscribers: paidSubs?.value ?? 0,
        paidSessionBookings: paidBookings?.value ?? 0,
        teacherGrantedSeats: freeGrants?.value ?? 0,
      };
    }),

    listUsers: superAdminProcedure.query(async ({ ctx }) => {
      return ctx.db
        .select({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          xp: user.xp,
          streakDays: user.streakDays,
          createdAt: user.createdAt,
        })
        .from(user)
        .orderBy(desc(user.createdAt))
        .limit(100);
    }),

    setUserRole: superAdminProcedure
      .input(
        z.object({
          userId: z.string(),
          role: z.enum(["student", "teacher", "admin", "super_admin"]),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await ctx.db
          .update(user)
          .set({ role: input.role, updatedAt: new Date() })
          .where(eq(user.id, input.userId));
        return { ok: true };
      }),
  }),

  mooc: router({
    saveLessonVideo: teacherProcedure
      .input(
        z.object({
          course: z.enum(["HSK1", "HSK2", "HSK3", "HSK4"]),
          lessonNum: z.number().int().min(1).max(15),
          title: z.string().min(2),
          instructions: z.string().optional(),
          externalUrl: z.string().url().optional(),
          r2ObjectKey: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const id = crypto.randomUUID();
        await ctx.db.insert(videoLessons).values({
          id,
          teacherId: ctx.user.id,
          course: input.course,
          lessonNum: input.lessonNum,
          title: input.title,
          instructions: input.instructions ?? null,
          externalUrl: input.externalUrl ?? null,
          r2ObjectKey: input.r2ObjectKey ?? null,
          createdAt: new Date(),
        });
        return { id };
      }),

    getLessonVideos: publicProcedure
      .input(z.object({ course: z.enum(["HSK1", "HSK2", "HSK3", "HSK4"]), lessonNum: z.number().int().min(1).max(20) }))
      .query(async ({ ctx, input }) => {
        if (!ctx.db) return [];
        return ctx.db
          .select()
          .from(videoLessons)
          .where(and(eq(videoLessons.course, input.course), eq(videoLessons.lessonNum, input.lessonNum)))
          .orderBy(desc(videoLessons.createdAt));
      }),

    createMooc: teacherProcedure
      .input(
        z.object({
          title: z.string().min(2),
          subtitle: z.string().optional(),
          level: z.string().default("Beginner"),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const slugBase = input.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
        const slug = `${slugBase || "course"}-${Math.random().toString(36).slice(2, 6)}`;
        const id = crypto.randomUUID();
        await ctx.db.insert(moocs).values({
          id,
          teacherId: ctx.user.id,
          slug,
          title: input.title,
          subtitle: input.subtitle ?? null,
          level: input.level,
          isPublished: true,
          createdAt: new Date(),
        });
        return { id, slug };
      }),

    addMoocModule: teacherProcedure
      .input(
        z.object({
          moocId: z.string(),
          orderIndex: z.number().int().min(1).default(1),
          title: z.string().min(2),
          instructions: z.string().optional(),
          externalUrl: z.string().optional(),
          r2ObjectKey: z.string().optional(),
          isFreePreview: z.boolean().default(false),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const id = crypto.randomUUID();
        await ctx.db.insert(moocModules).values({
          id,
          moocId: input.moocId,
          orderIndex: input.orderIndex,
          title: input.title,
          instructions: input.instructions ?? null,
          externalUrl: input.externalUrl ?? null,
          r2ObjectKey: input.r2ObjectKey ?? null,
          isFreePreview: input.isFreePreview,
          createdAt: new Date(),
        });
        return { id };
      }),

    listMoocs: publicProcedure.query(async ({ ctx }) => {
      if (!ctx.db) return [];
      return ctx.db.select().from(moocs).where(eq(moocs.isPublished, true)).orderBy(desc(moocs.createdAt));
    }),

    getMoocBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ ctx, input }) => {
        if (!ctx.db) return null;
        const [course] = await ctx.db.select().from(moocs).where(eq(moocs.slug, input.slug)).limit(1);
        if (!course) return null;
        const modules = await ctx.db
          .select()
          .from(moocModules)
          .where(eq(moocModules.moocId, course.id));
        modules.sort((a, b) => a.orderIndex - b.orderIndex);
        return { course, modules };
      }),
  }),

  assessment: router({
    submitAttempt: protectedProcedure
      .input(
        z.object({
          moocSlug: z.string().default("placement"),
          scorePercent: z.number().int().min(0).max(100),
          totalQuestions: z.number().int().min(1),
          correctAnswers: z.number().int().min(0),
          recommendedLevel: z.string(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const id = crypto.randomUUID();
        await ctx.db.insert(assessmentAttempts).values({
          id,
          userId: ctx.user.id,
          moocSlug: input.moocSlug,
          scorePercent: input.scorePercent,
          totalQuestions: input.totalQuestions,
          correctAnswers: input.correctAnswers,
          recommendedLevel: input.recommendedLevel,
          createdAt: new Date(),
        });
        return { id };
      }),

    myAttempts: protectedProcedure.query(async ({ ctx }) => {
      return ctx.db
        .select()
        .from(assessmentAttempts)
        .where(eq(assessmentAttempts.userId, ctx.user.id))
        .orderBy(desc(assessmentAttempts.createdAt));
    }),
  }),

  coupons: router({
    create: teacherProcedure
      .input(z.object({ code: z.string().min(3).max(24), discountPercent: z.number().int().min(5).max(90) }))
      .mutation(async ({ ctx, input }) => {
        const cleanCode = input.code.trim().toUpperCase();
        const id = crypto.randomUUID();
        await ctx.db.insert(coupons).values({
          id,
          teacherId: ctx.user.id,
          code: cleanCode,
          discountPercent: input.discountPercent,
          isActive: true,
          createdAt: new Date(),
        });
        return { id, code: cleanCode, discountPercent: input.discountPercent };
      }),

    listMine: teacherProcedure.query(async ({ ctx }) => {
      return ctx.db.select().from(coupons).where(eq(coupons.teacherId, ctx.user.id)).orderBy(desc(coupons.createdAt));
    }),

    validate: publicProcedure
      .input(z.object({ code: z.string().min(2) }))
      .query(async ({ ctx, input }) => {
        if (!ctx.db) return null;
        const [c] = await ctx.db
          .select()
          .from(coupons)
          .where(and(eq(coupons.code, input.code.trim().toUpperCase()), eq(coupons.isActive, true)))
          .limit(1);
        return c ? { code: c.code, discountPercent: c.discountPercent } : null;
      }),
  }),

  sessions: router({
    createSession: teacherProcedure
      .input(
        z.object({
          title: z.string().min(2),
          sessionType: z.enum(["webinar", "group_tuition", "one_on_one"]),
          description: z.string().optional(),
          scheduledAtIso: z.string(),
          durationMin: z.number().int().min(15).max(240).default(60),
          priceInRupees: z.number().min(0).default(0),
          maxSeats: z.number().int().min(1).max(500).default(30),
          meetingUrl: z.string().optional(),
          prerecordedUrl: z.string().optional(),
          includesSoftware: z.boolean().default(true),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const id = crypto.randomUUID();
        await ctx.db.insert(liveSessions).values({
          id,
          teacherId: ctx.user.id,
          title: input.title,
          sessionType: input.sessionType,
          description: input.description ?? null,
          scheduledAt: new Date(input.scheduledAtIso),
          durationMin: input.durationMin,
          priceInPaise: Math.round(input.priceInRupees * 100),
          maxSeats: input.sessionType === "one_on_one" ? 1 : input.maxSeats,
          meetingUrl: input.meetingUrl ?? null,
          prerecordedUrl: input.prerecordedUrl ?? null,
          includesSoftware: input.includesSoftware,
          status: "open",
          createdAt: new Date(),
        });
        return { id };
      }),

    listPublic: publicProcedure.query(async ({ ctx }) => {
      if (!ctx.db) return [];
      return ctx.db
        .select({
          id: liveSessions.id,
          title: liveSessions.title,
          sessionType: liveSessions.sessionType,
          description: liveSessions.description,
          scheduledAt: liveSessions.scheduledAt,
          durationMin: liveSessions.durationMin,
          priceInPaise: liveSessions.priceInPaise,
          maxSeats: liveSessions.maxSeats,
          prerecordedUrl: liveSessions.prerecordedUrl,
          includesSoftware: liveSessions.includesSoftware,
          status: liveSessions.status,
          teacherName: user.name,
        })
        .from(liveSessions)
        .innerJoin(user, eq(liveSessions.teacherId, user.id))
        .where(eq(liveSessions.status, "open"))
        .orderBy(desc(liveSessions.scheduledAt));
    }),

    bookSession: protectedProcedure
      .input(z.object({ sessionId: z.string(), razorpayPaymentId: z.string().optional() }))
      .mutation(async ({ ctx, input }) => {
        await ctx.db
          .insert(sessionBookings)
          .values({
            id: crypto.randomUUID(),
            sessionId: input.sessionId,
            studentId: ctx.user.id,
            razorpayPaymentId: input.razorpayPaymentId ?? null,
            status: "confirmed",
            createdAt: new Date(),
          })
          .onConflictDoNothing();
        return { ok: true };
      }),

    createBookingOrder: protectedProcedure
      .input(z.object({ sessionId: z.string(), couponCode: z.string().optional() }))
      .mutation(async ({ ctx, input }) => {
        const [sess] = await ctx.db
          .select()
          .from(liveSessions)
          .where(eq(liveSessions.id, input.sessionId))
          .limit(1);
        if (!sess) throw new Error("Live session not found.");

        let finalAmountPaise = sess.priceInPaise;
        let appliedCoupon: string | undefined;
        if (finalAmountPaise > 0 && input.couponCode?.trim()) {
          const [cpn] = await ctx.db
            .select()
            .from(coupons)
            .where(and(eq(coupons.code, input.couponCode.trim().toUpperCase()), eq(coupons.isActive, true)))
            .limit(1);
          if (cpn) {
            finalAmountPaise = Math.max(100, Math.round((finalAmountPaise * (100 - cpn.discountPercent)) / 100));
            appliedCoupon = cpn.code;
            await ctx.db
              .update(coupons)
              .set({ usesCount: cpn.usesCount + 1 })
              .where(eq(coupons.id, cpn.id));
          }
        }

        if (finalAmountPaise <= 0) {
          await ctx.db
            .insert(sessionBookings)
            .values({
              id: crypto.randomUUID(),
              sessionId: sess.id,
              studentId: ctx.user.id,
              status: "confirmed",
              createdAt: new Date(),
            })
            .onConflictDoNothing();
          return { free: true as const };
        }

        if (!ctx.razorpay) {
          throw new Error("Razorpay is not configured on the server.");
        }

        const order = await createRazorpayOrder(ctx.razorpay, {
          amountInPaise: finalAmountPaise,
          receipt: `sess_${sess.id.slice(0, 8)}_${Date.now()}`,
          notes: { sessionId: sess.id, userId: ctx.user.id, ...(appliedCoupon ? { coupon: appliedCoupon } : {}) },
        });

        return {
          free: false as const,
          orderId: order.id,
          amountInPaise: order.amount,
          currency: order.currency,
          keyId: ctx.razorpay.keyId,
          title: sess.title,
          appliedCoupon,
        };
      }),

    verifyBookingPayment: protectedProcedure
      .input(
        z.object({
          sessionId: z.string(),
          razorpayOrderId: z.string(),
          razorpayPaymentId: z.string(),
          razorpaySignature: z.string(),
          amountInPaise: z.number().int().positive(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        if (!ctx.razorpay) {
          throw new Error("Razorpay is not configured on the server.");
        }
        const valid = await verifyRazorpaySignature(
          `${input.razorpayOrderId}|${input.razorpayPaymentId}`,
          input.razorpaySignature,
          ctx.razorpay.keySecret
        );
        if (!valid) {
          throw new Error("Invalid Razorpay payment signature.");
        }

        await ctx.db
          .insert(payments)
          .values({
            id: crypto.randomUUID(),
            userId: ctx.user.id,
            razorpayPaymentId: input.razorpayPaymentId,
            razorpayOrderId: input.razorpayOrderId,
            amountInPaise: input.amountInPaise,
            currency: "INR",
            status: "captured",
            createdAt: new Date(),
          })
          .onConflictDoNothing();

        await ctx.db
          .insert(sessionBookings)
          .values({
            id: crypto.randomUUID(),
            sessionId: input.sessionId,
            studentId: ctx.user.id,
            razorpayPaymentId: input.razorpayPaymentId,
            status: "confirmed",
            createdAt: new Date(),
          })
          .onConflictDoNothing();

        // Automatically grant free software access when booking includes software
        const [sess] = await ctx.db
          .select()
          .from(liveSessions)
          .where(eq(liveSessions.id, input.sessionId))
          .limit(1);
        if (sess?.includesSoftware) {
          await ctx.db
            .insert(studentAccessGrants)
            .values({
              id: crypto.randomUUID(),
              teacherId: sess.teacherId,
              studentEmail: ctx.user.email.toLowerCase(),
              studentId: ctx.user.id,
              courseScope: "ALL",
              status: "active",
              note: `Included with ${sess.title}`,
              createdAt: new Date(),
            })
            .onConflictDoUpdate({
              target: [studentAccessGrants.teacherId, studentAccessGrants.studentEmail],
              set: { status: "active", studentId: ctx.user.id, courseScope: "ALL" },
            });
        }

        return { ok: true };
      }),
  }),

  progress: router({
    myProgress: protectedProcedure.query(async ({ ctx }) => {
      return ctx.db.select().from(lessonProgress).where(eq(lessonProgress.userId, ctx.user.id));
    }),
    saveLessonStep: protectedProcedure
      .input(
        z.object({
          course: z.enum(["HSK1", "HSK2", "HSK3", "HSK4"]),
          lessonNum: z.number().int().min(1).max(15),
          step: z.enum(["vocabDone", "dialogueDone", "grammarDone", "writingDone", "videoDone"]),
          quizScore: z.number().int().min(0).max(100).optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const [existing] = await ctx.db
          .select()
          .from(lessonProgress)
          .where(
            and(
              eq(lessonProgress.userId, ctx.user.id),
              eq(lessonProgress.course, input.course),
              eq(lessonProgress.lessonNum, input.lessonNum)
            )
          )
          .limit(1);

        const now = new Date();
        const masteryStatus =
          input.quizScore !== undefined
            ? input.quizScore >= 80
              ? "mastered"
              : input.quizScore >= 50
                ? "practicing"
                : "needs_help"
            : existing?.masteryStatus ?? "practicing";

        if (!existing) {
          await ctx.db.insert(lessonProgress).values({
            id: crypto.randomUUID(),
            userId: ctx.user.id,
            course: input.course,
            lessonNum: input.lessonNum,
            [input.step]: true,
            quizScore: input.quizScore ?? 0,
            masteryStatus,
            updatedAt: now,
          });
        } else {
          await ctx.db
            .update(lessonProgress)
            .set({
              [input.step]: true,
              quizScore: input.quizScore ?? existing.quizScore,
              masteryStatus,
              updatedAt: now,
            })
            .where(eq(lessonProgress.id, existing.id));
        }
        return { ok: true, masteryStatus };
      }),
  }),
});

export type AppRouter = typeof appRouter;
