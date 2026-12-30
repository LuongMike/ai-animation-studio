import type { TranslationKey } from '@/config/i18n';

export type AccountType = 'USER' | 'PROVIDER';

export interface RegisterFormValues {
  accountType: AccountType;
  displayName: string;
  email: string;
  phone: string;
  jobTitle: string;
  organization: string;
  preferredLocale: string;
  bio: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
  // Provider-only fields
  studioName: string;
  taxCode: string;
  websiteUrl: string;
  portfolioUrl: string;
  serviceCategories: string;
  providerAgreement: boolean;
}

export type RegisterField = keyof RegisterFormValues;
export type FieldErrors = Partial<Record<RegisterField, TranslationKey>>;

export const INITIAL_REGISTER_VALUES: RegisterFormValues = {
  accountType: 'USER',
  displayName: '',
  email: '',
  phone: '',
  jobTitle: '',
  organization: '',
  preferredLocale: 'vi',
  bio: '',
  password: '',
  confirmPassword: '',
  acceptTerms: false,
  studioName: '',
  taxCode: '',
  websiteUrl: '',
  portfolioUrl: '',
  serviceCategories: '',
  providerAgreement: false,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[0-9\s().-]{10,20}$/;
const NAME_REGEX = /^[\p{L}\p{M}\s'.-]+$/u;
const URL_REGEX = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
const TAX_CODE_REGEX = /^[A-Za-z0-9-]{5,30}$/;

function asText(field: RegisterField, values: RegisterFormValues): string {
  const raw: string | boolean = values[field];
  return typeof raw === 'string' ? raw.trim() : '';
}

export function validateField(field: RegisterField, values: RegisterFormValues): TranslationKey | undefined {
  const isProvider = values.accountType === 'PROVIDER';

  switch (field) {
    case 'displayName': {
      const value = asText(field, values);
      if (!value) return 'required';
      if (value.length < 2) return 'nameTooShort';
      if (value.length > 100) return 'nameTooLong';
      if (!NAME_REGEX.test(value)) return 'nameTooShort';
      return undefined;
    }
    case 'email': {
      const value = asText(field, values);
      if (!value) return 'required';
      if (!EMAIL_REGEX.test(value) || value.length > 255) return 'emailInvalid';
      return undefined;
    }
    case 'phone': {
      const value = asText(field, values);
      if (!value) return undefined;
      const digits = value.replace(/\D/g, '');
      if (!PHONE_REGEX.test(value) || digits.length < 10 || digits.length > 15) return 'phoneInvalid';
      return undefined;
    }
    case 'jobTitle': {
      const value = asText(field, values);
      if (!value) return 'titleRequired';
      if (value.length > 100) return 'nameTooLong';
      return undefined;
    }
    case 'organization': {
      if (asText(field, values).length > 100) return 'organizationTooLong';
      return undefined;
    }
    case 'bio': {
      if (asText(field, values).length > 300) return 'bioTooLong';
      return undefined;
    }
    case 'preferredLocale': {
      if (!asText(field, values)) return 'localeRequired';
      return undefined;
    }
    case 'password': {
      const value = asText(field, values);
      if (!value) return 'required';
      if (value.length < 8) return 'passwordTooShort';
      if (value.length > 128) return 'passwordTooLong';
      if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/\d/.test(value)) return 'passwordWeak';
      return undefined;
    }
    case 'confirmPassword': {
      const value = asText(field, values);
      if (!value) return 'required';
      if (value !== values.password) return 'passwordMismatch';
      return undefined;
    }
    case 'acceptTerms': {
      if (values.acceptTerms !== true) return 'termsRequired';
      return undefined;
    }
    // Provider-only fields: never validated for USER registrations.
    case 'studioName': {
      if (!isProvider) return undefined;
      const value = asText(field, values);
      if (!value) return 'requiredForProvider';
      if (value.length < 2) return 'studioNameTooShort';
      if (value.length > 100) return 'studioNameTooLong';
      return undefined;
    }
    case 'taxCode': {
      if (!isProvider) return undefined;
      const value = asText(field, values);
      if (!value) return undefined;
      if (!TAX_CODE_REGEX.test(value)) return 'taxCodeInvalid';
      return undefined;
    }
    case 'websiteUrl': {
      if (!isProvider) return undefined;
      const value = asText(field, values);
      if (!value) return undefined;
      if (!URL_REGEX.test(value) || value.length > 255) return 'urlInvalid';
      return undefined;
    }
    case 'portfolioUrl': {
      if (!isProvider) return undefined;
      const value = asText(field, values);
      if (!value) return 'requiredForProvider';
      if (!URL_REGEX.test(value) || value.length > 255) return 'urlInvalid';
      return undefined;
    }
    case 'serviceCategories': {
      if (!isProvider) return undefined;
      const value = asText(field, values);
      if (!value) return 'requiredForProvider';
      if (value.length > 255) return 'serviceCategoriesTooLong';
      return undefined;
    }
    case 'providerAgreement': {
      if (!isProvider) return undefined;
      if (values.providerAgreement !== true) return 'providerAgreementRequired';
      return undefined;
    }
  }
}

export function fieldsForAccountType(accountType: AccountType): RegisterField[] {
  const common: RegisterField[] = [
    'displayName', 'email', 'phone', 'jobTitle', 'organization',
    'preferredLocale', 'bio', 'password', 'confirmPassword', 'acceptTerms',
  ];
  if (accountType === 'PROVIDER') {
    return [...common, 'studioName', 'taxCode', 'websiteUrl', 'portfolioUrl', 'serviceCategories', 'providerAgreement'];
  }
  return common;
}

export function validateRegisterForm(values: RegisterFormValues): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of fieldsForAccountType(values.accountType)) {
    const error = validateField(field, values);
    if (error) errors[field] = error;
  }
  return errors;
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}
