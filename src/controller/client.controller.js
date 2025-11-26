const mongoose = require("mongoose");
const clientModel = require("../model/clientModel");
const userModel = require("../model/userModel");
const chatModel = require("../model/chatModel");
const { firebase } = require("../firebase");

const sendRequest = async (req, res) => {
  const userId = req.user.userID;
  const { trainerID } = req.body;

  try {
    const user = await userModel.findOne({
      _id: userId,
      role: "user",
    });
    console.log("UserID", userId);
    console.log("User", user);

    if (user.traineeProfile?.isPlanActive) {
      return res.status(409).json({
        status: false,
        message: "You already have an active plan",
      });
    }

    const trainerExist = await userModel.findOne({
      _id: trainerID,
      role: "coach",
    });
    console.log("TrainerFound", trainerExist);
    if (!trainerExist) {
      return res.status(400).json({
        status: false,
        message: "Trainer Does not exist",
      });
    }

    const existingRequest = await clientModel.findOne({
      userID: userId,
      trainerID,
      status: { $in: ["pending", "accepted"] },
    });
    if (existingRequest) {
      const statusMessage =
        existingRequest.status === "accepted"
          ? "You are already a client of this trainer"
          : "You already have a pending request with this trainer";

      return res.status(409).json({
        status: false,
        message: statusMessage,
      });
    }

    const addReq = await clientModel.create({
      userID: userId,
      trainerID,
      status: "pending",
    });
    const updatedTrainer = await userModel.findByIdAndUpdate(
      trainerID,
      { $inc: { "trainerProfile.clientRequests": 1 } },
      { new: true }
    );

    if (!addReq && !updatedTrainer) {
      return res.status(400).json({
        status: false,
        message: "Something went wrong Request cannot be send",
      });
    }

    let notiData = {
      body: `${user.firstName} has sent you a training request`,
      fcmToken: trainerExist?.fcmToken,
    };
    await sendNotification(notiData);
    return res.status(200).json({
      status: true,
      message: "Request has been sent to Trianer",
      data: updatedTrainer,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      status: false,
      message: error.message || "Internal server error",
    });
  }
};

