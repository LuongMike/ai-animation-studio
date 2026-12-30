import type { Language } from '@/stores/preferences-store';

/** Stable, user-facing keys for backend error codes and HTTP status fallbacks. */
export type ErrorMessageKey =
  | 'invalidCredentials'
  | 'accountSuspended'
  | 'sessionExpired'
  | 'emailTaken'
  | 'studioNameRequired'
  | 'portfolioUrlInvalid'
  | 'websiteUrlInvalid'
  | 'serviceCategoriesRequired'
  | 'providerAgreementRequired'
  | 'invalidResetToken'
  | 'invalidCurrentPassword'
  | 'cannotSuspendAdmin'
  | 'userNotFound'
  | 'validationFailed'
  | 'rateLimited'
  | 'serverError'
  | 'networkError'
  | 'loginFailed'
  | 'registerFailed'
  | 'requestFailed';

export const errorMessages: Record<Language, Record<ErrorMessageKey, string>> = {
  vi: {
    invalidCredentials: 'Email hoặc mật khẩu không chính xác. Vui lòng thử lại.',
    accountSuspended: 'Tài khoản này đã bị tạm ngưng. Vui lòng liên hệ quản trị viên.',
    sessionExpired: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    emailTaken: 'Email này đã được sử dụng. Vui lòng dùng email khác hoặc đăng nhập.',
    studioNameRequired: 'Vui lòng nhập tên studio / doanh nghiệp.',
    portfolioUrlInvalid: 'Link portfolio không hợp lệ (cần bắt đầu bằng http:// hoặc https://).',
    websiteUrlInvalid: 'Website chính thức không hợp lệ (cần bắt đầu bằng http:// hoặc https://).',
    serviceCategoriesRequired: 'Vui lòng chọn hoặc nhập lĩnh vực cung cấp.',
    providerAgreementRequired: 'Bạn cần cam kết chính sách nhà cung cấp để tiếp tục.',
    invalidResetToken: 'Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
    invalidCurrentPassword: 'Mật khẩu hiện tại không chính xác.',
    cannotSuspendAdmin: 'Không thể tạm ngưng tài khoản quản trị viên.',
    userNotFound: 'Không tìm thấy người dùng yêu cầu.',
    validationFailed: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại các trường đã nhập.',
    rateLimited: 'Yêu cầu quá nhanh. Vui lòng đợi một chút rồi thử lại.',
    serverError: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
    networkError: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối và thử lại.',
    loginFailed: 'Không thể đăng nhập lúc này. Vui lòng thử lại.',
    registerFailed: 'Không thể hoàn tất đăng ký lúc này. Vui lòng thử lại.',
    requestFailed: 'Yêu cầu chưa được xử lý. Vui lòng thử lại.',
  },
  en: {
    invalidCredentials: 'Incorrect email or password. Please try again.',
    accountSuspended: 'This account has been suspended. Please contact an administrator.',
    sessionExpired: 'Your session has expired. Please sign in again.',
    emailTaken: 'This email is already in use. Try another email or sign in.',
    studioNameRequired: 'Please enter your studio or business name.',
    portfolioUrlInvalid: 'Invalid portfolio URL (must start with http:// or https://).',
    websiteUrlInvalid: 'Invalid website URL (must start with http:// or https://).',
    serviceCategoriesRequired: 'Please select or enter your service categories.',
    providerAgreementRequired: 'Please accept the provider agreement to continue.',
    invalidResetToken: 'This password reset token is invalid or has expired.',
    invalidCurrentPassword: 'Your current password is incorrect.',
    cannotSuspendAdmin: 'Administrator accounts cannot be suspended.',
    userNotFound: 'The requested user was not found.',
    validationFailed: 'Some fields are invalid. Please review your input.',
    rateLimited: 'Too many requests. Please wait a moment and try again.',
    serverError: 'Something went wrong on our side. Please try again later.',
    networkError: 'Unable to reach the server. Check your connection and try again.',
    loginFailed: 'Unable to sign in right now. Please try again.',
    registerFailed: 'Unable to complete registration right now. Please try again.',
    requestFailed: 'Your request could not be completed. Please try again.',
  },
  ja: {
    invalidCredentials: 'メールアドレスまたはパスワードが違います。もう一度お試しください。',
    accountSuspended: 'このアカウントは一時停止中です。管理者にお問い合わせください。',
    sessionExpired: 'セッションの有効期限が切れました。再度ログインしてください。',
    emailTaken: 'このメールアドレスは既に使用されています。別のアドレスかログインをお試しください。',
    studioNameRequired: 'スタジオ／法人名を入力してください。',
    portfolioUrlInvalid: 'ポートフォリオ URL が正しくありません（http:// または https:// で始めてください）。',
    websiteUrlInvalid: '公式サイト URL が正しくありません（http:// または https:// で始めてください）。',
    serviceCategoriesRequired: '提供サービス分野を入力してください。',
    providerAgreementRequired: '続行するには提供者規約に同意してください。',
    invalidResetToken: '再設定トークンが無効か、有効期限が切れています。',
    invalidCurrentPassword: '現在のパスワードが正しくありません。',
    cannotSuspendAdmin: '管理者アカウントは一時停止できません。',
    userNotFound: '指定されたユーザーが見つかりません。',
    validationFailed: '入力内容に誤りがあります。各項目をご確認ください。',
    rateLimited: 'リクエストが集中しています。しばらく待ってからお試しください。',
    serverError: 'サーバーで問題が発生しました。しばらくしてからお試しください。',
    networkError: 'サーバーに接続できません。ネットワークをご確認のうえお試しください。',
    loginFailed: '現在ログインできません。もう一度お試しください。',
    registerFailed: '現在登録を完了できません。もう一度お試しください。',
    requestFailed: 'リクエストを処理できませんでした。もう一度お試しください。',
  },
};

