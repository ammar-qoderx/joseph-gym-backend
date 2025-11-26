const { default: mongoose } = require("mongoose");
const User = require("../model/userModel");
const Client = require("../model/clientModel");


// const getAllTrainer = async (req, res) => {
//   const { userID } = req.user;
//   const limit = parseInt(req.query.limit);
//   const page = parseInt(req.query.page);
//   const skip = (page - 1) * limit;
//   console.log("Limitt", limit);
//   try {
//     const totalTrainers = await User.countDocuments({ role: "coach" });
//     const totalPages = Math.ceil(totalTrainers / limit);

//     const allTrainers = await User.aggregate([
//       {
//         $match: {
//           role: "coach",
//         },
//       },

//       {
//         $lookup: {
//           from: "rates",
//           let: { coachId: "$_id" },
//           pipeline: [
//             {
//               $match: {
//                 $expr: {
//                   $eq: ["$trainerID", "$$coachId"],
//                 },
//               },
//             },
//           ],
//           as: "isRating",
//         },
//       },

//       {
//         $addFields: {
//           "trainerProfile.rating": {
//             $ifNull: [{ $avg: "$isRating.rating" }, 0],
//           },
//         },
//       },
//       {
//         $project: {
//           email: 1,
//           role: 1,
//           trainerProfile: 1,
//           myRequests: 1,
//           firstName: 1,
//           lastName: 1,
//         },
//       },
//       {
//         $skip: skip,
//       },
//       {
//         $limit: limit,
//       },
//       {
//         $sort: { createdAt: -1 },
//       },
//     ]);
//     res.status(200).json({
//       data: allTrainers,
//       message: "all Trainers are available",
//       page: page,
//       totalPages: totalPages,
//     });
//   } catch (error) {
//     return res.status(500).json({
//       status: false,
//       message: error.message || "Internal server error",
//     });
//   }
// };

// const getAllTrainer = async (req, res) => {
//   const { userID } = req.user;
//   const limit = parseInt(req.query.limit);
//   const page = parseInt(req.query.page);
//   const skip = (page - 1) * limit;

//   // Get name search query

// const res =await  Client.find({role:"coach"}) 


//   const nameSearch = req.query.name || "";

//   try {
//     // Base match condition for coaches
//     const baseMatch = { role: "coach" };

//     // Add name search if provided
//     if (nameSearch) {
//       baseMatch.$or = [
//         { firstName: { $regex: nameSearch, $options: "i" } }, 
//         { lastName: { $regex: nameSearch, $options: "i" } },
//       ];
//     }




//     const totalTrainers = await User.countDocuments(baseMatch);
//     const totalPages = Math.ceil(totalTrainers / limit);

//     const allTrainers = await User.aggregate([
//       {
//         $match: baseMatch,
//       },
//       {
//         $lookup: {
//           from: "rates",
//           let: { coachId: "$_id" },
//           pipeline: [
//             {
//               $match: {
//                 $expr: {
//                   $eq: ["$trainerID", "$$coachId"],
//                 },
//               },
//             },
//           ],
//           as: "isRating",
//         },
//       },
//       {
//         $addFields: {
//           "trainerProfile.rating": {
//             $ifNull: [{ $avg: "$isRating.rating" }, 0],
//           },
//         },
//       },
//       {
//         $project: {
//           email: 1,
//           role: 1,
//           trainerProfile: 1,
//           myRequests: 1,
//           firstName: 1,
//           lastName: 1,
//         },
//       },
//       {
//         $skip: skip,
//       },
//       {
//         $limit: limit,
//       },
//       {
//         $sort: { createdAt: -1 },
//       },
//     ]);

//     res.status(200).json({
//       data: allTrainers,
//       message: nameSearch
//         ? `Trainers matching name '${nameSearch}'`
//         : "All trainers are available",
//       page: page,
//       totalPages: totalPages,
//       searchUsed: nameSearch || null,
//     });
//   } catch (error) {
//     return res.status(500).json({
//       status: false,
//       message: error.message || "Internal server error",
//     });
//   }
// };

