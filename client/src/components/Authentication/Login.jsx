import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axiosInstance from "../../config/axiosInstance";
import { ChatState } from "../../Context/ChatProvider";
import "./Auth.css";

const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [forgotPassword, setForgotPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { setUser } = ChatState();

    const submitHandler = async () => {
        setLoading(true);
        if (!email || !password || (forgotPassword && !confirmPassword)) {
            toast.warning("Please fill all the fields", {
                position: "bottom-center",
                autoClose: 5000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: "dark",
            });
            setLoading(false);
            return;
        }

        if (forgotPassword && password !== confirmPassword) {
            toast.warning("Passwords do not match", {
                position: "bottom-center",
                autoClose: 5000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: "dark",
            });
            setLoading(false);
            return;
        }

        try {
            const config = {
                headers: {
                    "Content-type": "application/json",
                },
            };

            const endpoint = forgotPassword ? "/api/user/forgot-password" : "/api/user/login";
            const { data } = await axiosInstance.post(endpoint, { email, password }, config);

            if (forgotPassword) {
                toast.success("Password reset successful. Please login with your new password.", {
                    position: "bottom-center",
                    autoClose: 5000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                    progress: undefined,
                    theme: "dark",
                });

                setForgotPassword(false);
                setPassword("");
                setConfirmPassword("");
                setLoading(false);
                return;
            }

            toast.success("Login Successful", {
                position: "bottom-center",
                autoClose: 5000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: "dark",
            });

            setUser(data);
            localStorage.setItem("userInfo", JSON.stringify(data));
            setLoading(false);
            navigate("/chats");
        } catch (error) {
            const errorMessage = 
                error.response?.data?.message || 
                error.message || 
                "Login failed! Please try again";
            
            toast.error(errorMessage, {
                position: "bottom-center",
                autoClose: 5000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
                progress: undefined,
                theme: "dark",
            });
            setLoading(false);
        }
    };

    return (
        <div className="auth-form">
            <div className="form-group">
                <label>Email Address</label>
                <input
                    type="email"
                    placeholder="Enter Your Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="auth-input"
                    autoComplete="off"
                    name="email_address_no_autofill"
                />
            </div>
            <div className="form-group">
                <label>Password</label>
                <input
                    type="password"
                    placeholder="Enter Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="auth-input"
                    autoComplete="new-password"
                    name="password_no_autofill"
                />
            </div>
            {forgotPassword && (
                <div className="form-group">
                    <label>Confirm Password</label>
                    <input
                        type="password"
                        placeholder="Confirm New Password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="auth-input"
                        autoComplete="new-password"
                        name="confirm_password_no_autofill"
                    />
                </div>
            )}
            <button
                className="auth-btn"
                onClick={submitHandler}
                disabled={loading}
            >
                {loading ? "Loading..." : forgotPassword ? "Reset Password" : "Login"}
            </button>

            <div className="forgot-password-actions">
                {forgotPassword ? (
                    <button
                        type="button"
                        className="auth-btn secondary"
                        onClick={() => setForgotPassword(false)}
                    >
                        Back to Login
                    </button>
                ) : (
                    <button
                        type="button"
                        className="auth-btn secondary"
                        onClick={() => setForgotPassword(true)}
                    >
                        Forgot Password?
                    </button>
                )}
            </div>

            <ToastContainer />
        </div>
    );
};

export default Login;
