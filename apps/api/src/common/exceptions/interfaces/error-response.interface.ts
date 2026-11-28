export interface ErrorResponse {
  success: boolean;
  statusCode: number;
  errorCode: string;
  message: string | string[];
  requestId: string | null;
  timestamp: string;
  path: string;
}
