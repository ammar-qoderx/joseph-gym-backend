const express = require("express");
const router = express.Router();
const tracker = require("../controller/tracker.controller");


router.post("/create" ,tracker.createTracker);
router.get("/get-trackers" ,tracker.getTrackers);
router.post("/submit-tracker" ,tracker.submitTracker);
router.post("/approve-tracker" ,tracker.approvedTracker);




module.exports = router;
