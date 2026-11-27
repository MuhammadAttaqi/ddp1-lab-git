import { z } from "zod";
import { COURSE_TYPE_VALUES, PRODI_VALUES, TAG_VALUES } from "./constants";

export const courseSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,6}[0-9]{3,8}$/, "Format kode tidak valid. Contoh: CSGE601020"),
  name: z.string().trim().min(3, "Nama minimal 3 karakter").max(120, "Nama maksimal 120 karakter"),
  sks: z
    .number({ invalid_type_error: "Pilih jumlah SKS" })
    .int()
    .min(1, "Minimal 1 SKS")
    .max(6, "Maksimal 6 SKS"),
  prodi: z.enum(PRODI_VALUES, { errorMap: () => ({ message: "Pilih program studi" }) }),
  type: z.enum(COURSE_TYPE_VALUES, { errorMap: () => ({ message: "Pilih jenis matkul" }) }),
  semester: z.number().int().min(1).max(8).optional(),
  website: z.string().optional(), // honeypot: harus kosong
});

export type CourseInput = z.infer<typeof courseSchema>;

const requiredStar = z.number().int().min(1, "Pilih rating").max(5, "Pilih rating");
const optionalStar = z.number().int().min(1).max(5).optional();

export const reviewSchema = z
  .object({
    anonymous: z.boolean(),
    displayName: z.string().trim().max(40, "Maksimal 40 karakter").optional(),
    overall: requiredStar,
    difficulty: requiredStar,
    workload: requiredStar,
    teaching: optionalStar,
    grading: optionalStar,
    lecturer: z.string().trim().max(80, "Maksimal 80 karakter").optional(),
    semesterTaken: z
      .string()
      .regex(/^(Ganjil|Genap) \d{4}\/\d{4}$/, "Pilih semester saat kamu mengambil matkul ini"),
    tags: z.array(z.enum(TAG_VALUES)).max(5, "Maksimal 5 tag"),
    body: z
      .string()
      .trim()
      .min(20, "Tulis minimal 20 karakter supaya review berguna")
      .max(1500, "Maksimal 1500 karakter"),
    website: z.string().optional(), // honeypot: harus kosong
  })
  .superRefine((v, ctx) => {
    if (!v.anonymous && !v.displayName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["displayName"],
        message: "Isi nama panggilan, atau pilih anonim",
      });
    }
  });

export type ReviewInput = z.infer<typeof reviewSchema>;

export type FieldErrors = Record<string, string[] | undefined>;
