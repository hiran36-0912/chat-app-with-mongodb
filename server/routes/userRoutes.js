const express = require("express");
const rateLimit = require("express-rate-limit");
const {
    registerUser,
    authUser,
    forgotPassword,
    allUsers,
    updateUserProfile,
} = require("../controllers/userControllers");
const { protect } = require("../middleware/authMiddleware");

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { message: "Too many attempts, please try again after 15 minutes" },
    standardHeaders: true,
    legacyHeaders: false,
});

const router = express.Router();

router.route("/").post(authLimiter, registerUser).get(protect, allUsers);
router.post("/login", authLimiter, authUser);
router.post("/forgot-password", authLimiter, forgotPassword);
router.route("/profile").put(protect, updateUserProfile);

module.exports = router;