const acceptRequest = async (req, res) => {
  const { reqID } = req.body;
  const userId = req.user.userID;

  if (!reqID) {
    return res.status(400).json({
      status: false,
      message: "Request ID is required",
    });
  }

  try {
    // Check if the request exists
    const request = await clientModel.findById(reqID);
    if (!request) {
      return res.status(404).json({
        status: false,
        message: "Request not found",
      });
    }

    // Check if request is already accepted
    if (request.status === "accepted") {
      return res.status(409).json({
        status: false,
        message: "Request already accepted",
      });
    }

    // Update request status and trainer profile
    const [updatedRequest, updatedTrainer] = await Promise.all([
      clientModel.findByIdAndUpdate(
        reqID,
        { status: "accepted" },
        { new: true }
      ),
      userModel.findByIdAndUpdate(
        request.trainerID,
        {
          $inc: {
            "trainerProfile.clientRequests": -1,
            "trainerProfile.totalClients": 1,
          },
        },
        { new: true }
      ),
    ]);

    if (!updatedRequest || !updatedTrainer) {
      return res.status(400).json({
        status: false,
        message: "Error processing request",
      });
    }

    // Create chat between client and trainer
    const userIds = [userId, request.userID];
    const finduser = await userModel.findById(request.userID);
    // Check if chat already exists
    let notiData = {
      body: `${updatedTrainer.firstName} have accepted your training request`,
      fcmToken: finduser.fcmToken,
    };
    const existChat = await chatModel
      .findOne({
        users: { $all: userIds },
      })
      .lean();

    if (existChat) {
      await sendNotification(notiData);
      return res.status(200).json({
        status: true,
        message: "Request accepted successfully - chat already exists",
        data: {
          request: updatedRequest,
          trainer: updatedTrainer,
          chat: existChat,
        },
      });
    }

    // Create new chat
    const newChat = await chatModel.create({
      users: userIds,
    });

    await sendNotification(notiData);
    return res.status(201).json({
      status: true,
      message: "Request accepted and chat created successfully",
      data: {
        request: updatedRequest,
        trainer: updatedTrainer,
        chat: newChat,
      },
    });
  } catch (error) {
    console.error("Accept request and create chat error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

const deleteRequest = async (req, res) => {
  try {
    const { reqID } = req.body;
    const findReq = await clientModel.findOne({
      _id: reqID,
      status: "pending",
    });

    if (!findReq) {
      return res.status(400).json({
        status: false,
        message: "Cannot find any request",
      });
    }

    const [deletReq, updatedTrainer] = await Promise.all([
      clientModel.findByIdAndDelete({ _id: reqID }),
      userModel.findByIdAndUpdate(
        findReq.trainerID,
        {
          $inc: {
            "trainerProfile.clientRequests": -1,
          },
        },
        { new: true }
      ),
    ]);

    if (!deletReq || !updatedTrainer) {
      return res.status(400).json({
        status: false,
        message: "There is an error deleting the request",
      });
    }
    const finduser = await userModel.findById(findReq.userID);
    let notiData = {
      body: `${updatedTrainer.firstName} have Rejected your training request`,
      fcmToken: finduser.fcmToken,
    };
    await sendNotification(notiData);
    return res.status(200).json({
      status: true,
      message: "Request has been successfully deleted",
    });
  } catch (error) {
    console.error("Get requests error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

const getallRequests = async (req, res) => {
  const trainerID = req.user.userID;
  const limit = parseInt(req.query.limit);
  const page = parseInt(req.query.page);
  const skip = (page - 1) * limit;
  if (!trainerID) {
    return res.status(400).json({
      status: false,
      message: "Trainer ID is required",
    });
  }

  try {
    const totalClients = await clientModel.countDocuments({
      status: "pending",
    });
    const totalPages = Math.ceil(totalClients / limit);
    const clients = await clientModel
      .find({
        trainerID,
        status: "pending",
      })
      .populate({
        path: "userID",
        select:
          "firstName lastName email traineeProfile.profileImage traineeProfile.Dob traineeProfile.gender traineeProfile.weight traineeProfile.height traineeProfile.goalweight ",
      })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    if (clients.length === 0) {
      return res.status(200).json({
        status: true,
        message: "No requests found",
        data: [],
      });
    }

    return res.status(200).json({
      status: true,
      message: "requests retrieved successfully",
      data: clients,
      page: page,
      totalPages: totalPages,
    });
  } catch (error) {
    console.error("Get requests error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

const getClients = async (req, res) => {
  const trainerID = req.user.userID;
  const limit = parseInt(req.query.limit);
  const page = parseInt(req.query.page);
  const skip = (page - 1) * limit;

  if (!trainerID) {
    return res.status(400).json({
      status: false,
      message: "Trainer ID is required",
    });
  }

  try {
    const totalClients = await clientModel.countDocuments({
      status: "accepted",
    });
    const totalPages = Math.ceil(totalClients / limit);
    const clients = await clientModel
      .find({
        trainerID,
        status: "accepted",
      })
      .populate({
        path: "userID",
        select:
          "firstName lastName email traineeProfile.profileImage traineeProfile.Dob traineeProfile.gender traineeProfile.weight traineeProfile.height traineeProfile.goalweight ",
      })
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    if (clients.length === 0) {
      return res.status(200).json({
        status: true,
        message: "No clients found",
        data: [],
      });
    }

    return res.status(200).json({
      status: true,
      message: "Clients retrieved successfully",
      data: clients,
      page: page,
      totalPages: totalPages,
    });
  } catch (error) {
    console.error("Get clients error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

const HomeClient = async (req, res) => {
  const trainerID = req.user.userID;
  console.log("TraineriD", trainerID);

  if (!trainerID) {
    return res.status(400).json({
      status: false,
      message: "Trainer ID is required",
    });
  }

  try {
    const [myClientsCount, myRequestsCount, result] = await Promise.all([
      clientModel.countDocuments({
        trainerID: new mongoose.Types.ObjectId(trainerID),
        status: "accepted",
      }),
      clientModel.countDocuments({
        trainerID: new mongoose.Types.ObjectId(trainerID),
        status: "pending",
      }),
      clientModel.aggregate([
        {
          $match: {
            trainerID: new mongoose.Types.ObjectId(trainerID),
            status: "accepted",
          },
        },

        { $sort: { createdAt: -1 } },

        { $limit: 10 },

        {
          $lookup: {
            from: "users",
            localField: "userID",
            foreignField: "_id",
            as: "userData",
          },
        },
        { $unwind: "$userData" },

        {
          $group: {
            _id: null,
            myClients: {
              $push: {
                clientId: "$_id",
                userId: "$userID",
                firstName: "$userData.firstName",
                lastName: "$userData.lastName",
                email: "$userData.email",
                profileImage: "$userData.traineeProfile.profileImage",
              },
            },
          },
        },

        {
          $addFields: {
            clientProfiles: {
              $slice: ["$myClients.profileImage", 5],
            },
          },
        },

        {
          $lookup: {
            from: "clients",
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      {
                        $eq: [
                          "$trainerID",
                          new mongoose.Types.ObjectId(trainerID),
                        ],
                      },
                      { $eq: ["$status", "pending"] },
                    ],
                  },
                },
              },
              { $sort: { createdAt: -1 } },
              { $limit: 5 },
              {
                $lookup: {
                  from: "users",
                  localField: "userID",
                  foreignField: "_id",
                  as: "userData",
                },
              },
              { $unwind: "$userData" },
              {
                $project: {
                  profileImage: "$userData.traineeProfile.profileImage",
                  _id: 0,
                },
              },
            ],
            as: "myReq",
          },
        },

        {
          $addFields: {
            myReq: "$myReq.profileImage",
          },
        },
        { $project: { _id: 0 } },
      ]),
    ]);
    const aggregatedData = result[0] || {
      myClients: [],
      clientProfiles: [],
      myReq: [],
    };

    return res.status(200).json({
      status: true,
      data: {
        counts: {
          myClients: myClientsCount,
          myRequests: myRequestsCount,
        },
        clients: aggregatedData.myClients || [],
        clientProfiles: aggregatedData.clientProfiles || [],
        pendingRequests: aggregatedData.myReq || [],
      },
    });
  } catch (error) {
    console.error("Error in allClients:", error);
    return res.status(500).json({
      status: false,
      message: "Server error while fetching client data",
    });
  }
};

const sendNotification = async (notificationData) => {
  console.log("NotificationData", notificationData);

  try {
    await firebase.messaging().send({
      token: notificationData?.fcmToken,
      notification: {
        title: "You have new notification",
        body: notificationData?.body,
      },
      data: {
        navigationId: "notification",
        notification_type: "notification",
      },
    });

    console.log("Noti Send");
  } catch (error) {
    console.log("Error in Notification", error);
  }
};
module.exports = {
  sendRequest,
  acceptRequest,
  deleteRequest,
  getallRequests,
  getClients,
  HomeClient,
};
