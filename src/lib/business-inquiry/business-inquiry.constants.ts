export const BUSINESS_INQUIRY_TYPES = [
  "horeca",
  "private-label",
  "corporate-water",
  "distribution",
] as const;

export const BUSINESS_INQUIRY_LIMITS = {
  company: {
    min: 2,
    max: 120,
  },

  city: {
    min: 2,
    max: 100,
  },

  phone: {
    min: 6,
    max: 30,
  },

  message: {
    min: 10,
    max: 2000,
  },
} as const;
