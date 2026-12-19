import { z } from "zod";

export const departmentIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid department ID"),
});

export const slotsQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  doctorId: z.coerce.number().int().positive("Invalid doctor ID").optional(),
});

export const createAppointmentSchema = z.object({
  departmentId: z.coerce.number().int().positive("Please select a department"),
  doctorId: z.coerce.number().int().positive("Invalid doctor selection").optional().nullable(),
  appointmentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  slotStart: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid start time format (HH:MM)"),
  bookingReasonShort: z.string().trim().max(200).optional().or(z.literal("")),
  patientId: z.coerce.number().int().positive().optional(),
});

export const appointmentIdParamSchema = z.object({
  id: z.coerce.number().int().positive("Invalid appointment ID"),
});

export const cancelAppointmentSchema = z.object({
  reason: z.string().trim().max(255).optional().or(z.literal("")),
});
