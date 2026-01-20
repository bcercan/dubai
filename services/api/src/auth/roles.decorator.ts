import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export type Role = 'woman' | 'man' | 'admin' | 'moderator' | 'support' | 'finance';

export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

