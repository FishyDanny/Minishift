/** POST /auth/invite-email (#73): a code made and emailed in one step. */
export interface InviteEmailResult {
  code: string;
  expiresAt: string;
  /** True only when a real provider accepted the message. */
  emailed: boolean;
  /** False while email only logs on the server, so share the code yourself. */
  emailEnabled: boolean;
}
