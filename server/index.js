const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const userRoutes = require('./routes/userRoutes');
const messageRoutes = require('./routes/messageRoutes');
const User = require('./models/userModel');
const Message = require('./models/messageModel');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const http = require('http');
const { Server } = require('socket.io');

dotenv.config({ path: path.resolve(__dirname, '.env') });
connectDB();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    pingTimeout: 60000,
    cors: {
        origin: true,
    },
});

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('API is running...');
});

app.use('/api/user', userRoutes);
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/message', require('./routes/messageRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));

app.use("/uploads", express.static(path.join(__dirname, "/uploads")));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

io.on('connection', (socket) => {
    console.log('Connected to socket.io');

    socket.on('setup', async (userData) => {
        socket.join(userData._id);
        socket.userId = userData._id; // Store userId on socket
        await User.findByIdAndUpdate(userData._id, { isOnline: true });
        socket.broadcast.emit('user online', userData._id);
        socket.emit('connected');
    });

    socket.on('join chat', (room) => {
        socket.join(room);
        console.log('User Joined Room: ' + room);
    });

    socket.on('typing', (room) => socket.in(room).emit('typing'));
    socket.on('stop typing', (room) => socket.in(room).emit('stop typing'));

    socket.on('new message', (newMessageRecieved) => {
        var chat = newMessageRecieved.chat;

        if (!chat.users) return console.log('chat.users not defined');

        chat.users.forEach((user) => {
            if (user._id == newMessageRecieved.sender._id) return;
            socket.in(user._id).emit('message received', newMessageRecieved);
        });
    });

    socket.on('message seen', async ({ chatId, userId }) => {
        try {
            await Message.updateMany(
                { chat: chatId, sender: { $ne: userId } },
                { $addToSet: { readBy: userId } }
            );
            socket.in(chatId).emit('message seen', { chatId, userId });
        } catch (error) {
            console.log("Error in message seen socket event:", error);
        }
    });

    socket.on('message delivered', async ({ chatId, userId }) => {
        try {
            await Message.updateMany(
                { chat: chatId, sender: { $ne: userId } },
                { $addToSet: { deliveredTo: userId } }
            );
            socket.in(chatId).emit('message delivered', { chatId, userId });
        } catch (error) {
            console.log("Error in message delivered socket event:", error);
        }
    });

    socket.on('disconnect', async () => {
        console.log('USER DISCONNECTED');
        if (socket.userId) {
            const lastSeen = Date.now();
            await User.findByIdAndUpdate(socket.userId, { isOnline: false, lastSeen: lastSeen });
            socket.broadcast.emit('user offline', { userId: socket.userId, lastSeen: lastSeen });
        }
    });

    socket.on('setup_id', (userId) => {
        socket.userId = userId;
    });

    socket.on('message deleted', (deletedMessage) => {
        var chat = deletedMessage.chat;
        if (!chat.users) return;
        chat.users.forEach((user) => {
            socket.in(user._id).emit('message deleted', deletedMessage);
        });
    });

    socket.on('message edited', (editedMessage) => {
        var chat = editedMessage.chat;
        if (!chat.users) return;
        chat.users.forEach((user) => {
            socket.in(user._id).emit('message edited', editedMessage);
        });
    });
});

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
