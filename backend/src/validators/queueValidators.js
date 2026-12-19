import { z } from "zod";

export const walkInSchema = z.object({
  departmentId: z.coerce.number().int().positive("Please select a department"),
  doctorId: z.coerce.number().int().positive("Invalid doctor ID").optional().nullable(),
  patientId: z.coerce.number().int().positive("Invalid patient ID").optional(),
});

export const tokenIdParamSchema = z.object({
  tokenId: z.coerce.number().int().positive("Invalid token ID"),
});

export const deptIdParamSchema = z.object({
  departmentId: z.coerce.number().int().positive("Invalid department ID"),
});

export const reasonOptionalSchema = z.object({
  reason: z.string().trim().max(255).optional().or(z.literal("")),
});

export const updatePrioritySchema = z.object({
  priorityLevel: z.enum(["normal", "priority", "urgent_staff_verified"]),
  reason: z
    .string()
    .trim()
    .min(5, "A brief operational reason (min 5 characters) is required for priority changes.")
    .max(255),
});
