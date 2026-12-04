import { z } from "zod";
import { faqCategories, statuses } from "./types";

export const chatInputSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  userName: z.string().trim().min(1).max(100),
  userContact: z.string().trim().max(150).refine((value) =>
    z.email().safeParse(value).success ||
    (/^\+?[\d() -]+$/.test(value) && value.replace(/\D/g, "").length >= 7 &&
      value.replace(/\D/g, "").length <= 15),
  "Enter a valid email address or phone number."),
  sessionId: z.string().trim().min(1).max(128),
});

export const faqInputSchema = z.object({
  category: z.enum(faqCategories),
  question: z.string().trim().min(1).max(200),
  answer: z.string().trim().min(1).max(2000),
});

export const ticketStatusSchema = z.object({ status: z.enum(statuses) });

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
