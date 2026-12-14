import { z } from "zod";

const addr = z.object({
  name: z.string().max(200).optional(),
  address: z.email(),
});

export const draftInput = z.object({
  to: z.array(addr).max(50).default([]),
  cc: z.array(addr).max(50).optional(),
  bcc: z.array(addr).max(50).optional(),
  subject: z.string().max(300).default(""),
  html: z.string().max(200_000).default(""),
});
