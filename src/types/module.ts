// types/module.ts

export interface ClassItem {
  id: string;
  documentId?: string;
  title?: string;
  videoUrl?: string;
  duration?: number;
  recordAvailable?: boolean;
  isPublic?: boolean;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
}

export interface CourseRef {
  id: string;
  documentId?: string;
  title?: string;
  slug?: string;
  level?: string;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
}

export interface ModuleItem {
  id: string;
  documentId?: string;
  title?: string;
  description?: string;
  level?: string;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
  course?: CourseRef;
  classes?: ClassItem[];
  lockedClassCount?: number;
}
