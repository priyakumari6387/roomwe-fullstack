const prisma = require('../utils/prismaClient');

// @desc    Add room to a hostel
// @route   POST /api/hostels/:hostelId/rooms
// @access  Private (HOSTEL_OWNER)
const addRoom = async (req, res, next) => {
  try {
    const { hostelId } = req.params;
    
    // Authorization check
    const hostel = await prisma.hostel.findUnique({ where: { id: hostelId } });
    if (!hostel) return res.status(404).json({ success: false, message: 'Hostel not found' });
    
    if (hostel.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Not authorized to add room to this hostel' });
    }

    const { roomNumber, roomType, price, floor, totalBeds, availableBeds, bathroom, facilities } = req.body;

    const room = await prisma.room.create({
      data: {
        hostelId,
        roomNumber,
        roomType: roomType.toLowerCase(),
        price,
        floor,
        totalBeds,
        availableBeds,
        bathroom,
        facilities
      }
    });

    // Invalidate caches
    const { deleteByPattern, deleteCache } = require('../services/cacheService');
    await deleteByPattern('roomwe:hostels:list:*');
    await deleteCache(`roomwe:hostel:${hostelId}`);

    res.status(201).json({ success: true, message: 'Room added successfully', data: room });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a room
// @route   PUT /api/hostels/:hostelId/rooms/:roomId
// @access  Private (HOSTEL_OWNER)
const updateRoom = async (req, res, next) => {
  try {
    const { hostelId, roomId } = req.params;
    
    const hostel = await prisma.hostel.findUnique({ where: { id: hostelId } });
    if (!hostel) return res.status(404).json({ success: false, message: 'Hostel not found' });
    
    if (hostel.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this room' });
    }

    const existingRoom = await prisma.room.findUnique({ where: { id: roomId } });
    if (!existingRoom || existingRoom.hostelId !== hostelId) {
       return res.status(404).json({ success: false, message: 'Room not found in this hostel' });
    }

    const { roomNumber, roomType, price, floor, totalBeds, availableBeds, bathroom, facilities, status } = req.body;
    
    const updateData = {};
    if (roomNumber !== undefined) updateData.roomNumber = roomNumber;
    if (roomType !== undefined) updateData.roomType = roomType.toLowerCase();
    if (price !== undefined) updateData.price = price;
    if (floor !== undefined) updateData.floor = floor;
    if (totalBeds !== undefined) updateData.totalBeds = totalBeds;
    if (availableBeds !== undefined) updateData.availableBeds = availableBeds;
    if (bathroom !== undefined) updateData.bathroom = bathroom;
    if (facilities !== undefined) updateData.facilities = facilities;
    if (status !== undefined) updateData.status = status;

    if (updateData.availableBeds !== undefined && updateData.totalBeds !== undefined) {
       if (updateData.availableBeds > updateData.totalBeds) {
         return res.status(400).json({ success: false, message: 'Available beds cannot exceed total beds' });
       }
    } else if (updateData.availableBeds !== undefined) {
       if (updateData.availableBeds > existingRoom.totalBeds) {
         return res.status(400).json({ success: false, message: 'Available beds cannot exceed total beds' });
       }
    } else if (updateData.totalBeds !== undefined) {
       if (existingRoom.availableBeds > updateData.totalBeds) {
         return res.status(400).json({ success: false, message: 'Available beds cannot exceed total beds' });
       }
    }

    const room = await prisma.room.update({
      where: { id: roomId },
      data: updateData
    });

    // Invalidate caches
    const { deleteByPattern, deleteCache } = require('../services/cacheService');
    await deleteByPattern('roomwe:hostels:list:*');
    await deleteCache(`roomwe:hostel:${hostelId}`);

    res.json({ success: true, message: 'Room updated successfully', data: room });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a room
// @route   DELETE /api/hostels/:hostelId/rooms/:roomId
// @access  Private (HOSTEL_OWNER)
const deleteRoom = async (req, res, next) => {
  try {
    const { hostelId, roomId } = req.params;
    const hostel = await prisma.hostel.findUnique({ where: { id: hostelId } });
    if (!hostel) return res.status(404).json({ success: false, message: 'Hostel not found' });
    if (hostel.ownerId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this room' });
    }

    const existingRoom = await prisma.room.findUnique({ where: { id: roomId } });
    if (!existingRoom || existingRoom.hostelId !== hostelId) {
      return res.status(404).json({ success: false, message: 'Room not found in this hostel' });
    }

    await prisma.room.delete({ where: { id: roomId } });

    const { deleteByPattern, deleteCache } = require('../services/cacheService');
    await deleteByPattern('roomwe:hostels:list:*');
    await deleteCache(`roomwe:hostel:${hostelId}`);

    res.json({ success: true, message: 'Room deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = { addRoom, updateRoom, deleteRoom };
