// services/notificationService.js
const Notification = require("../model/notificationModel");

const storeNotification = async ({ to, title, message, status, sentAt }) => {
  const notification = new Notification({
    to,
    title,
    message,
    status,
    sentAt,
  });

  return await notification.save();
};

// controllers/notificationController.js

const getNotifications = async (req, res) => {
  const { userID } = req.user;
  console.log("dsa", userID);
  try {
    const notifications = await Notification.find({ to: userID })
      .sort({ createdAt: -1 })
      .populate({
        path: "to",
        select: "traineeProfile.profileImage trainerProfile.profileImage",
      });

    return res.status(200).json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

module.exports = { storeNotification, getNotifications };
