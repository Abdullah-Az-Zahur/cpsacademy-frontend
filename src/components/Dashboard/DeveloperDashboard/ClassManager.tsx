"use client";

import { useEffect, useState } from "react";

type ModuleOption = { id: string; title: string; course?: { title: string } };
type ClassRecord = {
  id: string;
  title: string;
  videoUrl?: string;
  duration?: number;
  isPublic?: boolean;
  recordAvailable?: boolean;
  module?: { id: string; title: string };
};

export default function ClassManager() {
  const [modules, setModules] = useState<ModuleOption[]>([]);
  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [duration, setDuration] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const moduleGroups = modules.reduce<Record<string, ModuleOption[]>>((groups, item) => {
    const group = item.course?.title ?? "Other modules";
    (groups[group] ??= []).push(item);
    return groups;
  }, {});

  async function loadContent() {
    setLoading(true);
    try {
      const [moduleResponse, classResponse] = await Promise.all([
        fetch("/api/modules"),
        fetch("/api/classes"),
      ]);
      const moduleResult = (await moduleResponse.json()) as {
        data?: ModuleOption[];
        error?: string;
      };
      const classResult = (await classResponse.json()) as {
        data?: ClassRecord[];
        error?: string;
      };
      if (!moduleResponse.ok) throw new Error(moduleResult.error || "Could not load modules");
      if (!classResponse.ok) throw new Error(classResult.error || "Could not load classes");
      const loadedModules = moduleResult.data ?? [];
      setModules(loadedModules);
      setClasses(classResult.data ?? []);
      setModuleId((current) => current || loadedModules[0]?.id || "");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not load content");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadContent();
  }, []);

  function startEditing(classRecord: ClassRecord) {
    setEditingId(classRecord.id);
    setTitle(classRecord.title);
    setVideoUrl(classRecord.videoUrl ?? "");
    setDuration(typeof classRecord.duration === "number" ? String(classRecord.duration) : "");
    setModuleId(classRecord.module?.id ?? "");
    setIsPublic(classRecord.isPublic === true);
    setMessage("");
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setVideoUrl("");
    setDuration("");
    setIsPublic(false);
    setModuleId(modules[0]?.id ?? "");
  }

  async function saveClass(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(
        editingId ? `/api/classes/${editingId}` : "/api/classes",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            videoUrl,
            duration: duration ? Number(duration) : undefined,
            module: moduleId,
            isPublic,
            recordAvailable: true,
          }),
        }
      );
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not save class");
      setMessage(editingId ? "Class updated." : "Class added.");
      resetForm();
      await loadContent();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not save class");
    } finally {
      setSaving(false);
    }
  }

  async function deleteClass(classRecord: ClassRecord) {
    if (!window.confirm(`Delete "${classRecord.title}"?`)) return;
    setMessage("");
    try {
      const response = await fetch(`/api/classes/${classRecord.id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not delete class");
      setClasses((current) => current.filter((item) => item.id !== classRecord.id));
      if (editingId === classRecord.id) resetForm();
      setMessage("Class deleted.");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not delete class");
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Class library</h2>
        <p className="mt-1 text-sm text-gray-600">
          Add YouTube lessons. Public previews are visible to visitors; private lessons require a student account.
        </p>
      </div>

      <form onSubmit={saveClass} className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Class title
          <input
            required
            maxLength={160}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="rounded border p-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          YouTube video URL
          <input
            type="url"
            value={videoUrl}
            onChange={(event) => setVideoUrl(event.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="rounded border p-2"
          />
        </label>
        <label className="grid gap-1 text-sm">
          Module
          <select
            required
            value={moduleId}
            onChange={(event) => setModuleId(event.target.value)}
            className="rounded border p-2"
          >
            <option value="" disabled>Select a module</option>
            {Object.entries(moduleGroups).map(([courseTitle, courseModules]) => (
              <optgroup key={courseTitle} label={courseTitle}>
                {courseModules.map((item) => (
                  <option key={item.id} value={item.id}>{item.title}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Duration (minutes)
          <input
            type="number"
            min="0"
            max="1440"
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            className="rounded border p-2"
          />
        </label>
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(event) => setIsPublic(event.target.checked)}
          />
          Make this a public preview (otherwise students and staff only)
        </label>
        <div className="flex gap-2 md:col-span-2">
          <button
            type="submit"
            disabled={saving || modules.length === 0}
            className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Save changes" : "Add class"}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="rounded border px-4 py-2">
              Cancel edit
            </button>
          )}
        </div>
        {modules.length === 0 && !loading && (
          <p className="text-sm text-amber-700 md:col-span-2">
            Add a course and module before creating a class.
          </p>
        )}
      </form>

      {message && <p role="status" className="text-sm">{message}</p>}

      <div className="space-y-3">
        <h3 className="font-semibold">Existing classes</h3>
        {loading ? (
          <p className="text-sm text-gray-500">Loading classes...</p>
        ) : classes.length === 0 ? (
          <p className="text-sm text-gray-500">No classes yet.</p>
        ) : (
          classes.map((classRecord) => (
            <article key={classRecord.id} className="flex flex-wrap items-center justify-between gap-3 rounded border p-3">
              <div>
                <h4 className="font-medium">{classRecord.title}</h4>
                <p className="text-sm text-gray-500">
                  {classRecord.module?.title ?? "Module"} · {classRecord.isPublic ? "Public preview" : "Student access"}
                  {typeof classRecord.duration === "number" ? ` · ${classRecord.duration} min` : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => startEditing(classRecord)} className="rounded border px-3 py-1.5 text-sm">
                  Edit
                </button>
                <button type="button" onClick={() => void deleteClass(classRecord)} className="rounded border border-red-300 px-3 py-1.5 text-sm text-red-700">
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
