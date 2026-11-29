import z from "zod";

export const registerSchema = z.object({
  username: z.string().trim().min(2).max(255),
  email: z.email(),
  password: z.string().min(8).regex(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    "password must contain at least 1 capital letter, 1 small letter, 1 digit, and 1 special character"),
  password_confirmation: z.string(),
}).refine((data) => data.password === data.password_confirmation, {
  error: "password and password confirmation don't match", path: ["password_confirmation"],
});

export const loginSchema = z.object({ email: z.email(), password: z.string().min(8) });
export const postSchema = z.object({ content: z.string().trim().min(1, "post content cannot be empty").max(5000) });
export const commentSchema = z.object({ content: z.string().trim().min(1, "comment cannot be empty").max(2000) });
