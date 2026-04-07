import io from "socket.io-client";

const ENDPOINT = import.meta.env.MODE === "development" ? "http://localhost:5000" : window.location.origin;

// Singleton socket – created once, shared across all components
// This prevents duplicate connections on every component mount/unmount
let socket = null;

export const getSocket = () => {
    if (!socket || socket.disconnected) {
        socket = io(ENDPOINT, {
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });
    }
    return socket;
};

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};

export default getSocket;
