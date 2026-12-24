"use client";
import React, { useState } from "react";

type TextNode = { type: "text"; text: string };
type ParagraphBlock = { type: "paragraph"; children: TextNode[] };

function CreatePost({
  openCreateInitially = false,
}: {
  openCreateInitially?: boolean;
}) {
  const [open, setOpen] = useState(openCreateInitially);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleImageUpload(file: File | undefined) {
    if (!file) return;
    setUploadingImage(true);
    setImageUrl("");
    setMessage(null);

    try {
      const formData = new FormData();
      formData.set("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: formData });
      const result = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !result.url) {
        throw new Error(result.error || "Image upload failed");
      }
      setImageUrl(result.url);
      setMessage("Image uploaded successfully.");
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const contentBlocks = buildContentFromText(text);
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content: contentBlocks, imageUrl }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Post creation failed");

      setMessage("Post created successfully!");
      setTitle("");
      setText("");
      setImageUrl("");
      setOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(err);
      setMessage(msg || "Failed to create post");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Social Media Manager</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setOpen(true)}
            className="rounded bg-blue-600 text-white px-4 py-2"
          >
            New Post
          </button>
        </div>
      </div>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-2xl bg-white p-6 rounded shadow">
            <h2 className="text-xl font-semibold mb-4">Create New Post</h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium">Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 block w-full border p-2"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium">Content</label>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="mt-1 block w-full border p-2 h-40"
                  placeholder="Write your post here. Use double-newline for paragraphs."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium">Upload image (JPEG, PNG, WebP, GIF; max 5 MB)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploadingImage || loading}
                  onChange={(e) => {
                    void handleImageUpload(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                  className="mt-1 block w-full border p-2"
                />
                {uploadingImage && <p className="mt-1 text-sm">Uploading image...</p>}
              </div>

              <div>
                <label className="block text-sm font-medium">Image URL (optional)</label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="mt-1 block w-full border p-2"
                  placeholder="https://example.com/image.jpg"
                  disabled={uploadingImage || loading}
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={loading || uploadingImage}
                  className="rounded bg-green-600 text-white px-4 py-2"
                >
                  {loading ? "Posting..." : "Post"}
                </button>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded border px-4 py-2"
                >
                  Cancel
                </button>
              </div>

              {message && <div className="mt-2 text-sm">{message}</div>}
            </form>
          </div>
        </div>
      )}

      <section className="mt-6">
        <p>
          Use the button above (or the sidebar Create Post option) to make
          posts.
        </p>
      </section>
    </div>
  );
}

export default CreatePost;

/** small helper to build paragraph blocks from textarea text */
function buildContentFromText(text: string): ParagraphBlock[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return paragraphs.map((p) => ({
    type: "paragraph",
    children: [{ type: "text", text: p }],
  }));
}
