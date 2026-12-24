"use client";

import { useEffect, useState } from "react";

type PostRecord = {
  id: string;
  title: string;
  content?: { children?: { text?: string }[] }[];
  media?: { url?: string } | null;
  createdAt?: string;
};

function getPostText(post: PostRecord) {
  return (post.content ?? [])
    .map((block) => (block.children ?? []).map((child) => child.text ?? "").join(""))
    .join("\n\n");
}

function getPostBlocks(text: string) {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => ({
      type: "paragraph",
      children: [{ type: "text", text: paragraph }],
    }));
}

export default function PostsManager() {
  const [posts, setPosts] = useState<PostRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadPosts() {
    try {
      const response = await fetch("/api/posts");
      const result = (await response.json()) as { data?: PostRecord[]; error?: string };
      if (!response.ok) throw new Error(result.error || "Could not load posts");
      setPosts(result.data ?? []);
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not load posts");
    }
  }

  useEffect(() => {
    void loadPosts();
  }, []);

  function editPost(post: PostRecord) {
    setEditingId(post.id);
    setTitle(post.title);
    setContent(getPostText(post));
    setImageUrl(post.media?.url ?? "");
    setMessage("");
  }

  function clearForm() {
    setEditingId(null);
    setTitle("");
    setContent("");
    setImageUrl("");
  }

  async function savePost(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId) return;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`/api/posts/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content: getPostBlocks(content),
          imageUrl,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not update post");
      clearForm();
      setMessage("Post updated.");
      await loadPosts();
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not update post");
    } finally {
      setSaving(false);
    }
  }

  async function deletePost(post: PostRecord) {
    if (!window.confirm(`Delete "${post.title}"?`)) return;
    setMessage("");
    try {
      const response = await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not delete post");
      setPosts((current) => current.filter((item) => item.id !== post.id));
      if (editingId === post.id) clearForm();
      setMessage("Post deleted.");
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : "Could not delete post");
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Published posts</h2>
        <p className="mt-1 text-sm text-gray-600">Edit or remove posts that appear publicly on the site.</p>
      </div>
      {editingId && (
        <form onSubmit={savePost} className="grid gap-3 rounded-lg border p-4">
          <h3 className="font-semibold">Edit post</h3>
          <input required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} className="rounded border p-2" aria-label="Post title" />
          <textarea required value={content} onChange={(event) => setContent(event.target.value)} className="min-h-32 rounded border p-2" aria-label="Post content" />
          <input type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} className="rounded border p-2" placeholder="Image URL (optional)" aria-label="Post image URL" />
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50">{saving ? "Saving..." : "Save post"}</button>
            <button type="button" onClick={clearForm} className="rounded border px-4 py-2">Cancel</button>
          </div>
        </form>
      )}
      {message && <p role="status" className="text-sm">{message}</p>}
      {posts.length === 0 ? (
        <p className="text-sm text-gray-500">No posts yet. Create one from the Create Post tab.</p>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <article key={post.id} className="flex flex-wrap items-center justify-between gap-3 rounded border p-3">
              <div>
                <h3 className="font-medium">{post.title}</h3>
                <p className="text-sm text-gray-500">{post.createdAt ? new Date(post.createdAt).toLocaleDateString() : ""}</p>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => editPost(post)} className="text-sm text-blue-700">Edit</button>
                <button type="button" onClick={() => void deletePost(post)} className="text-sm text-red-700">Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
