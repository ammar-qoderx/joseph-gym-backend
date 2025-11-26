const Tracker = require("../model/trackerModel");
const TrackerQuestion = require("../model/trackerQuestionModel");

// const createTracker = async (req, res) => {
//   try {

// const trainer_id = req.user.userID
// console.log("==>",trainer_id)
//     const {  trainee_id, tracker_date, trackers } = req.body;
//     if (!trainer_id || !trainee_id || !tracker_date || !trackers) {
//       return res.status(400).json({ message: "Missing required fields" });
//     }
//     const inputDate = new Date(tracker_date);
//     const today = new Date();

//     inputDate.setHours(0, 0, 0, 0);
//     today.setHours(0, 0, 0, 0);

//     if (inputDate.getTime() < today.getTime()) {
//       return res.status(400).json({
//         message: "You cannot create a tracker for a previous day.",
//       });
//     }

//     // 1️⃣ Create Tracker
//     const tracker = await Tracker.create({
//       trainer_id,
//       trainee_id,
//       tracker_date: inputDate,
//     });

//     // 2️⃣ Insert questions
//     const questionDocs = trackers.map((q) => ({
//       tracker_id: tracker._id,
//       question: q.question,
//       is_radio_button: q.is_radio_button,
//       is_text_field: q.is_text_field,
//       category: q.category || null,
//     }));

//     await TrackerQuestion.insertMany(questionDocs);

//     return res.status(201).json({
//       message: "Tracker created successfully",
//       tracker,
//     });

//   } catch (error) {
//     console.error("ERROR creating tracker:", error);
//     return res.status(500).json({ message: "Server error", error });
//   }
// };
const createTracker = async (req, res) => {
  try {
    const trainer_id = req.user.userID;
    const { trainee_id, tracker_date, trackers } = req.body;

    if (!trainer_id || !trainee_id || !tracker_date || !trackers) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const inputDate = new Date(tracker_date);
    inputDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (inputDate < today) {
      return res.status(400).json({
        message: "You cannot create a tracker for a previous day.",
      });
    }

    // 🔍 1️⃣ Check if tracker already exists for this trainer+trainee+date
    let existingTracker = await Tracker.findOne({
      trainer_id,
      trainee_id,
      tracker_date: inputDate,
    });

    // 🟦 2️⃣ If tracker exists → just add questions to it
    if (existingTracker) {
      const questionDocs = trackers.map((q) => ({
        tracker_id: existingTracker._id,
        question: q.question,
        is_radio_button: q.is_radio_button,
        is_text_field: q.is_text_field,
        category: q.category || null,
      }));

      await TrackerQuestion.insertMany(questionDocs);

      return res.status(200).json({
        message: "Tracker already existed — questions added successfully",
        tracker: existingTracker,
      });
    }

    // 🟩 3️⃣ If tracker does NOT exist → create new tracker
    const newTracker = await Tracker.create({
      trainer_id,
      trainee_id,
      tracker_date: inputDate,
    });

    const questionDocs = trackers.map((q) => ({
      tracker_id: newTracker._id,
      question: q.question,
      is_radio_button: q.is_radio_button,
      is_text_field: q.is_text_field,
      category: q.category || null,
    }));

    await TrackerQuestion.insertMany(questionDocs);

    return res.status(201).json({
      message: "New tracker created successfully",
      tracker: newTracker,
    });

  } catch (error) {
    console.error("ERROR creating tracker:", error);
    return res.status(500).json({ message: "Server error", error });
  }
};
const getTrackers = async (req, res) => {
  try {
    const {
      trainer_id,
      trainee_id,
      is_submitted,
      is_approved,
      tracker_date,
      start_date,
      end_date,
    } = req.query;

    const trackerFilter = {};

    // ---------------- ID FILTERING ----------------
    if (trainer_id) trackerFilter.trainer_id = trainer_id;
    if (trainee_id) trackerFilter.trainee_id = trainee_id;

    // ---------------- DATE FILTERING ----------------
    if (tracker_date) {
      const d = new Date(tracker_date);
      d.setHours(0, 0, 0, 0);

      const next = new Date(d);
      next.setDate(next.getDate() + 1);

      trackerFilter.tracker_date = { $gte: d, $lt: next };
    }

    if (!trackerFilter.tracker_date && start_date && end_date) {
      const s = new Date(start_date);
      s.setHours(0, 0, 0, 0);

      const e = new Date(end_date);
      e.setHours(23, 59, 59, 999);

      trackerFilter.tracker_date = { $gte: s, $lte: e };
    }

    // ---------------- FETCH TRACKERS ----------------
    const trackers = await Tracker.find(trackerFilter)
      .populate("trainer_id")
      .populate("trainee_id")
      .sort({ tracker_date: -1 });

    // ---------------- FETCH QUESTIONS FOR EACH TRACKER ----------------
    let updatedTrackers = await Promise.all(
      trackers.map(async (tracker) => {
        // Get related questions
        let questions = await TrackerQuestion.find({
          tracker_id: tracker._id,
        });

        // Apply filters
        const filteredQuestions = questions.filter((q) => {
          if (is_submitted !== undefined) {
            if (q.is_submitted !== (is_submitted === "true")) return false;
          }
          if (is_approved !== undefined) {
            if (q.is_approved_by_trainer !== (is_approved === "true"))
              return false;
          }
          return true;
        });

        return {
          ...tracker.toObject(),
          questions: filteredQuestions,
        };
      })
    );

    // ---------------- REMOVE TRACKERS WITH NO MATCHING QUESTIONS ----------------
    updatedTrackers = updatedTrackers.filter(
      (t) => t.questions && t.questions.length > 0
    );

    // ---------------- IF NOTHING MATCHES RETURN EMPTY ----------------
    if (updatedTrackers.length === 0) {
      return res.status(200).json({
        status: true,
        message: "No matching trackers found",
        totalQuestions: 0,
        data: [],
      });
    }

    // ---------------- COUNT TOTAL QUESTIONS ----------------
    const totalQuestions = updatedTrackers.reduce(
      (sum, t) => sum + t.questions.length,
      0
    );

    return res.status(200).json({
      status: true,
      message: "Trackers fetched successfully",
      totalQuestions,
      data: updatedTrackers,
    });

  } catch (error) {
    console.log("Error fetching trackers:", error);
    return res.status(500).json({
      status: false,
      message: "Something went wrong",
    });
  }
};












