import type { z } from "zod";
import raw from "@/data/profile.json";
import { experienceSchema, profileSchema, projectSchema } from "@/lib/schema";

export type Experience = z.infer<typeof experienceSchema>;
export type Project = z.infer<typeof projectSchema>;

/** Parsed, not cast: a wrong or missing field stops the build and names itself. */
export const profile = profileSchema.parse(raw);
