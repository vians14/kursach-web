import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUser, RequestWithUser } from './jwt-auth.guard';

/**
 * Достаёт текущего пользователя из запроса: @CurrentUser() user: AuthUser.
 * Работает только вместе с JwtAuthGuard.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const req = ctx.switchToHttp().getRequest<RequestWithUser>();
    return req.user!;
  }
);
