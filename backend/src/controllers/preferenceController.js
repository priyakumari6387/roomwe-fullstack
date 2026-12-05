const prisma = require('../utils/prismaClient');
const { deleteByPattern } = require('../services/cacheService');

// @desc    Get current student's preferences
// @route   GET /api/students/me/preferences
// @access  Private (STUDENT)
const getPreferences = async (req, res, next) => {
  try {
    const preferences = await prisma.studentPreference.findUnique({
      where: { userId: req.user.id }
    });

    if (!preferences) {
      return res.status(404).json({
        success: false,
        message: 'Student preferences not found'
      });
    }

    res.json({
      success: true,
      data: preferences
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update current student's preferences
// @route   PUT /api/students/me/preferences
// @access  Private (STUDENT)
const updatePreferences = async (req, res, next) => {
  try {
    const {
      food,
      sleep,
      lifestyle,
      cleanliness,
      noise,
      roomType,
      budgetMin,
      budgetMax,
      state,
      city,
      area,
      floor
    } = req.body;

    // Basic budget validation
    if (
      budgetMin !== undefined &&
      budgetMax !== undefined &&
      budgetMin !== null &&
      budgetMax !== null &&
      Number(budgetMin) > Number(budgetMax)
    ) {
      return res.status(400).json({
        success: false,
        message: 'budgetMin cannot be greater than budgetMax'
      });
    }

    const preferences = await prisma.studentPreference.upsert({
      where: {
        userId: req.user.id
      },
      update: {
        food,
        sleep,
        lifestyle,
        cleanliness,
        noise,
        roomType,
        budgetMin: budgetMin !== undefined ? budgetMin : undefined,
        budgetMax: budgetMax !== undefined ? budgetMax : undefined,
        state,
        city,
        area,
        floor
      },
      create: {
        userId: req.user.id,
        food,
        sleep,
        lifestyle,
        cleanliness,
        noise,
        roomType,
        budgetMin,
        budgetMax,
        state,
        city,
        area,
        floor
      }
    });

    // Preferences affect recommendations, so invalidate recommendation cache.
    try {
      await deleteByPattern('roomwe:recommendations:*');
    } catch (cacheError) {
      console.warn(
        'Failed to invalidate recommendation cache:',
        cacheError.message
      );
    }

    res.json({
      success: true,
      message: 'Preferences updated successfully',
      data: preferences
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPreferences,
  updatePreferences
};
