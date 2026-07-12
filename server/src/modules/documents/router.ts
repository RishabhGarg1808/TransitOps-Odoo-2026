import { Router, Request, Response, NextFunction } from 'express';
import { DocumentsService } from './service.js';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/requireRole.js';

const router = Router();

// Gated: requireAuth on all document actions
router.use(requireAuth);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const vehicleId = req.query.vehicleId as string;
    const list = await DocumentsService.list(vehicleId);
    res.json(list);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireRole(['fleet_manager']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { vehicleId, docType, fileName, fileData, expiryDate } = req.body;
    if (!vehicleId || !docType || !fileName || !fileData) {
      res.status(400).json({ error: 'vehicleId, docType, fileName, and fileData are required fields' });
      return;
    }
    const doc = await DocumentsService.upload({ vehicleId, docType, fileName, fileData, expiryDate });
    res.status(201).json(doc);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/file', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const fileInfo = DocumentsService.getFilePath(id);
    if (!fileInfo) {
      res.status(404).json({ error: 'Document file not found' });
      return;
    }
    res.setHeader('Content-Type', fileInfo.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${fileInfo.fileName}"`);
    res.sendFile(fileInfo.filePath);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireRole(['fleet_manager']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const deleted = await DocumentsService.delete(id);
    if (!deleted) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json({ message: 'Document deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
