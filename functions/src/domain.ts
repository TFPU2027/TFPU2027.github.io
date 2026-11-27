import { z } from 'zod';
export const idSchema = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
export const roleSchema = z.enum(['administrator', 'assistant', 'student']);
export const statusSchema = z.enum(['pending', 'approved', 'rejected', 'suspended']);
export const themeSchema = z.enum(['light', 'dark', 'system']);
const text = z.string().trim().max(10000);
export const urlSchema = z.union([
  z.literal(''),
  z.url().refine((v) => v.startsWith('https://'), 'Koristite HTTPS poveznicu.'),
]);
export const profileInput = z
  .object({
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    studentId: z.string().trim().max(30),
    program: z.string().trim().max(150),
  })
  .strict();
export const courseSchema = z
  .object({
    title: z.string().min(1).max(200),
    code: text,
    academicYear: z.string().max(20),
    semester: text,
    description: text,
    lecturer: text,
    lecturerEmail: z.email(),
    lecturerConsult: text,
    assistant: text,
    assistantEmail: z.email(),
    assistantConsult: text,
    room: text,
    schedule: text,
    deliveryMode: z.enum(['onsite', 'online', 'hybrid']),
    onlineUrl: urlSchema,
    mainDriveUrl: urlSchema,
    predavanjaDriveUrl: urlSchema,
    vjezbeDriveUrl: urlSchema,
    podcastDriveUrl: urlSchema,
    outcomes: z.array(z.string().max(2000)).max(30),
    published: z.boolean(),
  })
  .strict();
export const contentSchema = z
  .object({
    kind: z.enum(['chapter', 'topic', 'material', 'announcement', 'assignment', 'event', 'model']),
    title: z.string().trim().min(1).max(500),
    body: text.default(''),
    chapterId: z.string().max(128).default(''),
    topicId: z.string().max(128).default(''),
    url: urlSchema.default(''),
    materialType: z
      .enum(['predavanje', 'vjezbe', 'podcast', 'dokument', 'video', 'link', 'model', 'ostalo'])
      .default('link'),
    order: z.number().int().min(0).max(100000).default(0),
    published: z.boolean().default(false),
    publishAt: z.number().nonnegative().default(0),
    expiresAt: z.number().nonnegative().default(0),
    pinned: z.boolean().default(false),
    startsAt: z.string().default(''),
    endsAt: z.string().default(''),
    location: text.default(''),
    modality: z.enum(['onsite', 'online', 'hybrid']).default('onsite'),
    deadline: z.number().nonnegative().default(0),
    maxPoints: z.number().min(0).max(10000).default(100),
    allowLate: z.boolean().default(false),
    maxFileMB: z.number().min(1).max(50).default(20),
    acceptedTypes: z
      .array(
        z.enum([
          'pdf',
          'png',
          'jpg',
          'zip',
          'stl',
          'obj',
          'gltf',
          'glb',
          'ply',
          '3mf',
          'step',
          'iges',
        ]),
      )
      .min(1)
      .max(14)
      .default(['pdf', 'stl', 'obj', 'glb']),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (
      v.kind === 'event' &&
      (!Number.isFinite(Date.parse(v.startsAt)) || Date.parse(v.endsAt) <= Date.parse(v.startsAt))
    )
      ctx.addIssue({ code: 'custom', message: 'Unesite valjan početak i završetak termina.' });
    if (v.kind === 'assignment' && !v.deadline)
      ctx.addIssue({ code: 'custom', message: 'Unesite rok predaje.' });
  });
export type ContentInput = z.infer<typeof contentSchema>;
export type Content = ContentInput & { id: string; updatedAt?: unknown; authorId?: string };
export type Course = z.infer<typeof courseSchema> & { id: string };
export type Profile = z.infer<typeof profileInput> & {
  id: string;
  email: string;
  role: z.infer<typeof roleSchema>;
  status: z.infer<typeof statusSchema>;
  courseIds: string[];
  theme?: z.infer<typeof themeSchema>;
  notifications?: boolean;
};
export const rosterSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    email: z.email().transform((v) => v.toLowerCase()),
    privateEmail: z.union([z.literal(''), z.email()]).default(''),
    studentId: z.string().max(30).default(''),
    group: z.string().max(80).default(''),
  })
  .strict();
export function isVisible(
  item: Pick<ContentInput, 'published' | 'publishAt' | 'expiresAt'>,
  now = Date.now(),
) {
  return item.published && item.publishAt <= now && (!item.expiresAt || item.expiresAt > now);
}
export function canSubmit(
  item: Pick<ContentInput, 'published' | 'publishAt' | 'expiresAt' | 'deadline' | 'allowLate'>,
  now = Date.now(),
) {
  return isVisible(item, now) && (item.allowLate || now <= item.deadline);
}
