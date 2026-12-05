import { z } from "zod";

const signInSchema = z.object({
  email: z.string().trim().pipe(z.email().max(50)),
  password: z.string().min(8),
});

const signUpSchema = z.object({
  email: z.string().trim().pipe(z.email().max(50)),
  password: z.string().regex(/^(?=.*[A-Za-z])(?=.*\d).{9,}$/),
  hodem: z.string().trim().min(1).max(20),
  tenlot: z.string().trim().min(1).max(20),
  ten: z.string().trim().min(1).max(10),
  username: z.string().trim().min(1).max(50),
  dienthoai: z
    .string()
    .transform((value) => value.replace(/\D/g, ""))
    .pipe(z.string().regex(/^\d{10}$/)),
});

export function validateSignInInput(input: unknown) {
  return signInSchema.safeParse(input);
}

export function validateSignUpInput(input: unknown) {
  return signUpSchema.safeParse(input);
}
