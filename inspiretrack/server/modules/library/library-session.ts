import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { MARKER_ROLE, type LibrarySession } from '@shared/api.interface';

type SessionContext = Pick<Request['userContext'], 'userId' | 'isSystemAccount' | 'userName' | 'roles'>;

export function librarySession(context?: SessionContext): LibrarySession {
  if (!context?.userId || context.isSystemAccount) {
    return { loggedIn: false, canStar: false, user: null };
  }
  return {
    loggedIn: true,
    canStar: context.roles !== undefined && context.roles.includes(MARKER_ROLE),
    user: { userId: context.userId, name: context.userName || '' },
  };
}

export function starActor(context?: SessionContext): string {
  const session = librarySession(context);
  if (!session.user) throw new UnauthorizedException('请先登录飞书');
  if (!session.canStar) throw new ForbiddenException('此账号没有案例标星权限');
  return session.user.userId;
}
