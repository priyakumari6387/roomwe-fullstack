const validateMatchRequest = (req, res, next) => {
  const { receiverId } = req.body;
  if (!receiverId) {
    return res.status(400).json({ success: false, message: 'Please provide receiverId' });
  }
  next();
};

module.exports = { validateMatchRequest };
