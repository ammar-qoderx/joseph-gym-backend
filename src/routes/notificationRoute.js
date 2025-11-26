const express = require("express");
const router = express.Router();
const Notification_Controller = require("../controller/notification.controller");

router.get("/getNotification", Notification_Controller.getNotifications);

module.exports = router;
