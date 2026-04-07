import { Route, Routes, useNavigate } from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";
import axiosInstance from "./config/axiosInstance";

const AuthPage = lazy(() => import("./Pages/AuthPage"));
const ChatPage = lazy(() => import("./Pages/ChatPage"));

import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";

function App() {
    const navigate = useNavigate();

    useEffect(() => {
        const interceptor = axiosInstance.interceptors.response.use(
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
            axiosInstance.interceptors.response.eject(interceptor);
        };
    }, [navigate]);

    return (
        <div className="App">
            <Suspense fallback={<div className="suspense-loader"><div className="loader-spinner"></div></div>}>
                <Routes>
                    <Route path="/" element={<AuthPage />} />
                    <Route path="/chats" element={<ChatPage />} />
                </Routes>
            </Suspense>
            <ToastContainer position="bottom-right" theme="dark" />
        </div>
    );
}

export default App;
