import { Request } from 'express';
import { Employee } from '../../../shared/types/user.types';

export interface AuthRequest extends Request {
  user?: Employee;
}
