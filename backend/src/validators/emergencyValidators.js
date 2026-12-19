import { z } from "zod";

export const nearbyHospitalsQuerySchema = z.object({
  lat: z.coerce
    .number()
    .finite()
    .min(-90, "Latitude must be between -90 and 90")
    .max(90, "Latitude must be between -90 and 90"),
  lng: z.coerce
    .number()
    .finite()
    .min(-180, "Longitude must be between -180 and 180")
    .max(180, "Longitude must be between -180 and 180"),
  radius: z.coerce
    .number()
    .int()
    .min(500, "Minimum search radius is 500m")
    .max(25000, "Maximum search radius is 25,000m")
    .optional()
    .default(5000),
  q: z.string().trim().max(120).optional().default(""),
});

export const geocodeQuerySchema = z.object({
  q: z.string().trim().min(2, "Enter a city, area, or landmark (min 2 chars)").max(120),
});
