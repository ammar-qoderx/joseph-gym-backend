const express = require("express");
const router = express.Router();
const plan_Controller = require("../controller/plan.controller");
const auth = require("../middleware/auth");
const  upload =require('../middleware/uploadPlanMedia')
router.post("/add-Plan", upload.any(), plan_Controller.addPlan);
router.get("/get-plan", auth, plan_Controller.getPlan);
router.get("/get-by-id", auth, plan_Controller.getByID);
router.post("/edit-plan",upload.any(), plan_Controller.editPlan);
router.get("/check-plan-last-date", auth,plan_Controller.checkPlanLastDate);
router.patch("/update-meal-item", auth,plan_Controller.updateMealItem);
router.patch("/update-exercise-item",upload.single('video'), auth,plan_Controller.updateExerciseItem);
router.get("/get-day-exercise", auth,plan_Controller.getSingleDayExercise);
router.patch("/update-completed", auth,plan_Controller.updateIsCompleted);



module.exports = router;
