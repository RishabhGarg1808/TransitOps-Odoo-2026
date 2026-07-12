import { Router, Request, Response, NextFunction } from 'express';
import { loginSchema } from 'shared';
import { AuthService } from './service.js';

const router = Router();

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.format() });
      return;
    }

    const result = await AuthService.login(parseResult.data);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
