const express = require("express");

const connect = require("./config/db");
const cors = require("cors");
const app = express();
app.use(cors());
app.use(express.json());

const carController = require("./controllers/car.controller");
const userController = require("./controllers/user.controller");
const authController = require("./controllers/auth.controller");
const sessionsController = require("./controllers/sessions.controller");

app.use("/cars", carController);
app.use("/user", userController);
app.use("/auth", authController);
app.use("/sessions", sessionsController);

app.get("/", (req, res) => {
  return res.send("Hello");
});

const port = process.env.PORT || 8080;

app.listen(port, () => {
  console.log(`server connected to port : ${port}`);
});

connect()
  .then(() => {
    console.log("MongoDB connected");
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
  });
