const express = require('express');
const {
  createHostel,
  updateHostel,
  deleteHostel,
  getHostels,
  getHostelById,
  getMyHostels,
  uploadHostelPhoto,
  requestVisit,
  addReview
} = require('../controllers/hostelController');
const {
  addRoom,
  updateRoom,
  deleteRoom
} = require('../controllers/roomController');
const { protect, authorize } = require('../middleware/authMiddleware');
const uploadHostel = require('../middleware/uploadHostelMiddleware');
const { validateHostel, validateRoom } = require('../validators/hostelValidators');

const router = express.Router();

// Owner-specific list & photo upload (placed BEFORE /:id)
router.get('/mine', protect, authorize('HOSTEL_OWNER', 'ADMIN'), getMyHostels);
router.post('/upload-photo', protect, authorize('HOSTEL_OWNER', 'ADMIN'), uploadHostel.single('photo'), uploadHostelPhoto);

// Public routes
router.get('/', getHostels);
router.get('/:id', getHostelById);

// Student / authenticated user actions
router.post('/:id/visit', protect, requestVisit);
router.post('/:id/reviews', protect, addReview);

// Protected routes (HOSTEL_OWNER or ADMIN)
router.use(protect);
router.use(authorize('HOSTEL_OWNER', 'ADMIN'));

// Hostel routes
router.post('/', validateHostel, createHostel);
router.put('/:id', updateHostel);
router.delete('/:id', deleteHostel);

// Room routes
router.post('/:hostelId/rooms', validateRoom, addRoom);
router.put('/:hostelId/rooms/:roomId', updateRoom);
router.delete('/:hostelId/rooms/:roomId', deleteRoom);

module.exports = router;
