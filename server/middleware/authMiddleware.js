const jwt = require("jsonwebtoken");
const User = require("../models/userModel.js");
const asyncHandler = require("express-async-handler");

// Simple in-memory cache: token → { user, expiresAt }
const tokenCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const protect = asyncHandler(async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer")
    ) {
        try {
            token = req.headers.authorization.split(" ")[1];

            // Check cache first to avoid DB hit on every request
            const cached = tokenCache.get(token);
            if (cached && cached.expiresAt > Date.now()) {
                req.user = cached.user;
                return next();
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.id).select("-password").lean();

            if (!user) {
                res.status(401);
                throw new Error("Not authorized, user not found");
            }

            // Cache the resolved user
            tokenCache.set(token, { user, expiresAt: Date.now() + CACHE_TTL_MS });

            // Evict stale entries periodically (simple cleanup)
            if (tokenCache.size > 500) {
                const now = Date.now();
                for (const [k, v] of tokenCache.entries()) {
                    if (v.expiresAt < now) tokenCache.delete(k);
                }
            }

            req.user = user;
            return next();
        } catch (error) {
            res.status(401);
            throw new Error("Not authorized, token failed");
        }
    }

    if (!token) {
        res.status(401);
        throw new Error("Not authorized, no token");
    }
});

module.exports = { protect };
