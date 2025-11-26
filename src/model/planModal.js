const mongoose = require("mongoose");
const { Schema } = mongoose;

/* -------------------------
   Diet Meal Item
-------------------------- */

const dietItemSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  quantity: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50,
  },
});

/* -------------------------
   Diet Meals
-------------------------- */

const dietMealSchema = new Schema({
  subHeading: {
    type: String,
    required: true,
    trim: true,
  },
  items: {
    type: [dietItemSchema],
    validate: {
      validator(v) {
        return v.length > 0;
      },
      message: "At least one meal item is required",
    },
  },
});

/* -------------------------
   Workout Exercises
-------------------------- */

const workoutExerciseSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  isCompleted: {
    type: Boolean,
    required: false,
    default:false
  },
    secs: {
    type: String,
    required: false,
    trim: true,
    maxlength: 200,
  },
  // FIXED: video MUST be string only (S3 URL)
  video: {
    type: String,
    default: null,
  },
});

/* -------------------------
   Daily Plan
-------------------------- */

const dailyPlanSchema = new Schema({
  day: {
    type: Date,
    required: true,
  },

  meals: {
    type: [dietMealSchema],
    validate: {
      validator(v) {
        return this.planCategory === "diet" ? v.length > 0 : true;
      },
      message: "Diet plans require at least one meal",
    },
  },

  exercises: {
    type: [workoutExerciseSchema],
    validate: {
      validator(v) {
        return this.planCategory === "workout" ? v.length > 0 : true;
      },
      message: "Workout plans require at least one exercise",
    },
  },
});

/* -------------------------
   Fitness Plan
-------------------------- */

const fitnessPlanSchema = new Schema(
  {
    planType: {
      type: String,
      required: true,
      enum: ["weekly", "monthly"],
    },

    planCategory: {
      type: String,
      required: true,
      enum: ["diet", "workout", "combined"],
    },

    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },

    trainerID: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    userID: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    days: {
      type: [dailyPlanSchema],
      required: true,
    },

    status: {
      type: String,
      enum: ["active", "upcoming", "completed", "cancelled"],
      default: "upcoming",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

/* -------------------------
   Indexes
-------------------------- */

fitnessPlanSchema.index({ userID: 1, status: 1 });
fitnessPlanSchema.index({ trainerID: 1, startDate: 1 });
fitnessPlanSchema.index({ planType: 1, planCategory: 1 });
fitnessPlanSchema.index({ startDate: 1, endDate: 1 });

module.exports = mongoose.model("FitnessPlan", fitnessPlanSchema);
