"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { CourseItem } from "@/types/course";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { getCourseDescription } from "@/utils/course";

interface CourseCardProps {
  course: CourseItem;
}

const CourseCard: React.FC<CourseCardProps> = ({ course }) => {
  const imageUrl =
    course.coverImage?.formats?.medium?.url ||
    course.coverImage?.formats?.large?.url ||
    course.coverImage?.url ||
    "";
  const description = getCourseDescription(course.shortDescription);
  const coursePath = course.slug || course.id;
  const moduleCount = course.modules?.length ?? 0;

  return (
    <motion.article
      whileHover={{ y: -5 }}
      transition={{ duration: 0.18 }}
      className="group h-full"
    >
      <Link
        href={`/courses/${encodeURIComponent(coursePath)}`}
        className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:border-primary/40 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <div className="relative h-48 overflow-hidden bg-gradient-to-br from-blue-950 via-indigo-800 to-violet-700">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={course.title ? `${course.title} cover` : "Course cover"}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition duration-500 group-hover:scale-105"
              unoptimized
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <BookOpen className="h-16 w-16 text-white/70" strokeWidth={1.2} aria-hidden="true" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/5" />
          <div className="absolute left-4 top-4">
            {course.level && (
              <Badge className="border border-white/30 bg-white/90 text-gray-900 hover:bg-white">
                {course.level}
              </Badge>
            )}
          </div>
          <span className="absolute bottom-4 left-4 text-xs font-medium uppercase tracking-[0.16em] text-white/90">
            CPS Academy course
          </span>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <h3 className="text-xl font-bold tracking-tight text-gray-950 transition-colors group-hover:text-primary">
            {course.title || "Untitled course"}
          </h3>
          <p className="mt-2 min-h-12 line-clamp-2 text-sm leading-6 text-gray-600">
            {description || "Explore the course modules and see which class previews are available."}
          </p>
          <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
            <span className="text-sm text-gray-500">
              {moduleCount} {moduleCount === 1 ? "module" : "modules"}
            </span>
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
              View course
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
};

export default CourseCard;
