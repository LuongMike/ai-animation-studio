export interface ApiErrorBody {
  status: number;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface SystemHealthResponse {
  status: string;
  service: string;
  phase: string;
  timestamp: string;
}
