import { z } from 'zod';
import { contact } from '@/content/site';

const e = contact.form.errors;
export const formSchema = z.object({
  name: z.string().trim().min(1, e.name),
  email: z.string().trim().min(1, e.email).pipe(z.email(e.email)),
  topic: z.string().min(1, e.topic),
  message: z.string().trim().min(1, e.message),
  consent: z.literal(true, { error: e.consent }),
});
export type FormValues = z.infer<typeof formSchema>;