const getAllTrainer = async (req, res) => {
  try {
    const { userID } = req.user;
console.log(res?.query)
    const limit = parseInt(req.query.limit) || 10;
    const page = parseInt(req.query.page) || 1;
    const nameSearch = req.query.name || "";
    const type = req.query.type; // assigned | all | undefined

    const skip = (page - 1) * limit;

    let baseMatch = { role: "coach" };

    if (nameSearch) {
      baseMatch.$or = [
        { firstName: { $regex: nameSearch, $options: "i" } },
        { lastName: { $regex: nameSearch, $options: "i" } },
      ];
    }


    if (type === "assigned") {
      const assigned = await Client.find({
        userID: userID,
        status: "accepted",
      }).select("trainerID");

      const assignedCoachIds = assigned.map((x) => x.trainerID);

      baseMatch._id = { $in: assignedCoachIds };
    }


    if (type === "all") {
      const assigned = await Client.find({
        userID: userID,
        status: "accepted",
      }).select("trainerID");

      const assignedCoachIds = assigned.map((x) => x.trainerID);
      baseMatch._id = { $nin: assignedCoachIds }; // exclude accepted
    }

    // Count trainers
    const totalTrainers = await User.countDocuments(baseMatch);
    const totalPages = Math.ceil(totalTrainers / limit);

   
    const allTrainers = await User.aggregate([
      { $match: baseMatch },

      {
        $lookup: {
          from: "rates",
          let: { coachId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$trainerID", "$$coachId"] },
              },
            },
          ],
          as: "isRating",
        },
      },

      {
        $addFields: {
          "trainerProfile.rating": {
            $ifNull: [{ $avg: "$isRating.rating" }, 0],
          },
        },
      },

      {
        $project: {
          email: 1,
          role: 1,
          trainerProfile: 1,
          firstName: 1,
          lastName: 1,
        },
      },

      { $skip: skip },
      { $limit: limit },
      { $sort: { createdAt: -1 } },
    ]);

    return res.status(200).json({
      status: true,
      message:
        type === "assigned"
          ? "Assigned trainers"
          : type === "all"
          ? "All trainers except assigned"
          : "All trainers",
      data: allTrainers,
      page,
      totalPages,
      searchUsed: nameSearch || null,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message || "Internal server error",
    });
  }
};


const getCurrentUser = async (req, res) => {
  console.log("OK HITTEEEE");
  const userID = req.user.userID;
  try {




    const findUser = await User.findById({ _id: userID });

    res.status(200).json({
      status: true,
      data: findUser,
      message: "All trainers are successfully fetched",
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      status: false,
      message: error.message || "Internal server error",
    });
  }
};

const editProfile = async (req, res) => {
  try {
    const file = req.file;
    console.log("first", file);
    const { userID, role } = req.user;
    const { firstName, lastName } = req.body;
    if (!firstName || !lastName) {
      return res.status(400).json({
        status: false,
        message: "First name and last name are required",
      });
    }
    const updateFields = {
      ...(firstName && { firstName: firstName }),
      ...(lastName && { lastName: lastName }),
      ...(file && {
        [role === "user"
          ? "traineeProfile.profileImage"
          : "trainerProfile.profileImage"]: file.location,
      }),
    };

    const updatedUser = await User.findByIdAndUpdate(userID, updateFields, {
      new: true,
      runValidators: true,
    });

    if (!updatedUser) {
      return res.status(404).json({
        status: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      status: true,
      data: updatedUser,
    });
  } catch (error) {
    console.error("Profile update error:", error);
    return res.status(500).json({
      status: false,
      message: error.message || "Internal server error",
    });
  }
};
module.exports = {
  getAllTrainer,
  getCurrentUser,
  editProfile,
};

// {
//   $lookup: {
//     from: "clients",
//     let: { coachId: "$_id" },
//     pipeline: [
//       {
//         $match: {
//           $expr: {
//             $and: [
//               { $eq: ["$trainerID", "$$coachId"] },
//               { $eq: ["$status", "accepted"] },
//             ],
//           },
//         },
//       },

//       {
//         $lookup: {
//           from: "users",
//           localField: "userID",
//           foreignField: "_id",
//           as: "userProfile",
//         },
//       },

//       { $unwind: "$userProfile" },

//       {
//         $project: {
//           "userProfile.traineeProfile.profileImage": 1,
//         },
//       },
//     ],
//     as: "myClients",
//   },
// },
// {
//   $addFields: {
//     "trainerProfile.myClients": {
//       $map: {
//         input: "$myClients",
//         as: "client",
//         in: "$$client.userProfile.traineeProfile.profileImage",
//       },
//     },
//   },
// },
// {
//   $lookup: {
//     from: "clients",
//     let: { coachId: "$_id" },
//     pipeline: [
//       {
//         $match: {
//           $expr: {
//             $and: [
//               { $eq: ["$trainerID", "$$coachId"] },
//               { $eq: ["$status", "pending"] },
//             ],
//           },
//         },
//       },

//       {
//         $lookup: {
//           from: "users",
//           localField: "userID",
//           foreignField: "_id",
//           as: "userProfile",
//         },
//       },

//       { $unwind: "$userProfile" },

//       {
//         $project: {
//           "userProfile.traineeProfile.profileImage": 1,
//         },
//       },
//     ],
//     as: "myRequests",
//   },
// },
