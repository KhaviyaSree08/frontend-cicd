import { z } from "zod";

const nonEmpty = z.string().trim().min(2).max(120);

export const registerSchema = z.object({
  name: nonEmpty,
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(72),
  phone: z.string().trim().min(7).max(20)
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1)
});

export const rideInputSchema = z.object({
  source: nonEmpty,
  destination: nonEmpty,
  rideDate: z.string().min(8),
  rideTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  availableSeats: z.coerce.number().int().min(1).max(8),
  pricePerSeat: z.coerce.number().min(0).max(100000),
  vehicleType: nonEmpty,
  description: z.string().trim().max(600).optional().nullable()
});

export const updateRideInputSchema = rideInputSchema.partial().extend({
  id: z.string().min(1)
});

export const reviewInputSchema = z.object({
  rideId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(600)
});

export function assertCollegeEmail(email: string) {
  const domain = process.env.COLLEGE_EMAIL_DOMAIN?.trim();
  if (domain && !email.toLowerCase().endsWith(`@${domain.toLowerCase()}`)) {
    throw new Error(`Use your college email ending with @${domain}.`);
  }
}
