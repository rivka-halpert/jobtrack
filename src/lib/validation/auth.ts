import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("invalidEmail").trim().toLowerCase().max(254, "tooLong:254"),
  password: z.string().min(1, "required").max(200, "tooLong:200"),
  next: z.string().optional(),
});

export const forgotSchema = z.object({
  email: z.email("invalidEmail").trim().toLowerCase().max(254, "tooLong:254"),
});

const passwordRules = z
  .string()
  .min(10, "passwordTooShort")
  .max(200, "tooLong:200")
  .refine((p) => /[a-zA-Z֐-׿]/.test(p) && /\d/.test(p), "passwordWeak");

export const signupSchema = z
  .object({
    full_name: z.string().trim().max(200, "tooLong:200").optional(),
    email: z.email("invalidEmail").trim().toLowerCase().max(254, "tooLong:254"),
    password: passwordRules,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "passwordMismatch", path: ["confirm"] });

export const newPasswordSchema = z
  .object({
    password: passwordRules,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "passwordMismatch", path: ["confirm"] });
