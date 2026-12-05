const prisma = require('../utils/prismaClient');
const { recordEvent } = require('../analytics/analyticsService');

// @desc    Create a new hostel
// @route   POST /api/hostels
// @access  Private (HOSTEL_OWNER)
const createHostel = async (req, res, next) => {
  try {
    const {
      name, description, address, city, state, latitude, longitude,
      rent, securityDeposit, foodAvailability, rules, amenities, rooms,
      type, gender, locality, nearestCollege, distance, images,
      ownerName, ownerPhone
    } = req.body;

    const validRoomTypes = ['single', 'double', 'triple'];
    const parsedRooms = Array.isArray(rooms)
      ? rooms.map((r) => ({
          roomNumber: String(r.roomNumber || '').trim(),
          roomType: String(r.roomType || 'double').trim().toLowerCase(),
          price: Number(r.price),
          floor: r.floor !== undefined && r.floor !== '' && r.floor !== null ? Number(r.floor) : null,
          totalBeds: Number(r.totalBeds),
          availableBeds: Number(r.availableBeds),
          bathroom: r.bathroom ? String(r.bathroom).trim().toLowerCase() : 'common',
          facilities: r.facilities ? String(r.facilities).trim() : null,
        }))
      : [];

    for (const r of parsedRooms) {
      if (!r.roomNumber || !validRoomTypes.includes(r.roomType) || !Number.isFinite(r.price) || r.price < 0 ||
          !Number.isFinite(r.totalBeds) || r.totalBeds < 1 || !Number.isFinite(r.availableBeds) ||
          r.availableBeds < 0 || r.availableBeds > r.totalBeds) {
        return res.status(400).json({
          success: false,
          message: 'Each room needs a valid roomNumber, roomType (single/double/triple), non-negative price, and valid bed counts.'
        });
      }
    }

    const numOrNull = (v) => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

    const createdHostel = await prisma.$transaction(async (tx) => {
      const hostel = await tx.hostel.create({
        data: {
          ownerId: req.user.id,
          name: String(name).trim(),
          description: description || null,
          address: String(address).trim(),
          city: String(city).trim(),
          state: String(state).trim(),
          latitude: numOrNull(latitude),
          longitude: numOrNull(longitude),
          rent: numOrNull(rent),
          securityDeposit: numOrNull(securityDeposit),
          foodAvailability: Boolean(foodAvailability),
          rules: rules || null,
          type: type || 'PG',
          gender: gender || 'Co-ed',
          locality: locality || null,
          nearestCollege: nearestCollege || null,
          distance: distance || null,
          images: Array.isArray(images) ? images.filter(Boolean) : [],
          ownerName: ownerName || null,
          ownerPhone: ownerPhone || null,
        }
      });

      if (amenities && Array.isArray(amenities)) {
        const seen = new Set();
        for (const am of amenities) {
          const amName = String(am).trim().toLowerCase();
          if (!amName || seen.has(amName)) continue;
          seen.add(amName);

          let amenityRecord = await tx.amenity.findUnique({ where: { name: amName } });
          if (!amenityRecord) {
            amenityRecord = await tx.amenity.create({ data: { name: amName } });
          }
          await tx.hostelAmenity.create({
            data: { hostelId: hostel.id, amenityId: amenityRecord.id }
          });
        }
      }

      if (parsedRooms.length > 0) {
        await tx.room.createMany({
          data: parsedRooms.map((r) => ({ ...r, hostelId: hostel.id }))
        });
      }

      return tx.hostel.findUnique({
        where: { id: hostel.id },
        include: {
          amenities: { include: { amenity: true } },
          rooms: true
        }
      });
    });

    // Analytics
    await recordEvent('HOSTEL_CREATED', { hostelId: createdHostel.id, ownerId: createdHostel.ownerId });

    // Invalidate list cache
    const { deleteByPattern } = require('../services/cacheService');
    await deleteByPattern('roomwe:hostels:list:*');

    res.status(201).json({
      success: true,
      message: 'Hostel created successfully',
      data: {
        ...createdHostel,
        amenities: createdHostel.amenities.map((a) => a.amenity.name)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a hostel
// @route   PUT /api/hostels/:id
// @access  Private (HOSTEL_OWNER)
const updateHostel = async (req, res, next) => {
  try {
    const hostelId = req.params.id;

    // Check ownership
    const existingHostel = await prisma.hostel.findUnique({ where: { id: hostelId } });
    if (!existingHostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }
    if (existingHostel.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this hostel' });
    }

    const {
      name, description, address, city, state, latitude, longitude,
      rent, securityDeposit, foodAvailability, rules, status, amenities,
      type, gender, locality, nearestCollege, distance, images,
      ownerName, ownerPhone
    } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (address !== undefined) updateData.address = address;
    if (city !== undefined) updateData.city = city;
    if (state !== undefined) updateData.state = state;
    if (latitude !== undefined) updateData.latitude = latitude;
    if (longitude !== undefined) updateData.longitude = longitude;
    if (rent !== undefined) updateData.rent = rent;
    if (securityDeposit !== undefined) updateData.securityDeposit = securityDeposit;
    if (foodAvailability !== undefined) updateData.foodAvailability = foodAvailability;
    if (rules !== undefined) updateData.rules = rules;
    if (status !== undefined) updateData.status = status;
    if (type !== undefined) updateData.type = type;
    if (gender !== undefined) updateData.gender = gender;
    if (locality !== undefined) updateData.locality = locality;
    if (nearestCollege !== undefined) updateData.nearestCollege = nearestCollege;
    if (distance !== undefined) updateData.distance = distance;
    if (Array.isArray(images)) updateData.images = images;
    if (ownerName !== undefined) updateData.ownerName = ownerName;
    if (ownerPhone !== undefined) updateData.ownerPhone = ownerPhone;

    if (amenities && Array.isArray(amenities)) {
      await prisma.$transaction(async (tx) => {
        // Clear old
        await tx.hostelAmenity.deleteMany({ where: { hostelId } });
        // Set new
        for (const am of amenities) {
          const amName = am.trim().toLowerCase();
          if (!amName) continue;
          let amenityRecord = await tx.amenity.findUnique({ where: { name: amName } });
          if (!amenityRecord) {
            amenityRecord = await tx.amenity.create({ data: { name: amName } });
          }
          await tx.hostelAmenity.create({
            data: { hostelId, amenityId: amenityRecord.id }
          });
        }
      });
    }

    const updatedHostel = await prisma.hostel.update({
      where: { id: hostelId },
      data: updateData,
      include: {
        amenities: { include: { amenity: true } }
      }
    });

    // Invalidate caches
    const { deleteByPattern, deleteCache } = require('../services/cacheService');
    await deleteByPattern('roomwe:hostels:list:*');
    await deleteCache(`roomwe:hostel:${hostelId}`);

    res.json({ success: true, message: 'Hostel updated', data: updatedHostel });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all hostels with filtering
// @route   GET /api/hostels
// @access  Public
const getHostels = async (req, res, next) => {
  try {
    const { city, minPrice, maxPrice, roomType, amenities, available, page = 1, limit = 20 } = req.query;

    const pageNum = parseInt(page, 10);
    const limitNum = Math.min(parseInt(limit, 10), 100); // Max 100 limit
    const skip = (pageNum - 1) * limitNum;

    // Cache key generation
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256').update(JSON.stringify({ city, minPrice, maxPrice, roomType, amenities, available, page: pageNum, limit: limitNum })).digest('hex');
    const cacheKey = `roomwe:hostels:list:${hash}`;

    const { getCache, setCache } = require('../services/cacheService');
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    const whereClause = { status: 'ACTIVE' };

    if (city) {
      whereClause.city = { contains: city, mode: 'insensitive' };
    }

    // Room filtering (price, type, availability)
    const roomFilter = {};
    let includeRoomFilter = false;

    if (minPrice || maxPrice) {
      roomFilter.price = {};
      if (minPrice) roomFilter.price.gte = parseInt(minPrice);
      if (maxPrice) roomFilter.price.lte = parseInt(maxPrice);
      includeRoomFilter = true;
    }
    
    if (roomType) {
      roomFilter.roomType = roomType.toLowerCase();
      includeRoomFilter = true;
    }

    if (available === 'true') {
      roomFilter.availableBeds = { gt: 0 };
      includeRoomFilter = true;
    }

    if (includeRoomFilter) {
      whereClause.rooms = { some: roomFilter };
    }

    if (amenities) {
      const amList = amenities.split(',').map(a => a.trim().toLowerCase());
      whereClause.amenities = {
        some: {
          amenity: {
            name: { in: amList }
          }
        }
      };
    }

    const hostels = await prisma.hostel.findMany({
      where: whereClause,
      include: {
        amenities: { include: { amenity: true } },
        rooms: true
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum
    });

    // Formatting amenities for easy usage
    const formattedHostels = hostels.map(h => {
      return {
        ...h,
        amenities: h.amenities.map(a => a.amenity.name)
      }
    });

    const responseData = { success: true, count: formattedHostels.length, page: pageNum, data: formattedHostels };
    await setCache(cacheKey, responseData, 300); // 5 minutes TTL
    res.json(responseData);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single hostel details
// @route   GET /api/hostels/:id
// @access  Public
const getHostelById = async (req, res, next) => {
  try {
    const { getCache, setCache } = require('../services/cacheService');
    const cacheKey = `roomwe:hostel:${req.params.id}`;
    
    const cachedData = await getCache(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    const hostel = await prisma.hostel.findUnique({
      where: { id: req.params.id },
      include: {
        amenities: { include: { amenity: true } },
        rooms: true,
        owner: { select: { email: true, role: true } }, // Contact info basic
        reviews: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: { user: { select: { studentProfile: { select: { name: true } } } } }
        }
      }
    });

    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }

    // Analytics
    // Safely record view. We don't necessarily have req.user if endpoint is public, 
    // but if it exists we can log it.
    await recordEvent('HOSTEL_VIEWED', { 
      hostelId: hostel.id, 
      userId: req.user ? req.user.id : null 
    });

    const formattedHostel = {
      ...hostel,
      amenities: hostel.amenities.map(a => a.amenity.name)
    };

    const responseData = { success: true, data: formattedHostel };
    await setCache(cacheKey, responseData, 300); // 5 minutes TTL

    res.json(responseData);
  } catch (error) {
    next(error);
  }
};

// @desc    Request a hostel visit (authenticated student)
// @route   POST /api/hostels/:id/visit
// @access  Private
const requestVisit = async (req, res, next) => {
  try {
    const hostel = await prisma.hostel.findUnique({ where: { id: req.params.id } });
    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }

    const { preferredDate, note } = req.body || {};

    await prisma.$transaction(async (tx) => {
      await tx.notification.create({
        data: {
          userId: hostel.ownerId,
          type: 'HOSTEL_VISIT',
          content: `Visit requested for ${hostel.name}${preferredDate ? ` on ${preferredDate}` : ''}${note ? `: ${note}` : ''}`
        }
      });
      await tx.notification.create({
        data: {
          userId: req.user.id,
          type: 'HOSTEL_VISIT',
          content: `Your visit request for ${hostel.name}${preferredDate ? ` (${preferredDate})` : ''} has been sent to ${hostel.ownerName || 'the owner'}.`
        }
      });
    });

    await recordEvent('HOSTEL_VISIT_REQUESTED', {
      hostelId: hostel.id,
      userId: req.user.id,
      preferredDate: preferredDate || null
    });

    res.status(201).json({
      success: true,
      message: `Visit request sent for ${hostel.name}!`
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a review for a hostel
// @route   POST /api/hostels/:id/reviews
// @access  Private
const addReview = async (req, res, next) => {
  try {
    const hostel = await prisma.hostel.findUnique({ where: { id: req.params.id } });
    if (!hostel) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }

    const ratingNum = Number(req.body?.rating);
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';

    if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
    }

    const review = await prisma.review.create({
      data: {
        userId: req.user.id,
        hostelId: hostel.id,
        rating: ratingNum,
        comment: comment || null
      },
      include: {
        user: { select: { studentProfile: { select: { name: true } } } }
      }
    });

    const agg = await prisma.review.aggregate({
      where: { hostelId: hostel.id },
      _avg: { rating: true }
    });

    if (agg._avg.rating !== null) {
      await prisma.hostel.update({
        where: { id: hostel.id },
        data: { rating: Number(agg._avg.rating.toFixed(1)) }
      });
    }

    const { deleteByPattern, deleteCache } = require('../services/cacheService');
    await deleteByPattern('roomwe:hostels:list:*');
    await deleteCache(`roomwe:hostel:${hostel.id}`);

    res.status(201).json({ success: true, message: 'Review submitted', data: review });
  } catch (error) {
    next(error);
  }
};

// @desc    Get hostels owned by current landlord/owner
// @route   GET /api/hostels/mine
// @access  Private (HOSTEL_OWNER, ADMIN)
const getMyHostels = async (req, res, next) => {
  try {
    const hostels = await prisma.hostel.findMany({
      where: req.user.role === 'ADMIN' ? {} : { ownerId: req.user.id },
      include: {
        amenities: { include: { amenity: true } },
        rooms: { orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }] },
        _count: { select: { reviews: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const formatted = hostels.map((h) => ({
      ...h,
      amenities: h.amenities.map((a) => a.amenity.name)
    }));

    res.json({ success: true, count: formatted.length, data: formatted });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a hostel
// @route   DELETE /api/hostels/:id
// @access  Private (HOSTEL_OWNER, ADMIN)
const deleteHostel = async (req, res, next) => {
  try {
    const existing = await prisma.hostel.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Hostel not found' });
    }
    if (existing.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this hostel' });
    }

    await prisma.hostel.delete({ where: { id: req.params.id } });

    const { deleteByPattern, deleteCache } = require('../services/cacheService');
    await deleteByPattern('roomwe:hostels:list:*');
    await deleteCache(`roomwe:hostel:${req.params.id}`);

    res.json({ success: true, message: 'Hostel deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload a hostel image
// @route   POST /api/hostels/upload-photo
// @access  Private (HOSTEL_OWNER, ADMIN)
const uploadHostelPhoto = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Please upload an image file' });
  }
  const url = `/uploads/hostels/${req.file.filename}`;
  res.status(201).json({ success: true, data: { url } });
};

module.exports = {
  createHostel,
  updateHostel,
  deleteHostel,
  getHostels,
  getHostelById,
  getMyHostels,
  uploadHostelPhoto,
  requestVisit,
  addReview
};
