"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

type Course = {
  id: string;
  title: string;
  slug: string;
  level?: string;
  coverImage?: { url?: string };
  shortDescription?: { children?: { text?: string }[] }[];
};
type ModuleRecord = {
  id: string;
  title: string;
  description?: string;
  level?: string;
  course?: { id: string; title: string };
};

export default function CourseModuleManager() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [modules, setModules] = useState<ModuleRecord[]>([]);
  const [courseTitle, setCourseTitle] = useState("");
  const [courseLevel, setCourseLevel] = useState(LEVELS[0]);
  const [courseDescription, setCourseDescription] = useState("");
  const [courseImage, setCourseImage] = useState("");
  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleDescription, setModuleDescription] = useState("");
  const [moduleLevel, setModuleLevel] = useState(LEVELS[0]);
  const [courseId, setCourseId] = useState("");
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [message, setMessage] = useState("");

  async function loadContent() {
    setLoading(true);
    try {
      const [courseResponse, moduleResponse] = await Promise.all([
        fetch("/api/courses"),
        fetch("/api/modules"),
      ]);
      const courseResult = (await courseResponse.json()) as { data?: Course[]; error?: string };
      const moduleResult = (await moduleResponse.json()) as { data?: ModuleRecord[]; error?: string };
      if (!courseResponse.ok) throw new Error(courseResult.error || "Could not load courses");
      if (!moduleResponse.ok) throw new Error(moduleResult.error || "Could not load modules");
      const loadedCourses = courseResult.data ?? [];
      setCourses(loadedCourses);
      setModules(moduleResult.data ?? []);
      setCourseId((current) => current || loadedCourses[0]?.id || "");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not load content");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadContent();
  }, []);

  async function uploadCourseCover(file: File | undefined) {
    if (!file) return;
    setUploadingCover(true);
    setMessage("");
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/upload", { method: "POST", body });
      const result = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !result.url) {
        throw new Error(result.error || "Could not upload course image");
      }
      setCourseImage(result.url);
      setMessage("Course image uploaded and added to the course form.");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not upload course image");
    } finally {
      setUploadingCover(false);
    }
  }

  async function saveCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const generatedSlug = courseTitle.trim().toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = generatedSlug || `course-${Date.now()}`;
    try {
      const response = await fetch(
        editingCourseId ? `/api/courses/${editingCourseId}` : "/api/courses",
        {
        method: editingCourseId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseTitle.trim(),
          slug,
          level: courseLevel,
          shortDescription: courseDescription.trim()
            ? [{ type: "paragraph", children: [{ type: "text", text: courseDescription.trim() }] }]
            : [],
          coverImage: courseImage.trim() ? { url: courseImage.trim() } : undefined,
        }),
        }
      );
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not create course");
      setEditingCourseId(null);
      setCourseTitle("");
      setCourseLevel(LEVELS[0]);
      setCourseDescription("");
      setCourseImage("");
      setMessage(editingCourseId ? "Course updated." : "Course created.");
      await loadContent();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not create course");
    } finally {
      setSaving(false);
    }
  }

  async function saveModule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(
        editingModuleId ? `/api/modules/${editingModuleId}` : "/api/modules",
        {
        method: editingModuleId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: moduleTitle.trim(),
          description: moduleDescription.trim(),
          level: moduleLevel,
          course: courseId,
        }),
        }
      );
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not create module");
      setEditingModuleId(null);
      setModuleTitle("");
      setModuleDescription("");
      setModuleLevel(LEVELS[0]);
      setMessage(editingModuleId ? "Module updated." : "Module created.");
      await loadContent();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not create module");
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(kind: "courses" | "modules", item: Course | ModuleRecord) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    setMessage("");
    try {
      const response = await fetch(`/api/${kind}/${item.id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || `Could not delete ${kind.slice(0, -1)}`);
      if (kind === "courses" && editingCourseId === item.id) setEditingCourseId(null);
      if (kind === "modules" && editingModuleId === item.id) setEditingModuleId(null);
      setMessage(`${kind === "courses" ? "Course" : "Module"} deleted.`);
      await loadContent();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not delete item");
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold">Courses and modules</h2>
        <p className="mt-1 text-sm text-gray-600">Create the course structure first, then add YouTube classes from Manage Classes.</p>
      </div>

      <form onSubmit={saveCourse} className="grid gap-3 rounded-lg border p-4 md:grid-cols-2">
        <h3 className="font-semibold md:col-span-2">{editingCourseId ? "Edit course" : "New course"}</h3>
        <input required maxLength={160} value={courseTitle} onChange={(event) => setCourseTitle(event.target.value)} placeholder="Course title" className="rounded border p-2" />
        <label className="grid gap-1 text-sm">
          Course level
          <select required value={courseLevel} onChange={(event) => setCourseLevel(event.target.value)} className="rounded border p-2">
            {!LEVELS.includes(courseLevel) && courseLevel && <option value={courseLevel}>{courseLevel}</option>}
            {LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
          </select>
        </label>
        <textarea value={courseDescription} onChange={(event) => setCourseDescription(event.target.value)} placeholder="Short course description" className="rounded border p-2 md:col-span-2" />
        <label className="grid gap-1 text-sm md:col-span-2">
          Course cover image
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            disabled={uploadingCover || saving}
            onChange={(event) => {
              void uploadCourseCover(event.target.files?.[0]);
              event.target.value = "";
            }}
            className="rounded border p-2"
          />
          <span className="text-xs text-gray-500">JPEG, PNG, WebP or GIF; max 5 MB. Uploading stores the Cloudinary URL in this course.</span>
        </label>
        <input type="url" value={courseImage} onChange={(event) => setCourseImage(event.target.value)} placeholder="Or paste a cover image URL" className="rounded border p-2 md:col-span-2" />
        {courseImage && (
          <div className="relative h-40 w-full overflow-hidden rounded border md:col-span-2">
            <Image src={courseImage} alt="Course cover preview" fill unoptimized className="object-cover" />
          </div>
        )}
        <div className="flex gap-2">
          <button type="submit" disabled={saving || uploadingCover} className="w-fit rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50">{editingCourseId ? "Save course" : "Create course"}</button>
          {editingCourseId && <button type="button" onClick={() => { setEditingCourseId(null); setCourseTitle(""); setCourseLevel(LEVELS[0]); setCourseDescription(""); setCourseImage(""); }} className="rounded border px-4 py-2">Cancel</button>}
        </div>
      </form>

      <form onSubmit={saveModule} className="grid gap-3 rounded-lg border p-4 md:grid-cols-2">
        <h3 className="font-semibold md:col-span-2">{editingModuleId ? "Edit module" : "New module"}</h3>
        <input required maxLength={160} value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} placeholder="Module title" className="rounded border p-2" />
        <select required value={moduleLevel} onChange={(event) => setModuleLevel(event.target.value)} className="rounded border p-2">
          {LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
        </select>
        <select required value={courseId} onChange={(event) => setCourseId(event.target.value)} className="rounded border p-2">
          <option value="" disabled>Select a course</option>
          {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
        </select>
        <textarea value={moduleDescription} onChange={(event) => setModuleDescription(event.target.value)} placeholder="Module description (optional)" className="rounded border p-2 md:col-span-2" />
        <div className="flex gap-2">
          <button type="submit" disabled={saving || courses.length === 0} className="w-fit rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50">{editingModuleId ? "Save module" : "Create module"}</button>
          {editingModuleId && <button type="button" onClick={() => { setEditingModuleId(null); setModuleTitle(""); setModuleDescription(""); setModuleLevel(LEVELS[0]); }} className="rounded border px-4 py-2">Cancel</button>}
        </div>
        {courses.length === 0 && !loading && <p className="text-sm text-amber-700">Create a course before adding a module.</p>}
      </form>

      {message && <p role="status" className="text-sm">{message}</p>}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <h3 className="font-semibold">Courses</h3>
          {loading ? <p className="text-sm text-gray-500">Loading...</p> : courses.length === 0 ? <p className="text-sm text-gray-500">No courses yet.</p> : courses.map((course) => (
            <article key={course.id} className="flex items-center justify-between gap-2 rounded border p-3">
              <div><p className="font-medium">{course.title}</p><p className="text-xs text-gray-500">{course.level || course.slug}</p></div>
              <div className="flex gap-3">
                <button type="button" onClick={() => { setEditingCourseId(course.id); setCourseTitle(course.title); setCourseLevel(course.level ?? LEVELS[0]); setCourseDescription(course.shortDescription?.map((block) => block.children?.map((child) => child.text ?? "").join(" ") ?? "").join("\n\n") ?? ""); setCourseImage(course.coverImage?.url ?? ""); }} className="text-sm text-blue-700">Edit</button>
                <button type="button" onClick={() => void deleteItem("courses", course)} className="text-sm text-red-700">Delete</button>
              </div>
            </article>
          ))}
        </div>
        <div className="space-y-2">
          <h3 className="font-semibold">Modules</h3>
          {loading ? <p className="text-sm text-gray-500">Loading...</p> : modules.length === 0 ? <p className="text-sm text-gray-500">No modules yet.</p> : modules.map((module) => (
            <article key={module.id} className="flex items-center justify-between gap-2 rounded border p-3">
              <div><p className="font-medium">{module.title}</p><p className="text-xs text-gray-500">{module.course?.title} · {module.level || "Beginner"}</p></div>
              <div className="flex gap-3">
                <button type="button" onClick={() => { setEditingModuleId(module.id); setModuleTitle(module.title); setModuleDescription(module.description ?? ""); setModuleLevel(module.level ?? LEVELS[0]); setCourseId(module.course?.id ?? ""); }} className="text-sm text-blue-700">Edit</button>
                <button type="button" onClick={() => void deleteItem("modules", module)} className="text-sm text-red-700">Delete</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
