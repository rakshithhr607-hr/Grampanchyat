import express from 'express';
import {
  assignComplaintAdmin,
  createComplaint,
  createEmployeeAdmin,
  generateComplaintReportAdmin,
  getAllComplaintsAdmin,
  getComplaintStatsAdmin,
  getEmployeesAdmin,
  getMyComplaintById,
  getMyComplaints,
  rejectComplaintAdmin,
  submitComplaintFeedback,
  updateComplaintStatusAdmin,
} from '../controllers/complaintController.js';
import { authMiddleware, isAdmin } from '../middlewares/auth.js';
import { handleComplaintImageUpload } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

const isCitizen = (req, res, next) => {
  if (!req.user || !['user', 'citizen'].includes(req.user.role)) {
    return res.status(403).json({
      message: 'Access denied: Citizen account required for this action.',
    });
  }
  return next();
};

// === CITIZEN ROUTES (Strict user ownership) ===
router.post(
  '/',
  authMiddleware,
  isCitizen,
  handleComplaintImageUpload('images', 6),
  createComplaint
);
router.get('/my', authMiddleware, isCitizen, getMyComplaints);
router.get('/my/:id', authMiddleware, isCitizen, getMyComplaintById);
router.patch('/my/:id/feedback', authMiddleware, isCitizen, submitComplaintFeedback);

// === OFFICIAL ROUTES (Sarpanch / Gramsevak / Admin) ===
router.get('/admin/stats', authMiddleware, isAdmin, getComplaintStatsAdmin);
router.get('/admin/report', authMiddleware, isAdmin, generateComplaintReportAdmin);
router.get('/admin/employees', authMiddleware, isAdmin, getEmployeesAdmin);
router.post('/admin/employees', authMiddleware, isAdmin, createEmployeeAdmin);
router.get('/admin/all', authMiddleware, isAdmin, getAllComplaintsAdmin);
router.patch('/admin/:id/assign', authMiddleware, isAdmin, assignComplaintAdmin);
router.patch(
  '/admin/:id/status',
  authMiddleware,
  isAdmin,
  handleComplaintImageUpload('images', 6),
  updateComplaintStatusAdmin
);
router.patch('/admin/:id/reject', authMiddleware, isAdmin, rejectComplaintAdmin);

export default router;
