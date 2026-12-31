import { z } from "zod";
import { isHttpUrl } from "./utils";

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || isHttpUrl(v), "Enter a full URL starting with http:// or https://");

const mediaPath = z
  .string()
  .trim()
  .max(400)
  .refine(
    (v) => /^\/(media|demo)\/[a-zA-Z0-9._-]+$/.test(v) || isHttpUrl(v),
    "Image path is not valid",
  );

export const projectSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(120, "Title is too long"),
  slug: z
    .string()
    .trim()
    .max(90)
    .regex(/^[a-z0-9-]*$/, "Slug can only contain lowercase letters, numbers and dashes"),
  category: z.string().trim().min(2, "Category is required").max(40),
  excerpt: z.string().trim().max(300, "Excerpt must be under 300 characters"),
  content: z.string().max(20000, "Story is too long"),
  cover: mediaPath.nullable(),
  gallery: z.array(mediaPath).max(16, "Up to 16 gallery images"),
  tags: z.array(z.string().trim().min(1).max(24)).max(12, "Up to 12 tags"),
  role: z.string().trim().max(80),
  year: z.string().trim().max(10),
  client: z.string().trim().max(80),
  liveUrl: optionalUrl,
  repoUrl: optionalUrl,
  featured: z.boolean(),
  published: z.boolean(),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Enter your username").max(60),
  password: z.string().min(1, "Enter your password").max(200),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().email("Enter a valid email address").max(160),
  company: z.string().trim().max(80).optional().default(""),
  projectType: z.string().trim().max(60).optional().default(""),
  budget: z.string().trim().max(60).optional().default(""),
  message: z.string().trim().min(10, "Tell me a little more — at least 10 characters").max(4000),
});

export const passwordSchema = z
  .object({
    current: z.string().min(1, "Enter your current password").max(200),
    next: z.string().min(10, "New password must be at least 10 characters").max(200),
    confirm: z.string().min(1, "Confirm your new password").max(200),
  })
  .refine((v) => v.next === v.confirm, { message: "New passwords do not match", path: ["confirm"] });

export const reorderSchema = z.object({
  ids: z
    .array(z.number().int().positive())
    .min(1, "No projects to reorder")
    .max(500)
    .refine((ids) => new Set(ids).size === ids.length, "Duplicate project ids"),
});

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}
