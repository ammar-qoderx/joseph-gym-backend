const mongoose = require("mongoose");
const { Schema, model } = mongoose;

const TrackerSchema = new Schema(
  {
    trainer_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
    trainee_id: { type: Schema.Types.ObjectId, ref: "User", required: true },
tracker_date: {
  type: Date,
  required: true,
  validate: {
    validator: function (value) {
      const input = new Date(value);
      const today = new Date();
      input.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      return input.getTime() >= today.getTime();
    },
    message: "You cannot create a tracker for a previous day.",
  },},
  },
  { timestamps: true }
);

module.exports = model("Tracker", TrackerSchema);
