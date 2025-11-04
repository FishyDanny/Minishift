/* eslint-disable */
// Augment Express Request to include `user` property typed to shared Employee
declare namespace Express {
  interface Request {
    user?: import('../../../shared/types/user.types').Employee;
  }
}

export {};
