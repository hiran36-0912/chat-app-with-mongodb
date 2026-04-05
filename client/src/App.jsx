import { Route, Routes, useNavigate } from "react-router-dom";
import AuthPage from "./Pages/AuthPage";
import ChatPage from "./Pages/ChatPage";
import axios from "axios";
import { useEffect } from "react";

import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";

function App() {
    const navigate = useNavigate();

    useEffect(() => {
        const interceptor = axios.interceptors.response.use(
            (response) => response,
            (error) => {
                // If token is invalid or user was deleted, log them out
                if (error.response && error.response.status === 401) {
                    localStorage.removeItem("userInfo");
                    navigate("/");
                }
                return Promise.reject(error);
            }
        );

        return () => {
            axios.interceptors.response.eject(interceptor);
        };
    }, [navigate]);

    return (
        <div className="App">
            <Routes>
                <Route path="/" element={<AuthPage />} />
                <Route path="/chats" element={<ChatPage />} />
            </Routes>
            <ToastContainer position="bottom-right" theme="dark" />
        </div>
    );
}

export default App;
