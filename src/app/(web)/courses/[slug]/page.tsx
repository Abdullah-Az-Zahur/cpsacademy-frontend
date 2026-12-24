"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  LockKeyhole,
  Play,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import type { CourseItem } from "@/types/course";
import type { ClassItem, ModuleItem } from "@/types/module";
import { getCourseDescription } from "@/utils/course";
import { getYoutubeEmbedUrl } from "@/utils/youtube";

type CoursesResponse = { data?: CourseItem[] };
type ModulesResponse = { data?: ModuleItem[] };
type PageState = "loading" | "ready" | "notFound" | "error";

function orderedByCreation<T extends { createdAt?: string }>(items: T[]) {
  return [...items].sort(
    (first, second) =>
      new Date(first.createdAt || 0).getTime() -
      new Date(second.createdAt || 0).getTime()
  );
}

function ClassLesson({
  lesson,
  playing,
  onPlay,
}: {
  lesson: ClassItem;
  playing: boolean;
  onPlay: () => void;
}) {
  const embedUrl = lesson.videoUrl ? getYoutubeEmbedUrl(lesson.videoUrl) : null;

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-3 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-semibold text-gray-900">{lesson.title || "Class recording"}</h4>
            {lesson.isPublic && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                Preview
              </span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            {typeof lesson.duration === "number" && lesson.duration > 0
              ? `${lesson.duration} min`
              : "Video lesson"}
          </p>
        </div>
        {embedUrl && !playing && (
          <button
            type="button"
            onClick={onPlay}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-gray-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            Watch class
          </button>
        )}
        {!embedUrl && (
          <span className="text-xs text-gray-400">Video link unavailable</span>
        )}
      </div>
      {playing && embedUrl && (
        <div className="mt-4 aspect-video overflow-hidden rounded-lg bg-black">
          <iframe
            src={embedUrl}
            title={lesson.title || "Course class"}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      )}
    </article>
  );
}

