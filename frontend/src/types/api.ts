export interface ApiErrorBody {
  status: number;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly isNetworkError: boolean;

  constructor(status: number, message: string, code?: string, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.isNetworkError = isNetworkError;
  }
}

export interface SystemHealthResponse {
  status: string;
  service: string;
  phase: string;
  timestamp: string;
}
