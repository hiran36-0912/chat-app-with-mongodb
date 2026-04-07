const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const connectDB = require('./config/db');
const userRoutes = require('./routes/userRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const http = require('http');
const { Server } = require('socket.io');
const Message = require('./models/messageModel');
const User = require('./models/userModel');

dotenv.config({ path: path.resolve(__dirname, '.env') });
connectDB();

const app = express();
const server = http.createServer(app);

// ─── Security ────────────────────────────────────────────────
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // allow serving uploaded files
}));

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Rate limiting on auth routes only
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // max 20 attempts per window per IP
    message: { message: "Too many attempts, please try again after 15 minutes" },
    standardHeaders: true,
    legacyHeaders: false,
});

// ─── Socket.io ───────────────────────────────────────────────
const io = new Server(server, {
    pingTimeout: 60000,
    cors: { origin: true },
});

// ─── Routes ──────────────────────────────────────────────────
app.use('/api/user', authLimiter, userRoutes);
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/message', require('./routes/messageRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/uploads', express.static(path.join(__dirname, '/uploads')));

// ─── Production Deployment ───────────────────────────────────
if (process.env.NODE_ENV === "production") {
    const projectRoot = path.resolve(__dirname, "..");
    const distPath = path.resolve(projectRoot, "client", "dist");
    
    app.use(express.static(distPath));

    app.get("/:path*", (req, res) => {
        const indexPath = path.resolve(distPath, "index.html");
        res.sendFile(indexPath, (err) => {
            if (err) {
                console.error("Critical error serving index.html:", err.message);
                res.status(500).send(`Error loading the application frontend. Path searched: ${indexPath}`);
            }
        });
    });
} else {
    app.get("/", (req, res) => {
        res.send("API is running..");
    });
}

app.use(notFound);
app.use(errorHandler);

// ─── Socket Events ───────────────────────────────────────────
io.on('connection', (socket) => {
    socket.on('setup', async (userData) => {
        if (!userData?._id) return;
        socket.join(userData._id);
        socket.userId = userData._id;
        try {
            await User.findByIdAndUpdate(userData._id, { isOnline: true });
        } catch (e) { /* non-critical */ }
        socket.broadcast.emit('user online', userData._id);
        socket.emit('connected');
    });

    socket.on('join chat', (room) => {
        if (room) socket.join(room);
    });

    socket.on('typing', (room) => {
        if (room) socket.in(room).emit('typing');
    });

    socket.on('stop typing', (room) => {
        if (room) socket.in(room).emit('stop typing');
    });

    socket.on('new message', (newMessageReceived) => {
        const chat = newMessageReceived?.chat;
        if (!chat?.users) return;
        chat.users.forEach((user) => {
            if (user._id === newMessageReceived.sender._id) return;
            socket.in(user._id).emit('message received', newMessageReceived);
        });
    });

    socket.on('message seen', async ({ chatId, userId }) => {
        if (!chatId || !userId) return;
        try {
            await Message.updateMany(
                { chat: chatId, sender: { $ne: userId } },
                { $addToSet: { readBy: userId } }
            );
            socket.in(chatId).emit('message seen', { chatId, userId });
        } catch (error) {
            console.error("Error in message seen:", error.message);
        }
    });

    socket.on('message delivered', async ({ chatId, userId }) => {
        if (!chatId || !userId) return;
        try {
            await Message.updateMany(
                { chat: chatId, sender: { $ne: userId } },
                { $addToSet: { deliveredTo: userId } }
            );
            socket.in(chatId).emit('message delivered', { chatId, userId });
        } catch (error) {
            console.error("Error in message delivered:", error.message);
        }
    });

    socket.on('message deleted', (deletedMessage) => {
        const chat = deletedMessage?.chat;
        if (!chat?.users) return;
        chat.users.forEach((user) => {
            socket.in(user._id).emit('message deleted', deletedMessage);
        });
    });

    socket.on('message edited', (editedMessage) => {
        const chat = editedMessage?.chat;
        if (!chat?.users) return;
        chat.users.forEach((user) => {
            socket.in(user._id).emit('message edited', editedMessage);
        });
    });

    socket.on('setup_id', (userId) => {
        if (userId) socket.userId = userId;
    });

    socket.on('disconnect', async () => {
        if (socket.userId) {
            const lastSeen = new Date();
            try {
                await User.findByIdAndUpdate(socket.userId, { isOnline: false, lastSeen });
            } catch (e) { /* non-critical */ }
            socket.broadcast.emit('user offline', { userId: socket.userId, lastSeen });
        }
    });
});

// ─── Start ────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, async () => {
    try {
        await User.updateMany({}, { isOnline: false });
    } catch (e) {
        console.error("Failed to reset online statuses:", e.message);
    }
    console.log(`✅ Server running on port ${PORT}`);
});
