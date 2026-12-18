import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,20}$/, "Use 3–20 lowercase letters, numbers or underscores.");

export const emailSchema = z.string().trim().email("Enter a valid email address.");
export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const signUpSchema = z.object({
  displayName: z.string().trim().min(2, "Enter your name.").max(60),
  email: emailSchema,
  password: passwordSchema,
});

export const signInSchema = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password.") });

export const urlSchema = z
  .string()
  .trim()
  .url("Enter a full URL, including https://")
  .refine((v) => /^https?:\/\//i.test(v), "Only http and https links are allowed.");

export const postSchema = z.object({
  kind: z.enum(["text", "image", "video", "link", "poll", "question", "article", "announcement"]),
  title: z.string().trim().max(160).optional(),
  body: z.string().trim().max(10000),
  linkUrl: urlSchema.optional(),
  pollOptions: z.array(z.string().trim().min(1).max(80)).min(2).max(4).optional(),
});

export const communitySchema = z.object({
  name: z.string().trim().min(3, "Name needs at least 3 characters.").max(60),
  slug: z.string().regex(/^[a-z0-9-]{3,40}$/, "Use 3–40 lowercase letters, numbers or dashes."),
  description: z.string().trim().max(1000),
  category: z.string().optional(),
  isPrivate: z.boolean(),
});

export const eventSchema = z.object({
  title: z.string().trim().min(3, "Title needs at least 3 characters.").max(120),
  description: z.string().trim().max(4000),
  startsAt: z.string().min(1, "Choose a start time."),
  endsAt: z.string().optional(),
  isOnline: z.boolean(),
  location: z.string().trim().max(160).optional(),
  onlineUrl: urlSchema.optional().or(z.literal("")),
});

export const opportunitySchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(6000),
  kind: z.enum(["job", "internship", "freelance", "collaboration", "volunteer"]),
  location: z.string().trim().max(120).optional(),
  isRemote: z.boolean(),
  applyUrl: urlSchema,
  deadline: z.string().optional(),
});

export const aiRequestSchema = z.object({
  action: z.enum(["write", "improve", "ideas", "summarise", "communities", "connections", "discover"]),
  text: z.string().max(4000).optional(),
  postId: z.string().uuid().optional(),
});

export function firstError(e: z.ZodError): string {
  return e.issues[0]?.message ?? "Check the form and try again.";
}
