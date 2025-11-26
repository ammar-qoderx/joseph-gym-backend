// const { firebase } = require("../firebase");
// const FitnessPlan = require("../model/planModal");
// const userModel = require("../model/userModel");

// const addPlan = async (req, res) => {
//   const { trainerID, userID, planType, startDate } = req.body;

//   if (!trainerID || !userID || !planType || !startDate) {
//     return res.status(400).json({
//       status: false,
//       message:
//         "Missing required fields: trainerID, userID, planType, startDate, endDate",
//     });
//   }

//   try {
//     const [userExist, trainerExist] = await Promise.all([
//       userModel.findById(userID),
//       userModel.findById(trainerID),
//     ]);

//     if (!userExist || !trainerExist) {
//       return res.status(404).json({
//         status: false,
//         message: "User or trainer not found",
//       });
//     }

//     const existingPlan = await FitnessPlan.findOne({
//       userID: userID,
//       trainerID: trainerID,
//       planType: planType,
//       status: { $in: ["active", "upcoming"] },
//     });

//     if (existingPlan) {
//       return res.status(409).json({
//         status: false,
//         message: `${planType} plan is already active or upcoming for this user`,
//       });
//     }

//     const newPlan = await FitnessPlan.create({
//       ...req.body,
//       status: startDate <= new Date() ? "active" : "upcoming",
//     });
//     let notiData = {
//       body: `${trainerExist.firstName} have added your Plan`,
//       fcmToken: userExist.fcmToken,
//     };
//     sendNotification(notiData);
//     return res.status(201).json({
//       status: true,
//       message: "Plan created successfully",
//       data: newPlan,
//     });
//   } catch (error) {
//     console.error("Add plan error:", error);
//     return res.status(500).json({
//       status: false,
//       message: "Internal server error",
//       error: error.message,
//     });
//   }
// };

// const editPlan = async (req, res) => {
//   const { planID, days } = req.body;

//   // Input validation
//   if (!planID || !days) {
//     return res.status(400).json({
//       status: false,
//       message: "Missing required fields: planID or days",
//     });
//   }

//   try {
//     const updatedPlan = await FitnessPlan.findOneAndUpdate(
//       { _id: planID },
//       { days: days },
//       { new: true } // Returns the updated document
//     );

//     if (!updatedPlan) {
//       return res.status(404).json({
//         status: false,
//         message: "Plan not found",
//       });
//     }

//     return res.status(200).json({
//       status: true,
//       message: "Plan updated successfully",
//       data: updatedPlan,
//     });
//   } catch (error) {
//     console.error("Error updating plan:", error);
//     return res.status(500).json({
//       status: false,
//       message: "Internal server error",
//       error: error.message,
//     });
//   }
// };

// const getPlan = async (req, res) => {
//   const userID = req.user.userID;

//   try {
//     const userExist = await userModel.findById(userID).lean();

//     if (!userExist) {
//       return res.status(404).json({
//         status: false,
//         message: "User not found",
//       });
//     }

//     const plans = await FitnessPlan.findOne({ userID }).lean().select("days");
//     console.log("CHECK PLANS==========", plans);
//     if (!plans?.days?.length) {
//       return res.status(200).json({
//         status: true,
//         message: "No plans found",
//         data: [],
//       });
//     }

//     return res.status(200).json({
//       status: true,
//       message: "Plans retrieved successfully",
//       data: plans,
//     });
//   } catch (error) {
//     console.error("Get plans error:", error);
//     return res.status(500).json({
//       status: false,
//       message: "Internal server error",
//       error: error.message,
//     });
//   }
// };
// const getByID = async (req, res) => {
//   const trainerID = req.user.userID;
//   const traineeID = req.query.traineeID;

//   try {
//     const userExist = await userModel.findById(traineeID).lean();

//     if (!userExist) {
//       return res.status(404).json({
//         status: false,
//         message: "User not found",
//       });
//     }

//     const plans = await FitnessPlan.findOne({
//       trainerID: trainerID,
//       userID: traineeID,
//     }).lean();
//     console.log("PLanssss", plans);

//     if (!plans.days.length) {
//       return res.status(200).json({
//         status: true,
//         message: "No plans found",
//         data: {},
//       });
//     }

//     return res.status(200).json({
//       status: true,
//       message: "Plans retrieved successfully",
//       data: plans,
//     });
//   } catch (error) {
//     console.error("Get plans error:", error);
//     return res.status(500).json({
//       status: false,
//       message: "Internal server error",
//       error: error.message,
//     });
//   }
// };


// module.exports = { addPlan, getPlan, getByID, editPlan };
const FitnessPlan = require("../model/planModal");
const userModel = require("../model/userModel");
 const { firebase } = require("../firebase");
