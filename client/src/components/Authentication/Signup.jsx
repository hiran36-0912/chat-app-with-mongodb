import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axiosInstance from "../../config/axiosInstance";
import "./Auth.css";

const Signup = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [confirmpassword, setConfirmpassword] = useState("");
    const [password, setPassword] = useState("");
    const [pic, setPic] = useState();
    const [picLoading, setPicLoading] = useState(false);
    const navigate = useNavigate();

    const postDetails = (pics) => {
        setPicLoading(true);
        if (pics === undefined) {
            toast.warning("Please Select an Image!", { theme: "dark" });
            return;
        }
        if (pics.type === "image/jpeg" || pics.type === "image/png") {
            const data = new FormData();
            data.append("file", pics);
            data.append("upload_preset", "chat-app");
            data.append("cloud_name", "piyushproj");
            fetch("https://api.cloudinary.com/v1_1/piyushproj/image/upload", {
                method: "post",
                body: data,
            })
                .then((res) => res.json())
                .then((data) => {
                    setPic(data.url.toString());
                    setPicLoading(false);
                })
                .catch((err) => {
                    console.log(err);
                    setPicLoading(false);
                });
        } else {
            toast.warning("Please Select an Image!", { theme: "dark" });
            setPicLoading(false);
            return;
        }
    };

    const submitHandler = async () => {
        setPicLoading(true);
        if (!name || !email || !password || !confirmpassword) {
            toast.warning("Please Fill all the Fields", { theme: "dark" });
            setPicLoading(false);
            return;
        }
        if (password !== confirmpassword) {
            toast.warning("Passwords Do Not Match", { theme: "dark" });
            return;
        }
        try {
            const config = {
                headers: {
                    "Content-type": "application/json",
                },
            };
            const { data } = await axiosInstance.post(
                "/api/user",
                {
                    name,
                    email,
                    password,
                    pic,
                },
                config
            );
            toast.success("Registration Successful", { theme: "dark" });
            localStorage.setItem("userInfo", JSON.stringify(data));
            setPicLoading(false);
            navigate("/chats");
        } catch (error) {
            const errorMessage = 
                error.response?.data?.message || 
                error.message || 
                "Registration failed! Please try again";
            
            toast.error(errorMessage, { theme: "dark" });
            setPicLoading(false);
        }
    };

    return (
        <div className="auth-form">
            <div className="form-group">
                <label>Name</label>
                <input
                    type="text"
                    placeholder="Enter Your Name"
                    onChange={(e) => setName(e.target.value)}
                    className="auth-input"
                />
            </div>
            <div className="form-group">
                <label>Email Address</label>
                <input
                    type="email"
                    placeholder="Enter Your Email Address"
                    onChange={(e) => setEmail(e.target.value)}
                    className="auth-input"
                />
            </div>
            <div className="form-group">
                <label>Password</label>
                <input
                    type="password"
                    placeholder="Enter Password"
                    onChange={(e) => setPassword(e.target.value)}
                    className="auth-input"
                />
            </div>
            <div className="form-group">
                <label>Confirm Password</label>
                <input
                    type="password"
                    placeholder="Confirm Password"
                    onChange={(e) => setConfirmpassword(e.target.value)}
                    className="auth-input"
                />
            </div>
            <div className="form-group">
                <label>Upload Picture</label>
                <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => postDetails(e.target.files[0])}
                    className="auth-input file-input"
                />
            </div>
            <button
                className="auth-btn"
                onClick={submitHandler}
                disabled={picLoading}
            >
                {picLoading ? "Loading..." : "Sign Up"}
            </button>
            <ToastContainer />
        </div>
    );
};

export default Signup;
