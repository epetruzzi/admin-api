import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const header: string | undefined = req.headers['authorization'];

    if (!header) throw new UnauthorizedException('Missing Authorization header');

    const [type, token] = header.split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Invalid token');

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET missing');

    try {
      const payload = jwt.verify(token, secret);
      req.user = payload; // opcional, por si después lo usás
      return true;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
