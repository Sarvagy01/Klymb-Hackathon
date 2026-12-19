import { z } from "zod";

export const availabilitySchema = z.object({
  availabilityStatus: z.enum(["available", "busy", "on_break", "offline"]),
});

export const receptionWalkInPatientSchema = z.object({
  fullName: z.string().trim().min(2, "Patient full name is required").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,20}$/, "Enter a valid phone number")
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
  gender: z
    .enum(["male", "female", "other", "prefer_not_to_say"])
    .optional()
    .or(z.literal("")),
  accessibilityPreference: z.string().trim().max(200).optional().or(z.literal("")),
  departmentId: z.coerce.number().int().positive("Please select a department"),
  doctorId: z.coerce.number().int().positive().optional().nullable(),
});