export default function CoursePage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const { user } = useAuth();
  const [pageState, setPageState] = useState<PageState>("loading");
  const [course, setCourse] = useState<CourseItem | null>(null);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadCourse() {
      setPageState("loading");
      setErrorMessage("");
      try {
        const [coursesResponse, modulesResponse] = await Promise.all([
          fetch("/api/courses", { signal: controller.signal }),
          fetch("/api/modules", { signal: controller.signal }),
        ]);
        if (!coursesResponse.ok || !modulesResponse.ok) {
          throw new Error("Course information could not be loaded.");
        }

        const [coursesResult, modulesResult] = (await Promise.all([
          coursesResponse.json(),
          modulesResponse.json(),
        ])) as [CoursesResponse, ModulesResponse];
        const foundCourse = (coursesResult.data ?? []).find(
          (item) =>
            item.slug === slug ||
            item.id === slug ||
            item.documentId === slug
        );
        if (!foundCourse) {
          setCourse(null);
          setModules([]);
          setPageState("notFound");
          return;
        }

        const courseModules = (modulesResult.data ?? [])
          .filter(
            (module) =>
              module.course?.slug === foundCourse.slug ||
              module.course?.id === foundCourse.id ||
              module.course?.documentId === foundCourse.id
          )
          .map((module) => ({
            ...module,
            classes: orderedByCreation(module.classes ?? []),
          }));
        setCourse(foundCourse);
        setModules(orderedByCreation(courseModules));
        setPageState("ready");
      } catch (loadError: unknown) {
        if (loadError instanceof DOMException && loadError.name === "AbortError") return;
        console.error("Could not load course details:", loadError);
        setErrorMessage(
          loadError instanceof Error
            ? loadError.message
            : "Course information could not be loaded."
        );
        setPageState("error");
      }
    }

    void loadCourse();
    return () => controller.abort();
  }, [slug]);

  const counts = useMemo(() => {
    const availableClasses = modules.reduce(
      (total, module) => total + (module.classes?.length ?? 0),
      0
    );
    const lockedClasses = modules.reduce(
      (total, module) => total + (module.lockedClassCount ?? 0),
      0
    );
    const totalDuration = modules.reduce(
      (total, module) =>
        total +
        (module.classes ?? []).reduce(
          (classTotal, lesson) => classTotal + (lesson.duration ?? 0),
          0
        ),
      0
    );
    return { availableClasses, lockedClasses, totalDuration };
  }, [modules]);

  if (pageState === "loading") {
    return (
      <main className="container mx-auto min-h-[60vh] px-4 py-16">
        <div className="mx-auto max-w-5xl animate-pulse">
          <div className="h-72 rounded-3xl bg-gray-100" />
          <div className="mt-8 h-8 w-1/3 rounded bg-gray-100" />
          <div className="mt-4 h-28 rounded-2xl bg-gray-100" />
        </div>
      </main>
    );
  }

  if (pageState === "notFound") {
    return (
      <main className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
        <BookOpen className="h-12 w-12 text-gray-400" aria-hidden="true" />
        <h1 className="mt-5 text-2xl font-bold text-gray-950">Course not found</h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-gray-600">
          This course may have been removed or its link may have changed.
        </p>
        <Link
          href="/#courses"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Browse courses
        </Link>
      </main>
    );
  }

  if (pageState === "error" || !course) {
    return (
      <main className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-950">Course unavailable right now</h1>
        <p role="alert" className="mt-2 max-w-lg text-sm text-gray-600">{errorMessage}</p>
        <Link href="/#courses" className="mt-6 text-sm font-semibold text-primary hover:underline">
          Browse all courses
        </Link>
      </main>
    );
  }

  const coverImage =
    course.coverImage?.formats?.large?.url ||
    course.coverImage?.formats?.medium?.url ||
    course.coverImage?.url;
  const description = getCourseDescription(course.shortDescription);

  return (
    <main className="bg-white">
      <section className="relative isolate overflow-hidden bg-slate-950 text-white">
        {coverImage && (
          <Image
            src={coverImage}
            alt=""
            fill
            priority
            sizes="100vw"
            className="absolute inset-0 -z-20 object-cover opacity-30"
            unoptimized
          />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-slate-950 via-slate-950/90 to-indigo-950/90" />
        <div className="container mx-auto px-4 pb-14 pt-8 md:pb-20 md:pt-10">
          <Link
            href="/#courses"
            className="inline-flex items-center gap-2 text-sm text-white/75 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All courses
          </Link>
          <div className="mt-10 grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/90">
                  CPS Academy
                </span>
                {course.level && (
                  <span className="rounded-full bg-indigo-400/20 px-3 py-1 text-xs font-semibold text-indigo-100">
                    {course.level}
                  </span>
                )}
              </div>
              <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
                {course.title || "Course"}
              </h1>
              <p className="mt-5 max-w-2xl whitespace-pre-line text-base leading-7 text-slate-200">
                {description || "Explore the modules and class previews included in this learning path."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="rounded-xl bg-black/10 p-3">
                <p className="text-2xl font-bold">{modules.length}</p>
                <p className="mt-1 text-xs text-slate-300">Modules</p>
              </div>
              <div className="rounded-xl bg-black/10 p-3">
                <p className="text-2xl font-bold">{counts.availableClasses}</p>
                <p className="mt-1 text-xs text-slate-300">Available classes</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto grid gap-8 px-4 py-10 md:py-14 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">Course curriculum</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-gray-950">Modules & classes</h2>
            </div>
            <span className="hidden text-sm text-gray-500 sm:block">
              {counts.availableClasses + counts.lockedClasses} total classes
            </span>
          </div>

          {modules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center">
              <BookOpen className="mx-auto h-9 w-9 text-gray-400" aria-hidden="true" />
              <h3 className="mt-4 font-semibold text-gray-900">Course content is being prepared</h3>
              <p className="mt-2 text-sm text-gray-600">
                Modules will appear here when the course team adds them.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {modules.map((module, index) => {
                const lessons = module.classes ?? [];
                return (
                  <details
                    key={module.id}
                    open={index === 0}
                    className="group rounded-2xl border border-gray-200 bg-white shadow-sm open:shadow-md"
                  >
                    <summary className="flex cursor-pointer list-none items-center gap-4 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-gray-950">{module.title || "Untitled module"}</span>
                        <span className="mt-1 block text-xs text-gray-500">
                          {lessons.length} available {lessons.length === 1 ? "class" : "classes"}
                          {module.level ? ` · ${module.level}` : ""}
                        </span>
                      </span>
                      <span className="text-xs text-gray-500">
                        {module.lockedClassCount ? `${module.lockedClassCount} locked` : ""}
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 rotate-90 text-gray-400 transition group-open:rotate-[270deg]" aria-hidden="true" />
                    </summary>
                    <div className="space-y-3 border-t border-gray-100 px-4 py-4 sm:px-5">
                      {module.description && (
                        <p className="mb-4 text-sm leading-6 text-gray-600">{module.description}</p>
                      )}
                      {lessons.map((lesson) => (
                        <ClassLesson
                          key={lesson.id}
                          lesson={lesson}
                          playing={activeLessonId === lesson.id}
                          onPlay={() => setActiveLessonId(lesson.id)}
                        />
                      ))}
                      {module.lockedClassCount ? (
                        <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <p>
                            {module.lockedClassCount} more {module.lockedClassCount === 1 ? "class is" : "classes are"} available with student access.
                          </p>
                        </div>
                      ) : lessons.length === 0 ? (
                        <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                          No class recordings have been added to this module yet.
                        </p>
                      ) : null}
                    </div>
                  </details>
                );
              })}
            </div>
          )}
        </div>

        <aside className="h-fit space-y-4 lg:sticky lg:top-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-gray-950">Course overview</h2>
            <ul className="mt-4 space-y-3 text-sm text-gray-600">
              <li className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2"><BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />Modules</span>
                <span className="font-semibold text-gray-900">{modules.length}</span>
              </li>
              <li className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2"><Play className="h-4 w-4 text-primary" aria-hidden="true" />Available classes</span>
                <span className="font-semibold text-gray-900">{counts.availableClasses}</span>
              </li>
              {counts.totalDuration > 0 && (
                <li className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2"><Clock3 className="h-4 w-4 text-primary" aria-hidden="true" />Available video time</span>
                  <span className="font-semibold text-gray-900">{counts.totalDuration} min</span>
                </li>
              )}
              {course.level && (
                <li className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2"><GraduationCap className="h-4 w-4 text-primary" aria-hidden="true" />Level</span>
                  <span className="font-semibold text-gray-900">{course.level}</span>
                </li>
              )}
            </ul>
          </div>

          {counts.lockedClasses > 0 && (
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
              <div className="flex items-center gap-2 font-semibold text-indigo-950">
                <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                Student classes available
              </div>
              <p className="mt-2 text-sm leading-6 text-indigo-900/80">
                {counts.lockedClasses} additional {counts.lockedClasses === 1 ? "class is" : "classes are"} reserved for students. Public preview lessons above are open to everyone.
              </p>
              {!user ? (
                <Link
                  href="/signup"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                >
                  Sign up for student access
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : user.role === "normal_user" ? (
                <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-indigo-900/80">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  Ask an administrator to assign the Student role to your account.
                </p>
              ) : null}
            </div>
          )}

          <Link href="/#courses" className="inline-flex items-center gap-2 px-1 text-sm font-semibold text-primary hover:underline">
            Explore other courses
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </aside>
      </section>
    </main>
  );
}
