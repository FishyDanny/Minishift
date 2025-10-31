import type { Employee } from '../../../shared/types/user.types';

declare global {
  namespace Express {
    interface Request {
      user?: Employee;
    }
  }
}

export {};
