import type { CourseItem } from "@/types/course";

export function getCourseDescription(description: CourseItem["shortDescription"]): string {
  if (typeof description === "string") return description.trim();
  if (!Array.isArray(description)) return "";

  return description
    .map((block) =>
      block.children?.map((child) => child.text ?? "").join("") ?? ""
    )
    .filter(Boolean)
    .join("\n\n")
    .trim();
}
