const mongoose = require("mongoose");
const { Schema, model } = mongoose;

const TrackerQuestionSchema = new Schema(
  {
    tracker_id: { type: Schema.Types.ObjectId, ref: "Tracker", required: true },
    question: { type: String, required: true },
    is_radio_button: { type: Boolean, default: false },
    is_text_field: { type: Boolean, default: false },
    answer_radio_button: { type: Boolean, default: null },
    answer_text_field: { type: String, default: "" },
    is_approved_by_trainer: { type: Boolean, default: false },
    is_submitted: { type: Boolean, default: false },
    category: { type: String, required: false },  
  },
  { timestamps: true }
);

module.exports = model("TrackerQuestion", TrackerQuestionSchema);
