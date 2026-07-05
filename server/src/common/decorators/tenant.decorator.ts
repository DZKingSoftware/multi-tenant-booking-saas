
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Extract tenant from request
 */
export const Tenant = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    
    // Can come from subdomain, header, or JWT
    return request.tenant;
  },
);

/**
 * Extract current user from request
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
