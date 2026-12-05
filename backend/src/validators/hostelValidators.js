const validateHostel = (req, res, next) => {
  const { name, address, city, state } = req.body;

  if (!name || !address || !city || !state) {
    return res.status(400).json({ success: false, message: 'Please provide name, address, city, and state' });
  }

  next();
};

const validateRoom = (req, res, next) => {
  const { roomNumber, roomType, price, totalBeds, availableBeds } = req.body;

  if (!roomNumber || !roomType || price === undefined || totalBeds === undefined || availableBeds === undefined) {
    return res.status(400).json({ success: false, message: 'Please provide roomNumber, roomType, price, totalBeds, availableBeds' });
  }

  if (price < 0) {
    return res.status(400).json({ success: false, message: 'Price cannot be negative' });
  }

  if (totalBeds < 1) {
    return res.status(400).json({ success: false, message: 'Total beds must be at least 1' });
  }

  if (availableBeds < 0 || availableBeds > totalBeds) {
    return res.status(400).json({ success: false, message: 'Available beds cannot be negative or greater than total beds' });
  }

  const validTypes = ['single', 'double', 'triple'];
  if (!validTypes.includes(roomType.toLowerCase())) {
    return res.status(400).json({ success: false, message: 'Room type must be single, double, or triple' });
  }

  next();
};

module.exports = { validateHostel, validateRoom };
