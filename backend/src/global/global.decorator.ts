import { SetMetadata } from '@nestjs/common';
import { Role } from '../config/enums.js';

/**
 * @decorator Used to disable log message when sending sensitive data
 */
export const DisableLog = () => SetMetadata('disableLog', true);

/**
 * @decorator Used to set specific role for an api
 */
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);
