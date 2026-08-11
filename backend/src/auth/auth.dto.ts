import { Role } from '../config/enums.js';
import { IsString, MinLength, MaxLength, IsEmail, IsIn, IsJWT } from 'class-validator';

export class RegisterDto {
  @IsString()
  @MinLength(2, { message: 'firstname must be at least 2 character' })
  @MaxLength(20, { message: 'username must be at most 20 characters' })
  firstName: string;

  @IsString()
  @MinLength(2, { message: 'username must be at least 2 character' })
  @MaxLength(20, { message: 'username must be at most 20 characters' })
  lastName: string;

  @IsString({ message: 'username is not valid' })
  @MinLength(5, { message: 'username must be at least 5 character' })
  @MaxLength(32, { message: 'username must be at most 32 characters' })
  username: string;

  @IsString()
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6, { message: 'password must be at least 6 character' })
  @MaxLength(32, { message: 'password must be at most 32 characters' })
  password: string;

  @IsString()
  @MinLength(6, { message: 'password must be at least 6 character' })
  @MaxLength(32, { message: 'password must be at most 32 characters' })
  confirmPassword: string;

  @IsString()
  @IsIn(Object.values(Role))
  role: string;
}

export class LoginDto {
  @IsString()
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6, { message: 'password must be at least 6 character' })
  @MaxLength(32, { message: 'password must be at most 32 characters' })
  password: string;
}

export class ForgotPasswordDto {
  @IsString()
  @IsEmail()
  email: string;
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(6, { message: 'password must be at least 6 character' })
  @MaxLength(32, { message: 'password must be at most 32 characters' })
  password: string;

  @IsString()
  @MinLength(6, { message: 'password must be at least 6 character' })
  @MaxLength(32, { message: 'password must be at most 32 characters' })
  confirmPassword: string;

  token: string;
}

export class LogoutDto {
  @IsString()
  @IsJWT()
  refreshToken: string;
}

export class RefreshTokenDto {
  @IsString()
  @IsJWT()
  refreshToken: string;
}
