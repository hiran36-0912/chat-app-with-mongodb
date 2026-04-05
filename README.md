# 🚀 Multi-User Real-time Chat App (MERN + Socket.io)

A professional, high-performance chat application built with the MERN stack and real-time bidirectional communication via Socket.io. Features a modern glassmorphism UI, real-time messaging, group chats, media sharing, and more.

## ✨ Features
- **User Authentication**: Secure Login & Registration with JWT.
- **Real-time Messaging**: Instant one-to-one and group messaging.
- **Message Status**: Professional sent (`✓`), delivered (`✓✓`), and seen (`✓✓` blue) ticks.
- **User Presence**: Online/Offline status with accurate "Last Seen" timestamps.
- **Typing Indicators**: Real-time feedback when someone is typing.
- **Media Sharing**: Upload images and files with instant previews.
- **Emoji Support**: Integrated emoji picker with smooth navigation.
- **Search**: Efficiently search through entire chat history.
- **Notifications**: In-app toasts and Desktop/Browser notifications for background alerts.

## 🛠️ Tech Stack
- **Frontend**: React.js, Context API, Vanilla CSS (Glassmorphism).
- **Backend**: Node.js, Express.js.
- **Database**: MongoDB (Atlas).
- **Real-time**: Socket.io.
- **File Storage**: Multer & Local Serving.

---

## 🏃 Quick Start Guide

### 1. Prerequisites
- [Node.js](https://nodejs.org/) installed on your system.
- A [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account and a cluster.

### 2. Environment Setup
Create a `.env` file in the **root directory** and the **server directory** based on the `.env.example` template:
```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_secret_key
```

### 3. Installation
Install all dependencies (Root, Server, and Client) with a single command:
```bash
npm run install-all
```

### 4. Running the App
Start both the Frontend and Backend simultaneously:
```bash
npm run dev
```
The app will be running at `http://localhost:3000`.

---

## 📁 Folder Structure
```text
├── client/          # frontend source code
├── server/          # backend source code
├── package.json     # root configuration & scripts
└── README.md        # this instruction manual
```

## 🤝 Contributing
Feel free to fork this project and submit pull requests for any betterments or bug fixes!
