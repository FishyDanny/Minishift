import { Request } from 'express';
import { Employee } from '../../../shared/types/user.types';
import type { ApiKeyAuth } from '../../../shared/types/api-key.types';

export interface AuthRequest extends Request {
  user?: Employee;
  apiKey?: ApiKeyAuth;
}
