const express = require("express");
const routeRouter = express.Router();
const auth = require("../middleware/auth");
const user = require("./userRoute");
const trainer = require("./trainerRoute");
const client = require("./clientRoute");
const plan = require("./planRoute");
const chat = require("./chatRoute");
const message = require("./messageRoute");
const rating = require("./ratingRoute");
const notification = require("./notificationRoute");
const tracker = require("./trackerRoute");


routeRouter.use("/user", user);
routeRouter.use("/trainer", trainer);
routeRouter.use("/client", auth, client);
routeRouter.use("/plan", plan);
routeRouter.use("/chat", auth, chat);
routeRouter.use("/message", auth, message);
routeRouter.use("/rating", auth, rating);
routeRouter.use("/notifi", auth, notification);
routeRouter.use("/tracker",auth, tracker); 

module.exports = routeRouter;
