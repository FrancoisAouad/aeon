export interface Credentials {
  userId: string;
  password: string;
}

export interface JwtTokens {
  refreshToken: string;
  accessToken: string;
}

export type Token = {
  token: string;
};

export interface PrismaUpdateUser {
  firstName?: string;
  lastName?: string;
  email?: string;
  username?: string;
  role?: string;
  verified?: boolean;
  emailToken?: string;
  password?: string;
  resetPasswordToken?: string;
}

export interface Register {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  role: string;
  verified: boolean;
  emailToken: string;
  tenantId: string;
  resetPasswordToken: string;
}

export interface HandleEmailOpions {
  email: string;
  subject: string;
  html: string;
}