const submitTracker = async (req, res) => {
  try {

    const trainee_id=req.user.userID;
    const { tracker_id, trackers } = req.body;
console.log("=>>",trainee_id,tracker_id, trackers)
    if (!tracker_id || !trainee_id ) {
      return res.status(400).json({
        message: "tracker_id, trainee_id, and answers are required",
      });
    }

    const tracker = await Tracker.findOne({ _id: tracker_id, trainee_id });
    if (!tracker) {
      return res.status(404).json({ message: "Tracker not found" });
    }

   
    if (tracker.is_submitted) {
      return res.status(400).json({ message: "Tracker already submitted" });
    }

    for (let ans of trackers) {
      const q = await TrackerQuestion.findById(ans.question_id);

      if (!q) {
        return res.status(404).json({ message: `Question not found: ${ans.question_id}` });
      }

      if (q.is_submitted) {
        return res.status(400).json({
          message: `Question ${ans.question_id} already submitted`,
        });
      }
    }

    // ✅ Now update answers
    for (let ans of trackers) {
      const { question_id, answer_radio_button, answer_text_field } = ans;

      await TrackerQuestion.findByIdAndUpdate(
        question_id,
        {
          ...(answer_radio_button !== undefined && {
            answer_radio_button,
          }),
          ...(answer_text_field !== undefined && {
            answer_text_field,
          }),
          is_submitted: true,
        }
      );
    }

    tracker.is_submitted = true;
    await tracker.save();

    return res.status(200).json({
      message: "Tracker submitted successfully",
      tracker_id,
    });

  } catch (error) {
    console.error("ERROR submitting tracker:", error);
    return res.status(500).json({ message: "Server error", error });
  }
};


const approvedTracker = async (req, res) => {
  try {
    const { tracker_id } = req.body;

    if (!tracker_id ) {
      return res.status(400).json({
        message: "tracker_id are required",
      });
    }

  
    const tracker = await TrackerQuestion.findOne({ _id: tracker_id });
    if (!tracker) {
      return res.status(404).json({ message: "Tracker not found" });
    }

    if (tracker.is_approved_by_trainer) {
      return res.status(400).json({ message: "Tracker already approved" });
    }
  

    tracker.is_approved_by_trainer = true;
    await tracker.save();

    return res.status(200).json({
      message: "Tracker approved successfully",
      tracker_id,
    });
  } catch (error) {
    console.error("ERROR submitting tracker:", error);
    res.status(500).json({ message: "Server error", error });
  }
};






module.exports = {
  createTracker,
  getTrackers,
  submitTracker, 
  approvedTracker
};