import { Router } from 'express';
import {
  acceptConsultation,
  completeConsultation,
  downloadDoctorReport,
  downloadSharedReport,
  getConsultationDetails,
  getDoctorConsultations,
  getDoctorFeedback,
  getDoctorPatientBrief,
  getMyConsultations,
  getMyDoctorReports,
  issueDoctorReport,
  postConsultationMessage,
  rejectConsultation,
  requestConsultation,
  shareReportToDoctor,
  submitConsultationFeedback,
} from '../controllers/consultationController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { uploadSingleReport } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(requireAuth);

function optionalReportUpload(req, res, next) {
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('multipart/form-data')) {
    return uploadSingleReport(req, res, next);
  }
  return next();
}

// Patient (user) consultation routes
router.post('/request', requireRole('user'), requestConsultation);
router.get('/mine', requireRole('user'), getMyConsultations);
router.get('/my-doctor-reports', requireRole('user'), getMyDoctorReports);
router.post('/:id/feedback', requireRole('user'), submitConsultationFeedback);
router.post('/:id/share-report', requireRole('user'), uploadSingleReport, shareReportToDoctor);

// Doctor consultation routes
router.get('/doctor/requests', requireRole('doctor'), getDoctorConsultations);
router.get('/doctor/feedback', requireRole('doctor'), getDoctorFeedback);
router.post('/:id/accept', requireRole('doctor'), acceptConsultation);
router.post('/:id/reject', requireRole('doctor'), rejectConsultation);
router.post('/:id/doctor-report', requireRole('doctor'), optionalReportUpload, issueDoctorReport);
router.get('/:id/patient-brief', requireRole('doctor'), getDoctorPatientBrief);

// Download doctor-issued report (user or issuing doctor)
router.get('/doctor-reports/:reportId/download', requireRole('user', 'doctor'), downloadDoctorReport);

// Shared consultation thread routes (owning user or assigned doctor)
router.get('/:id', requireRole('user', 'doctor'), getConsultationDetails);
router.post('/:id/messages', requireRole('user', 'doctor'), postConsultationMessage);
router.post('/:id/complete', requireRole('user', 'doctor'), completeConsultation);
router.get('/:id/shared-reports/:reportId/download', requireRole('user', 'doctor'), downloadSharedReport);

export default router;
