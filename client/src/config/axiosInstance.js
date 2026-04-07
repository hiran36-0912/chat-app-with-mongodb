import axios from "axios";

const axiosInstance = axios.create({
    baseURL: "/",
    timeout: 15000,
});

// Request interceptor – auto-inject auth header
axiosInstance.interceptors.request.use(
    (config) => {
        const userInfo = localStorage.getItem("userInfo");
        if (userInfo) {
            try {
                const { token } = JSON.parse(userInfo);
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
            } catch {
                // corrupted localStorage – ignore
            }
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor – handle 401 globally
axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired or invalid – clear storage and redirect to login
            localStorage.removeItem("userInfo");
            if (window.location.pathname !== "/") {
                window.location.href = "/";
            }
        }
        return Promise.reject(error);
    }
);

export default axiosInstance;
