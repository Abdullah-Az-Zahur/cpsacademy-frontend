"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, Search, Sparkles } from "lucide-react";
import { CourseItem } from "@/types/course";
import CourseCard from "./CourseCard/CourseCard";

const CourseList: React.FC = () => {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("All levels");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function fetchCourses() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/courses", { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load courses");
        const result = (await response.json()) as { data?: CourseItem[] };
        const data = Array.isArray(result.data) ? result.data : [];
        data.sort(
          (a, b) =>
            new Date(b.createdAt || "").getTime() -
            new Date(a.createdAt || "").getTime()
        );
        setCourses(data);
      } catch (fetchError: unknown) {
        if (fetchError instanceof DOMException && fetchError.name === "AbortError") return;
        console.error("Error fetching courses:", fetchError);
        setError(fetchError instanceof Error ? fetchError.message : "Unable to load courses");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void fetchCourses();
    return () => controller.abort();
  }, [reloadKey]);

  const levels = useMemo(
    () => [
      "All levels",
      ...new Set(
        courses
          .map((course) => course.level)
          .filter((level): level is string => Boolean(level))
      ),
    ],
    [courses]
  );
  const filteredCourses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesLevel = selectedLevel === "All levels" || course.level === selectedLevel;
      const searchableText =
        `${course.title ?? ""} ${course.slug ?? ""} ${course.level ?? ""}`.toLowerCase();
      return matchesLevel && (!normalizedQuery || searchableText.includes(normalizedQuery));
    });
  }, [courses, query, selectedLevel]);

  return (
    <section id="courses" className="container mx-auto px-4 py-16 md:py-20">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Learn at your own pace
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-gray-950 md:text-4xl">
          Find your next course
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-gray-600 md:text-base">
          Browse available courses, compare levels, and explore modules and class previews.
        </p>
      </div>

      <div className="mb-7 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search courses..."
            aria-label="Search courses"
            className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15"
          />
        </div>
        <label className="flex items-center gap-3 text-sm text-gray-600">
          <span className="shrink-0">Level</span>
          <select
            value={selectedLevel}
            onChange={(event) => setSelectedLevel(event.target.value)}
            className="h-11 min-w-40 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
          >
            {levels.map((level) => <option key={level}>{level}</option>)}
          </select>
        </label>
      </div>

      <div className="mb-4 flex items-center justify-between text-sm text-gray-500">
        <span className="inline-flex items-center gap-2">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          {loading
            ? "Loading courses..."
            : `${filteredCourses.length} ${filteredCourses.length === 1 ? "course" : "courses"}`}
        </span>
        {(query || selectedLevel !== "All levels") && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedLevel("All levels");
            }}
            className="font-medium text-primary hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="animate-pulse overflow-hidden rounded-2xl border border-gray-200 bg-white"
            >
              <div className="h-48 bg-gray-100" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-2/3 rounded bg-gray-100" />
                <div className="h-4 w-full rounded bg-gray-100" />
                <div className="h-4 w-1/2 rounded bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
          <p className="font-semibold text-red-800">Courses could not be loaded</p>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((current) => current + 1)}
            className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-6 py-14 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-gray-400" aria-hidden="true" />
          <h3 className="mt-4 text-lg font-semibold text-gray-900">
            {courses.length === 0 ? "Courses are on the way" : "No matching courses"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">
            {courses.length === 0
              ? "New learning paths will appear here as soon as they are added."
              : "Try another search or choose a different level."}
          </p>
          {courses.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedLevel("All levels");
              }}
              className="mt-4 text-sm font-semibold text-primary hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </section>
  );
};

export default CourseList;
