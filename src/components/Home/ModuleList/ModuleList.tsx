"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ModuleItem } from "@/types/module";
import { useAuth } from "@/lib/auth";
import Link from "next/link";
import ModuleCard from "./ModuleCard/ModuleCard";
import CategoryFilter from "@/components/common/CategoryFilter/CategoryFilter";

const ModuleList: React.FC = () => {
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [lockedCount, setLockedCount] = useState(0);

  type ApiCollection<T> = {
    data: T[];
    lockedCount?: number;
    meta?: unknown;
  };

  useEffect(() => {
    const ac = new AbortController();
    async function fetchModules() {
      try {
        const res = await fetch("/api/modules", { signal: ac.signal });
        if (!res.ok) throw new Error("Unable to load modules");

        const json = (await res.json()) as ApiCollection<ModuleItem>;
        const items: ModuleItem[] = Array.isArray(json.data) ? json.data : [];
        setLockedCount(json.lockedCount ?? 0);

        items.sort(
          (a, b) =>
            new Date(b.createdAt || "").getTime() -
            new Date(a.createdAt || "").getTime()
        );
        setModules(items);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;

        if (err instanceof Error) {
          console.error("Failed to fetch modules:", err.message);
        } else {
          console.error("Failed to fetch modules:", err);
        }

        setModules([]);
      } finally {
        setLoading(false);
      }
    }

    fetchModules();
    return () => ac.abort();
  }, []);

  const allCourses = useMemo(() => {
    const s = new Set<string>();
    modules.forEach((m) => {
      if (m.course?.title) s.add(m.course.title);
    });
    return Array.from(s).sort();
  }, [modules]);

  const filteredModules = useMemo(() => {
    if (selectedCourse === "all") return modules;
    return modules.filter((m) => m.course?.title === selectedCourse);
  }, [modules, selectedCourse]);

  if (loading)
    return <div className="text-center py-12">Loading modules...</div>;

  if (modules.length === 0) {
    return (
      <section className="px-4 py-12 container mx-auto">
        <div className="text-center py-20">
          <div className="mb-6">
            <svg
              className="w-24 h-24 mx-auto text-muted-foreground/40"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
          </div>
          <h3 className="text-3xl font-bold mb-3">Coming Soon!</h3>
          <p className="text-muted-foreground text-lg mb-2">
            We&apos;re preparing exciting modules for you.
          </p>
          <p className="text-muted-foreground">
            Check back soon to start building amazing projects!
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 py-12 container mx-auto">
      <h3 className="text-2xl md:text-4xl font-bold text-center mb-2">
        All Modules
      </h3>
      <p className="text-muted-foreground text-center mb-8">
        Explore course modules and watch public class previews.
      </p>
      {lockedCount > 0 && user?.role !== "student" && user?.role !== "developer" && user?.role !== "admin" && (
        <div className="mb-8 rounded-lg bg-blue-50 p-5 text-center">
          <p className="font-medium">{lockedCount} full class{lockedCount === 1 ? "" : "es"} are available to students.</p>
          {user ? (
            <p className="mt-2 text-sm">Ask an admin to assign the Student role for full access.</p>
          ) : (
            <Link href="/signup" className="mt-2 inline-block text-blue-700 underline">
              Sign up and choose Student
            </Link>
          )}
        </div>
      )}

      <CategoryFilter
        categories={allCourses}
        selectedCategory={selectedCourse}
        onCategoryChange={setSelectedCourse}
      />

      {filteredModules.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          No modules found for this course.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-8">
          {filteredModules.map((mod) => (
            <ModuleCard key={mod.id} module={mod} />
          ))}
        </div>
      )}
    </section>
  );
};

export default ModuleList;
