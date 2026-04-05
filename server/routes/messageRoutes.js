const express = require("express");
const {
    allMessages,
    sendMessage,
    searchMessages,
    markAsSeen,
    editMessage,
    deleteMessageEveryone,
    deleteMessageMe,
} = require("../controllers/messageControllers");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.route("/search").get(protect, searchMessages);
router.route("/seen").post(protect, markAsSeen);
router.route("/edit").put(protect, editMessage);
router.route("/delete-everyone").put(protect, deleteMessageEveryone);
router.route("/delete-me").put(protect, deleteMessageMe);
router.route("/:chatId").get(protect, allMessages);
router.route("/").post(protect, sendMessage);

module.exports = router;
