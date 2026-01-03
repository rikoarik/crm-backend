import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { UsersService } from '../../users/users.service';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(private usersService: UsersService) { }

  use(req: Request, res: Response, next: NextFunction) {
    // Legacy x-username auth removed.
    // Authentication is now handled by JwtAuthGuard using Bearer tokens.
    next();
  }
}

