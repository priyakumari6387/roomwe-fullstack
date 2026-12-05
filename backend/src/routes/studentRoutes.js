const express = require('express');
const {
  getProfile,
  updateProfile,
  uploadPhoto
} = require('../controllers/studentController');
const {
  getPreferences,
  updatePreferences
} = require('../controllers/preferenceController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { validateStudentProfile } = require('../validators/studentValidators');

const router = express.Router();

// All routes here are protected and restricted to students
router.use(protect);
router.use(authorize('STUDENT'));

router.route('/me')
  .get(getProfile)
  .put(validateStudentProfile, updateProfile);

router.post('/me/photo', upload.single('photo'), uploadPhoto);
router.route('/me/preferences')
  .get(getPreferences)
  .put(updatePreferences);
module.exports = router;
