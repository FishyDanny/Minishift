/**
 * Every token is signed and checked with this one algorithm, so a token
 * signed any other way (HS384, HS512, none) is refused.
 */
export const JWT_ALGORITHM = 'HS256' as const;
