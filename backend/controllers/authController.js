const verifyAppleId = async (req, res) => {
  try {
    // yahan se hum jaan bujh ke error bhej rahe hain
    // taki tera Verification Failed popup aaye
    return res.status(503).json({
      success: false,
      message: "There was an error connecting to Apple ID Server."
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { verifyAppleId };
