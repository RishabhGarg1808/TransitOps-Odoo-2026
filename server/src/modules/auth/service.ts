import bcrypt from 'bcrypt';
import { prisma } from '../../lib/prisma.js';
import { generateToken, TokenPayload } from '../../lib/jwt.js';
import { LoginInput } from 'shared';

export class AuthService {
  static async login(input: LoginInput): Promise<{ user: Omit<TokenPayload, 'userId'> & { id: string }, token: string }> {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user) {
      throw { status: 401, message: 'Invalid email or password' };
    }

    const isMatch = await bcrypt.compare(input.password, user.password_hash);
    if (!isMatch) {
      throw { status: 401, message: 'Invalid email or password' };
    }

    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      driverId: user.driverId,
    };

    const token = generateToken(payload);

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        driverId: user.driverId,
      },
      token,
    };
  }
}