const {  mongoose } = require("mongoose");
const deleteFileFromS3 = require("../utils/deleteFileFromS3");




const addPlan = async (req, res) => {
  try {
    console.log("FILES:", req.files);

    const {
      trainerID,
      userID,
      planType,
      planCategory,
      startDate,
      endDate,
      days,
    } = req.body;


    //  REQUIRED FIELDS CHECK

    if (!trainerID || !userID || !planType || !planCategory || !startDate || !days) {
      return res.status(400).json({
        status: false,
        message: "Missing required fields",
      });
    }


    //  CHECK USER + TRAINER EXISTS

    const [userExist, trainerExist] = await Promise.all([
      userModel.findById(userID),
      userModel.findById(trainerID),
    ]);

    if (!userExist || !trainerExist) {
      return res.status(404).json({
        status: false,
        message: "User or Trainer not found",
      });
    }

    const existingPlan = await FitnessPlan.findOne({
      userID,
      planCategory,
      planType,
      status: { $in: ["active", "upcoming"] },
    });

    if (existingPlan) {
      return res.status(409).json({
        status: false,
        message: `${planType} ${planCategory} plan is already active or upcoming for this user.`,
      });
    }
    let parsedDays = JSON.parse(days);
    if (req.files?.length) {


      req.files.forEach((file) => {
        const parts = file.fieldname.split("_"); 
        if (parts[0] === "videos") {
          const dayIndex = Number(parts[1]);
          const exIndex = Number(parts[2]);
          if (parsedDays[dayIndex]?.exercises[exIndex]) {
            parsedDays[dayIndex].exercises[exIndex].video = file.location;
          }
        }
      });
    }


    //  HANDLE START DATE & END DATE

    const start = new Date(startDate);
    if (isNaN(start.getTime())) {
      return res.status(400).json({
        status: false,
        message: "Invalid startDate",
      });
    }

    let finalEndDate = endDate ? new Date(endDate) : null;
    if (finalEndDate && isNaN(finalEndDate.getTime())) {
      finalEndDate = null;
    }

    // Auto-generate if missing
    if (!finalEndDate) {
      if (planType === "weekly") {
        finalEndDate = new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000);
      } else if (planType === "monthly") {
        const temp = new Date(start);
        temp.setMonth(temp.getMonth() + 1);
        finalEndDate = temp;
      }
    }


    //  CREATE PLAN

    const newPlan = await FitnessPlan.create({
      trainerID,
      userID,
      planType,
      planCategory,
      startDate: start,
      endDate: finalEndDate,
      days: parsedDays,
      status: start <= new Date() ? "active" : "upcoming",
    });

    //SEND NOTIFICATION TO USER
  
      let notiData = {
      body: `${trainerExist.firstName} have added your Plan`,
      fcmToken: userExist.fcmToken,
    };
    sendNotification(notiData);

    return res.status(201).json({
      status: true,
      message: "Plan created successfully",
      data: newPlan,
    });

  } catch (error) {
    console.error("Add plan error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};




const editPlan = async (req, res) => {
  try {
    const { planID } = req.body;

    if (!planID || !req.body.days) {
      return res.status(400).json({
        status: false,
        message: "Missing required fields: planID or days",
      });
    }

    // Parse days correctly
    let parsedDays;
    try {
      parsedDays = JSON.parse(req.body.days);
    } catch (error) {
      return res.status(400).json({
        status: false,
        message: "Invalid days format (should be JSON)",
      });
    }

    // Fetch existing plan
    const existingPlan = await FitnessPlan.findById(planID);
    if (!existingPlan) {
      return res.status(404).json({
        status: false,
        message: "Plan not found",
      });
    }

    // --- MERGE DAYS & RESPECT OLD VIDEOS ---
    const mergedDays = parsedDays.map((day, dayIndex) => ({
      ...day,
      exercises: day.exercises.map((ex, exIndex) => {
        const oldVideo =
          existingPlan.days?.[dayIndex]?.exercises?.[exIndex]?.video || null;

        return {
          ...ex,
          video: oldVideo, // default keep old video
        };
      }),
    }));

    // --- HANDLE VIDEO UPLOADS ---
    if (req.files?.length) {
      req.files.forEach((file) => {
        const parts = file.fieldname.split("_"); 
        if (parts[0] === "videos") {
          const dayIndex = Number(parts[1]);
          const exIndex = Number(parts[2]);

          if (mergedDays[dayIndex]?.exercises[exIndex]) {
            mergedDays[dayIndex].exercises[exIndex].video = file.location;
          }
        }
      });
    }

    // --- UPDATE DATABASE ---
    const updatedPlan = await FitnessPlan.findByIdAndUpdate(
      planID,
      { days: mergedDays },
      { new: true }
    );

    return res.status(200).json({
      status: true,
      message: "Plan updated successfully",
      data: updatedPlan,
    });

  } catch (error) {
    console.error("Edit plan error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

const updateMealItem = async (req, res) => {
  try {
    const { planId, mealId, itemId, name, quantity } = req.body;

    if (!planId || !mealId || !itemId || !name || !quantity) {
      return res.status(400).json({
        status: false,
        message: "Missing required fields",
      });
    }

    const result = await FitnessPlan.updateOne(
      { _id: new mongoose.Types.ObjectId(planId) },
      {
        $set: {
          "days.$[day].meals.$[meal].items.$[item].name": name,
          "days.$[day].meals.$[meal].items.$[item].quantity": quantity,
        },
      },
      {
        arrayFilters: [
          { "day._id": { $exists: true } },
          { "meal._id": new mongoose.Types.ObjectId(mealId) },
          { "item._id": new mongoose.Types.ObjectId(itemId) },
        ],
      }
    );

    console.log("UPDATE RESULT:", result);

    if (result.modifiedCount === 0) {
      return res.status(404).json({
        status: false,
        message: "Meal item not found or no changes applied",
      });
    }

    return res.status(200).json({
      status: true,
      message: "Meal item updated successfully",
    });

  } catch (error) {
    console.error("Update meal item error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

const updateExerciseItem = async (req, res) => {
  try {
    const { planId, itemId, name, description ,secs} = req.body;
console.log( planId, itemId, name, description,secs)
    let newVideoUrl = null;

  
    if (req.file) {
      newVideoUrl = req.file.location;  
    }

    if (!planId || !itemId || !name || !description) {
      return res.status(400).json({
        status: false,
        message: "Missing required fields",
      });
    }

    const planObjectId = new mongoose.Types.ObjectId(planId);
    const itemObjectId = new mongoose.Types.ObjectId(itemId);

 
    const plan = await FitnessPlan.findOne(
      { _id: planObjectId, "days.exercises._id": itemObjectId },
      { "days.exercises.$": 1 }
    );

    if (!plan) {
      return res.status(404).json({
        status: false,
        message: "Exercise not found",
      });
    }

    const existingVideo = plan.days[0].exercises.find(
      (ex) => ex._id.toString() === itemId
    )?.video;


    if (newVideoUrl && existingVideo && existingVideo !== newVideoUrl) {
      await deleteFileFromS3(existingVideo);
    }


    const updateFields = {
      "days.$[].exercises.$[item].name": name,
      "days.$[].exercises.$[item].description": description,
      "days.$[].exercises.$[item].secs": secs,

    };

    if (newVideoUrl) {
      updateFields["days.$[].exercises.$[item].video"] = newVideoUrl;
    }

    const result = await FitnessPlan.updateOne(
      { _id: planObjectId },
      { $set: updateFields },
      {
        arrayFilters: [
          { "item._id": itemObjectId }
        ],
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({
        status: false,
        message: "Nothing updated",
      });
    }

    return res.status(200).json({
      status: true,
      message: "Exercise updated successfully",
    });

  } catch (error) {
    console.error("Update exercise item error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};


const updateIsCompleted = async (req, res) => {
  try {

    const userId = req?.user?.userID
    const { planId, itemId} = req.body;
  console.log(planId,itemId)
    if (!planId || !itemId ) {
      return res.status(400).json({
        status: false,
        message: "Missing required fields",
      });
    }

    const planObjectId = new mongoose.Types.ObjectId(planId);
    const itemObjectId = new mongoose.Types.ObjectId(itemId);

 
    const plan = await FitnessPlan.findOne(
      { _id: planObjectId, "days.exercises._id": itemObjectId },
      { "days.exercises.$": 1 }
    );

    if (!plan) {
      return res.status(404).json({
        status: false,
        message: "Exercise not found",
      });
    }
    const updateFields = {
      "days.$[].exercises.$[item].isCompleted": true,
    };

    const result = await FitnessPlan.updateOne(
      { _id: planObjectId },
      { $set: updateFields },
      {
        arrayFilters: [
          { "item._id": itemObjectId }
        ],
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({
        status: false,
        message: "Nothing updated",
      });
    }

    return res.status(200).json({
      status: true,
      message: "Exercise updated successfully",
    });

  } catch (error) {
    console.error("Update exercise item error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};


const getPlan = async (req, res) => {
  try {
    const userID = req.user.userID;

    let date = req.query?.planDate;

    if (!date) {
      return res.status(400).json({
        status: false,
        message: "planDate is required",
      });
    }

    date = decodeURIComponent(date).trim();
    const planDate = new Date(date);

    if (isNaN(planDate.getTime())) {
      return res.status(400).json({
        status: false,
        message: "Invalid planDate format",
        received: date,
      });
    }

    const existing = await userModel.findById(userID).lean();
    if (!existing) {
      return res.status(404).json({
        status: false,
        message: "User not found",
      });
    }

    // --- MAIN QUERY ---
    let plan = await FitnessPlan.findOne({
      userID,
      startDate: { $lte: planDate },
      endDate: { $gte: planDate },
    })
      .sort({ createdAt: -1 })
      .lean();

    // --- THE ONLY CHANGE ---
    // If no plan matches date, return the latest plan
    if (!plan) {
      plan = await FitnessPlan.findOne({ userID })
        .sort({ startDate: -1 })
        .lean();
    }

    if (!plan || !plan.days?.length) {
      return res.status(200).json({
        status: true,
        message: "No plans found",
        data: [],
      });
    }

    return res.status(200).json({
      status: true,
      message: "Plan retrieved successfully",
      data: plan,
    });

  } catch (error) {
    console.error("Get plan error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};



const getSingleDayExercise = async (req, res) => {
  try {
    let { trainerId, date } = req.query;
const userId =req?.user.userID


    if (!userId || !trainerId || !date) {
      return res.status(400).json({
        status: false,
        message: "userId, trainerId and date are required",
      });
    }


  date = decodeURIComponent(date).trim();
    const planDate = new Date(date);
console.log(date,userId,trainerId)
  
    const plan = await FitnessPlan.findOne({
      userID: userId,
      trainerID: trainerId,
      startDate: { $lte: planDate },
      endDate: { $gte: planDate },
    })
      .sort({ createdAt: -1 })
      .lean();
  

    if (!plan) {
      return res.status(404).json({ status: false, message: "Fitness plan not found" });
    }
const targetDate = planDate.toDateString();
    const dayData = plan.days.find((d) => {
      const dbDate = new Date(d.day).toDateString();
      return dbDate === targetDate;
    });

    if (!dayData) {
      return res.status(202).json({
        status: true,
        message: "No exercises found for this date",
      });
    }

    return res.status(200).json({
      status: true,
      message: "Day exercises fetched successfully",
      date: dayData.day,
      exercises: dayData.exercises,
      planId : plan?._id
      
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
    });
  }
};

const checkPlanLastDate = async (req, res) => {
  try {
    const userID = req.user.userID;

    const user = await userModel.findById(userID).lean();
    if (!user) {
      return res.status(404).json({
        status: false,
        message: "User not found",
      });
    }


    const plans = await FitnessPlan.find({ trainerID: userID }).lean();

    if (!plans || plans.length === 0) {
      return res.status(200).json({
        status: true,
        message: "No plans found",
        data: null,
      });
    }


    let lastPlan = plans.reduce((latest, current) => {
      return new Date(current.endDate) > new Date(latest.endDate)
        ? current
        : latest;
    });

    const nextDate = new Date(lastPlan.endDate);
    nextDate.setDate(nextDate.getDate() + 1);

    return res.status(200).json({
      status: true,
      message: "Last plan date retrieved successfully",
      lastEndDate: lastPlan.endDate,
      nextDate,
    });

  } catch (error) {
    console.error("Get plan error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};


// -----------------------------
// Trainer fetching plan for specific user
// -----------------------------
const getByID = async (req, res) => {
  try {
    const trainerID = req.user.userID;
    const traineeID = req.query.traineeID;

    if (!traineeID) {
      return res.status(400).json({ status: false, message: "traineeID missing" });
    }

    const userExist = await userModel.findById(traineeID).lean();
    if (!userExist) {
      return res.status(404).json({
        status: false,
        message: "Trainee not found",
      });
    }

    const plan = await FitnessPlan.findOne({ trainerID, userID: traineeID })
      .sort({ createdAt: -1 })
      .lean();

    if (!plan || !plan.days?.length) {
      return res.status(200).json({
        status: true,
        message: "No plans found",
        data: {},
      });
    }

    return res.status(200).json({
      status: true,
      message: "Plan retrieved successfully",
      data: plan,
    });

  } catch (error) {
    console.error("Get plans error:", error);
    return res.status(500).json({
      status: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

// -----------------------------
// Send FCM Notification
// -----------------------------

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
        navigationId: "plan",
        notification_type: "plan",
      },
    });

    console.log("Noti Send");
  } catch (error) {
    console.log("Error in Notification", error);
  }
};

module.exports = { addPlan, editPlan, getPlan, getByID ,checkPlanLastDate,updateMealItem,updateExerciseItem,getSingleDayExercise,updateIsCompleted};
