const { z } = require('zod');
const { isValidTimeZone } = require('../utils/timezone');

const timezoneSchema = z
  .string()
  .trim()
  .refine((val) => isValidTimeZone(val), { message: 'Invalid IANA timezone identifier' });

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  timezone: timezoneSchema.optional(),
});

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-zA-Z0-9_.-]+$/, 'Username can only contain letters, numbers, _, ., -'),
  email: z.string().trim().email('Valid email address is required'),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  timezone: timezoneSchema.optional(),
});

const updateTimezoneSchema = z.object({
  timezone: timezoneSchema,
});

const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(150),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
  categoryId: z.coerce.number().int().positive('Please select a valid category'),
  publishAt: z.string().trim().min(1, 'Publish date and time is required'),
  timezone: timezoneSchema.optional(),
});

const createCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(80),
  description: z.string().trim().max(300).optional().nullable(),
  parentId: z
    .union([z.coerce.number().int().positive(), z.literal(''), z.null(), z.undefined()])
    .transform((val) => (val === '' || val === undefined || val === null ? null : Number(val))),
});

const updateCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name must be at least 2 characters').max(80).optional(),
  description: z.string().trim().max(300).optional().nullable(),
  parentId: z
    .union([z.coerce.number().int().positive(), z.literal(''), z.null(), z.undefined()])
    .transform((val) => (val === '' || val === undefined ? undefined : val === null ? null : Number(val))),
});

module.exports = {
  timezoneSchema,
  loginSchema,
  registerSchema,
  updateTimezoneSchema,
  createEventSchema,
  createCategorySchema,
  updateCategorySchema,
};
