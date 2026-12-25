import express from "express";
import bcrypt from "bcrypt";
import User from "../models/Users.js";
import RefreshToken from "../models/RefreshToken.js";
import jwt from "jsonwebtoken";
const router = express.Router();
const saltRounds = 10;

import {
    generateAccessToken,
    generateRefreshToken,
    hashToken
} from "../utils/token.js";


const REFRESH_TOKEN_DURATION = 7 * 24 * 60 * 60 * 1000;
const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth"
};
const clearRefreshCookie = (res) => {
    res.clearCookie("Refreshtoken", cookieOptions);
};


const setRefreshCookie = (res, token) => {
    console.log("Setting refresh cookie...");

    res.cookie("Refreshtoken", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/auth",
        maxAge: REFRESH_TOKEN_DURATION
    });
};

router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body

        const existingUser = await User.findOne({ email })


        if (existingUser) {
            return res.json({
                "message": " Email already exists!"
            })

        }
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }
        const hashedpassword = await bcrypt.hash(password, saltRounds);
        const user = await User.create({
            name,
            email,
            password: hashedpassword
        })
        return res.json({
            'message': "user has been created",
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        })




    } catch (error) {
        console.error("Failed to parse JSON:", error.message)
        return res.status(500).json({
            'message': "Internal server error"
        });

    }


});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body

        const existingUser = await User.findOne({ email })


        if (!existingUser) {
            return res.json({
                'message': "Invalid email or password!"
            })
        }

        const isMatch = await bcrypt.compare(password, existingUser.password)
        if (!isMatch) {
            return res.josn({
                'message': "incorrect password!"
            })
        }
        const accesstoken = generateAccessToken(existingUser)
        const Refreshtoken = generateRefreshToken(existingUser)
        console.log("Refresh token generated:", !!Refreshtoken);

        await RefreshToken.create(
            {
                userId: existingUser._id,
                tokenHash: hashToken(Refreshtoken),
                expiresAt: new Date(Date.now() + REFRESH_TOKEN_DURATION)

            }
        )
        setRefreshCookie(res, Refreshtoken);




        return res.json({
            message: 'login successfull',
            Token: accesstoken,
            user: {
                name: existingUser.name,
                email: existingUser.email

            }
        })

    }

    catch (error) {
        console.error("failed to login", error.message)
        return res.status(500).json({
            "message": 'internal server error'
        })

    }


})



router.post("/refresh", async (req, res) => {

    const refreshToken = req.cookies.Refreshtoken;
    console.log(refreshToken)


    if (!refreshToken) {
        return res.status(401).json({
            message: "Refresh token missing"
        });
    }

    let decoded;

    try {
        decoded = jwt.verify(
            refreshToken,
            process.env.JWT_REFRESH_SECRET
        );
    } catch (error) {
        clearRefreshCookie(res);

        return res.status(401).json({
            message: "Invalid or expired refresh token"
        });
    }

    try {
        const oldTokenRecord = await RefreshToken.findOneAndUpdate(
            {
                tokenHash: hashToken(refreshToken),
                userId: decoded.userId,
                revokedAt: null,
                expiresAt: { $gt: new Date() }
            },
            {
                $set: { revokedAt: new Date() }
            },
            { new: false }
        );

        if (!oldTokenRecord) {
            clearRefreshCookie(res);

            return res.status(401).json({
                message: "Refresh token invalid or already revoked"
            });
        }

        const user = await User.findById(decoded.userId);

        if (!user) {
            clearRefreshCookie(res);

            return res.status(401).json({
                message: "User not found"
            });
        }

        const newAccessToken = generateAccessToken(user);
        const newRefreshToken = generateRefreshToken(user);

        await RefreshToken.create({
            userId: user._id,
            tokenHash: hashToken(newRefreshToken),
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_DURATION)
        });

        setRefreshCookie(res, newRefreshToken);

        return res.status(200).json({
            message: "Token refreshed successfully",
            accessToken: newAccessToken
        });

    } catch (error) {
        console.error("Refresh error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});


router.post("/logout", async (req, res) => {
    try {
        const refreshToken = req.cookies.Refreshtoken;

        if (refreshToken) {
            await RefreshToken.findOneAndUpdate(
                {
                    tokenHash: hashToken(refreshToken),
                    revokedAt: null
                },
                {
                    $set: {
                        revokedAt: new Date()
                    }
                }
            );
        }

        clearRefreshCookie(res);

        return res.status(200).json({
            message: "Logged out successfully"
        });

    } catch (error) {
        console.error("Logout error:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});

export default router;