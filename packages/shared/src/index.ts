import { z } from "zod";

export const LocaleSchema = z.enum(["en", "ar"]);
export type Locale = z.infer<typeof LocaleSchema>;

export const UserRoleSchema = z.enum(["woman", "man", "admin", "moderator", "support", "finance"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

