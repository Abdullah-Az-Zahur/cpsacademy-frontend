// types/course.ts
export interface MediaFormats {
  thumbnail?: { url: string };
  small?: { url: string };
  medium?: { url: string };
  large?: { url: string };
}

export interface Media {
  id?: string;
  name?: string;
  url: string;
  formats?: MediaFormats;
}

export interface Module {
  id: string;
  documentId: string;
  title: string;
  description?: string;
  createdAt?: string;
}

export interface CourseItem {
  id: string;
  documentId?: string;
  title?: string;
  slug?: string;
  level?: string;
  createdAt?: string;
  updatedAt?: string;
  shortDescription?:
    | string
    | { type?: string; children?: { type?: string; text?: string }[] }[];
  coverImage?: Media;
  modules?: Module[];
}