const backendCodeToMessageKey: Record<string, ErrorMessageKey> = {
  INVALID_CREDENTIALS: 'invalidCredentials',
  AUTH_REQUIRED: 'sessionExpired',
  INVALID_REFRESH_TOKEN: 'sessionExpired',
  ACCOUNT_SUSPENDED: 'accountSuspended',
  EMAIL_TAKEN: 'emailTaken',
  STUDIO_NAME_REQUIRED: 'studioNameRequired',
  PORTFOLIO_URL_INVALID: 'portfolioUrlInvalid',
  WEBSITE_URL_INVALID: 'websiteUrlInvalid',
  SERVICE_CATEGORIES_REQUIRED: 'serviceCategoriesRequired',
  PROVIDER_AGREEMENT_REQUIRED: 'providerAgreementRequired',
  INVALID_RESET_TOKEN: 'invalidResetToken',
  INVALID_CURRENT_PASSWORD: 'invalidCurrentPassword',
  CANNOT_SUSPEND_ADMIN: 'cannotSuspendAdmin',
  USER_NOT_FOUND: 'userNotFound',
  FORBIDDEN: 'requestFailed',
};

const statusToMessageKey: Record<number, ErrorMessageKey> = {
  400: 'validationFailed',
  401: 'invalidCredentials',
  403: 'requestFailed',
  404: 'userNotFound',
  409: 'emailTaken',
  422: 'validationFailed',
  429: 'rateLimited',
  500: 'serverError',
  502: 'serverError',
  503: 'serverError',
  504: 'serverError',
};

/** Maps a backend problem detail (or HTTP status) to a localized, user-friendly message. */
export function resolveErrorMessage(
  language: Language,
  codeOrTitle?: string,
  status?: number,
  networkFailure = false,
  fallbackKey: ErrorMessageKey = 'requestFailed',
): string {
  const messages = errorMessages[language];
  if (networkFailure) return messages.networkError;

  const normalized = codeOrTitle?.trim().toUpperCase() ?? '';
  const keyFromCode = backendCodeToMessageKey[normalized];
  if (keyFromCode) return messages[keyFromCode];

  // Spring Boot's default problem+json titles are generic words like "Unauthorized".
  if (normalized.includes('SUSPEND')) return messages.accountSuspended;
  if (normalized.includes('UNAUTHORIZED') || normalized.includes('CREDENTIAL')) {
    return messages.invalidCredentials;
  }

  const keyFromStatus = status !== undefined ? statusToMessageKey[status] : undefined;
  return messages[keyFromStatus ?? fallbackKey];
}
