import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { ALL_LESSONS, HSK1_LESSONS, HSK2_LESSONS, getLesson } from "@hsk/curriculum";
import { assignments, classMembers, classes, lessonProgress } from "@hsk/db";
import { protectedProcedure, publicProcedure, router, teacherProcedure } from "./trpc";

export const appRouter = router({
  curriculum: router({
    list: publicProcedure
      .input(z.object({ course: z.enum(["HSK1", "HSK2", "ALL"]).default("ALL") }).optional())
      .query(({ input }) => {
        const c = input?.course ?? "ALL";
        const source = c === "HSK1" ? HSK1_LESSONS : c === "HSK2" ? HSK2_LESSONS : ALL_LESSONS;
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
      .input(z.object({ course: z.enum(["HSK1", "HSK2"]), lessonNum: z.number().int().min(1).max(15) }))
      .query(({ input }) => {
        return getLesson(input.course, input.lessonNum) ?? null;
      }),
  }),

  classroom: router({
    createClass: teacherProcedure
      .input(z.object({ name: z.string().min(2), courseLevel: z.enum(["HSK1", "HSK2", "BOTH"]).default("HSK1") }))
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

    assignHomework: teacherProcedure
      .input(
        z.object({
          classId: z.string(),
          title: z.string().min(2),
          course: z.enum(["HSK1", "HSK2"]),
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

  progress: router({
    myProgress: protectedProcedure.query(async ({ ctx }) => {
      return ctx.db.select().from(lessonProgress).where(eq(lessonProgress.userId, ctx.user.id));
    }),
    saveLessonStep: protectedProcedure
      .input(
        z.object({
          course: z.enum(["HSK1", "HSK2"]),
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
