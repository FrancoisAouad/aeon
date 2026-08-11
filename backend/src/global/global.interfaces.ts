import { Request } from 'express';
import { HttpException } from './exceptions/exception.js';
import { ObjectValue } from './global.types.js';
import { Role } from '../config/enums.js';

export interface LogMessageOptions {
  responseTime: number;
  body?: object;
  error?: HttpException | Error;
}

export interface Exception {
  status: number;
  errorCode: string;
  errorMessage: Message;
}

export interface Message {
  en: string;
  ar: string;
  fr: string;
}

export interface Filter {
  name: string;
  price: [string];
}

export interface Query {
  page?: string | number;
  limit?: string | number;
  skip?: string | number;
  search?: string;
  sortBy?: string;
  sort?: 'asc' | 'desc' | 'ASC' | 'DESC';
  filter?: string; // JSON string from frontend
  currentCurrency?: string;
}

export interface Success {
  success: boolean;
}

export interface CustomObject {
  [key: string]: ObjectValue;
}

export interface LoggerErrorMetadata {
  err: unknown;
}

/**
 * Interface for user in the request header
 */
export interface User {
  role: Role;
  id: string;
}

/**
 * Interface for custom http requests
 */
export interface HttpRequest extends Request {
  user: User;
}
