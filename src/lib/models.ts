import { model, models, Schema } from "mongoose";
import type { Role } from "@/types/user";

const roles: Role[] = [
  "normal_user",
  "student",
  "developer",
  "social_media_manager",
  "admin",
];

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    username: { type: String, required: true, trim: true, maxlength: 80 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: roles, required: true, default: "normal_user" },
  },
  { timestamps: true }
);

const courseSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    level: { type: String, trim: true, maxlength: 80 },
    shortDescription: { type: Schema.Types.Mixed },
    coverImage: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const moduleSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 4000 },
    course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  },
  { timestamps: true }
);

const classSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    videoUrl: { type: String, trim: true, maxlength: 2048 },
    duration: { type: Number, min: 0 },
    recordAvailable: { type: Boolean, default: false },
    isPublic: { type: Boolean, default: false },
    resources: { type: Schema.Types.Mixed, default: null },
    module: { type: Schema.Types.ObjectId, ref: "Module", required: true },
  },
  { timestamps: true }
);

const postSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    content: { type: [Schema.Types.Mixed], default: [] },
    media: { type: Schema.Types.Mixed, default: null },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const UserModel = models.User || model("User", userSchema);
export const CourseModel = models.Course || model("Course", courseSchema);
export const ModuleModel = models.Module || model("Module", moduleSchema);
export const ClassModel = models.Class || model("Class", classSchema);
export const PostModel = models.Post || model("Post", postSchema);

