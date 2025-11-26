const { storeNotification } = require("../controller/notification.controller");
const { firebase } = require("../firebase");
const userModel = require("../model/userModel");

module.exports = (io) => {
  io.on("connection", (socket) => {
    console.log("User is connected", socket.id);

    socket.on("join_room", (chatId) => {
      socket.join(chatId);
      console.log("Server is joining the room", chatId);
    });
    socket.on("leave_room", (chatId) => {
      socket.leave(chatId);
      console.log("Server is leaving the room ", chatId);
    });

    socket.on("join_chat", (userId) => {
      socket.join(userId);
      console.log("Server is joining the dasdasadroom", userId);
    });
    socket.on("leave_chat", (userId) => {
      socket.leave(userId);
    });

    socket.on("send_message", (data) => {
      console.log("Message Data is available", data);
      io.to(data?.chatID).emit("send_message", data);
      io.to(data?.userId).emit("new_chat", data.chatUpdate);
      sendNotification(data);
    });

    socket.on("disconnect", () => {
      console.log("User is disconnected");
    });
  });
};
const sendNotification = async (notificationData) => {
  console.log("NotificationData", notificationData);

  try {
    const findUser = await userModel.findById(notificationData?.userId);
    console.log("User Data", findUser);
    let data = {
      chatID: notificationData?.chatID,
      userName: notificationData?.user?.firstName,

      profileImage: notificationData?.user?.profileImage,
      userId: notificationData?.userId,
    };
    if (findUser) {
      console.log("sdsadsadsad", findUser);
      await firebase.messaging().send({
        token: findUser.fcmToken,
        notification: {
          title: "New Message",
          body: notificationData?.text,
        },
        data: {
          navigationId: "message",
          notification_type: "chat",
          data: JSON.stringify(data),
        },
      });
    }

    await storeNotification({
      to: notificationData?.userId,
      title: "New Message",
      message: notificationData?.text,
      status: "sent",
      sentAt: new Date(),
    });
    console.log("Noti Send");
  } catch (error) {
    console.log("Error in Notification", error);
  }
};
