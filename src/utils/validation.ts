import { AxiosError } from 'axios';

export const isValidEmail = (v: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export const validateName = (v: string): string | null => {
  if (!v.trim()) return 'Name is required.';
  if (v.trim().length < 2) return 'Name must be at least 2 characters.';
  if (v.trim().length > 100) return 'Name is too long.';
  return null;
};

export const validatePassword = (v: string): string | null => {
  if (!v) return 'Password is required.';
  if (v.length < 8) return 'At least 8 characters required.';
  if (!/[A-Z]/.test(v)) return 'Include at least one uppercase letter.';
  if (!/[0-9]/.test(v)) return 'Include at least one number.';
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(v)) return 'Include at least one special character.';
  return null;
};

export const validateContact = (v: string): string | null => {
  const contact = v.trim();
  if (!contact) return 'Contact number is required.';
  if (contact.length < 7 || contact.length > 20) return 'Contact number must be 7-20 characters.';
  if (!/^[0-9+\-\s()]+$/.test(contact)) return 'Enter a valid contact number.';
  return null;
};

export const getPasswordStrength = (v: string): { score: number; label: string; color: string } => {
  let score = 0;
  if (v.length >= 8)  score++;
  if (v.length >= 12) score++;
  if (/[A-Z]/.test(v)) score++;
  if (/[0-9]/.test(v)) score++;
  if (/[!@#$%^&*(),.?":{}|<>]/.test(v)) score++;

  if (score <= 1) return { score, label: 'Weak',   color: '#DC2626' };
  if (score <= 3) return { score, label: 'Fair',   color: '#D97706' };
  if (score === 4) return { score, label: 'Good',   color: '#2563EB' };
  return             { score, label: 'Strong', color: '#16A34A' };
};

type ApiErrorPayload = {
  message?: string;
  errors?: Array<{ field?: string; message: string }>;
};

const VALIDATION_FALLBACK = 'Validation failed. Please check your input.';

export const getApiErrorMessage = (err: unknown): string => {
  if (err instanceof AxiosError) {
    const status = err.response?.status;
    const data = err.response?.data as ApiErrorPayload | undefined;

    if (data?.errors?.length) {
      const messages = [...new Set(data.errors.map((item) => item.message).filter(Boolean))];
      if (messages.length) return messages.join(' ');
    }

    if (data?.message && data.message !== VALIDATION_FALLBACK) {
      return data.message;
    }

    if (status === 429) return 'Too many attempts. Please wait a few minutes and try again.';
    if (status === 503) return 'Service is temporarily unavailable. Please try again shortly.';
    if (status === 409) return 'An account with these details already exists.';
    if (status === 422) return data?.message || 'Please check the highlighted fields and try again.';
    if (!err.response) return 'Network error. Check your connection and try again.';
  }

  if (err instanceof Error && err.message) return err.message;
  return 'Something went wrong. Please try again.';
};

export const getApiErrorData = (err: unknown) => {
  if (err instanceof AxiosError) return err.response?.data?.data;
  return null;
};
