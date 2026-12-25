import express from 'express';
import User from "../models/Users.js";
import CrimeIncident from "../models/CrimeIncident.js";
import CitizenReport from "../models/CitizenReport.js";
import authMiddleware from "../middleware/authMiddleware.js";
import stringSimilarity from "string-similarity";
import isPeter from '../middleware/isPeter.js';
const router = express.Router();

router.post("/", authMiddleware, async (req, res) => {
    try {
        const {
            crimeType,
            location,
            description,
            occurredAt
        } = req.body;

        // 1. Validate required fields
        if (
            !crimeType ||
            !location?.address ||
            !Array.isArray(location?.coordinates?.coordinates) ||
            !description ||
            !occurredAt
        ) {
            return res.status(400).json({
                message: "All crime details are required"
            });
        }

        const [longitude, latitude] =
            location.coordinates.coordinates;

        if (
            location.coordinates.type !== "Point" ||
            !Number.isFinite(longitude) ||
            !Number.isFinite(latitude) ||
            longitude < -180 ||
            longitude > 180 ||
            latitude < -90 ||
            latitude > 90
        ) {
            return res.status(400).json({
                message: "Invalid location coordinates"
            });
        }

        const crimeDate = new Date(occurredAt);

        if (Number.isNaN(crimeDate.getTime())) {
            return res.status(400).json({
                message: "Invalid occurrence date"
            });
        }

        // 2. Calculate the 30-minute time window
        const thirtyMinutes = 30 * 60 * 1000;

        const startTime = new Date(
            crimeDate.getTime() - thirtyMinutes
        );

        const endTime = new Date(
            crimeDate.getTime() + thirtyMinutes
        );

        // 3. Find possible duplicate incidents
        const possibleDuplicates = await CrimeIncident.find({
            crimeType: crimeType.trim().toLowerCase(),

            "location.coordinates": {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [longitude, latitude]
                    },
                    $maxDistance: 200
                }
            },

            occurredAt: {
                $gte: startTime,
                $lte: endTime
            }
        });

        // 4. Compare descriptions
        let matchedIncident = null;

        for (const incident of possibleDuplicates) {

            const similarity =
                stringSimilarity.compareTwoStrings(
                    description.toLowerCase().trim(),
                    incident.description.toLowerCase().trim()
                );

            console.log("Similarity score:", similarity);

            if (similarity >= 0.5) {
                matchedIncident = incident;
                break;
            }
        }

        let incident;

        // 5. If duplicate exists, reuse its incident ID
        if (matchedIncident) {

            incident = await CrimeIncident.findByIdAndUpdate(
                matchedIncident._id,
                { $inc: { reportCount: 1 } },
                { new: true }
            );

        } else {

            // 6. Otherwise, create a new incident
            incident = await CrimeIncident.create({
                crimeType: crimeType.trim().toLowerCase(),
                location,
                description: description.trim(),
                occurredAt: crimeDate,
                status: "pending",
                reportCount: 1
            });
        }

        // 7. Save individual citizen submission
        const citizenReport = await CitizenReport.create({
            incidentId: incident._id,
            reportedBy: req.user.userId,
            description: description.trim(),
            occurredAt: crimeDate
        });

        // 8. Send response
        if (matchedIncident) {
            return res.status(200).json({
                message:
                    "This incident has already been reported. Your report has been added to the existing incident.",
                incidentId: incident._id,
                citizenReport
            });
        }

        return res.status(201).json({
            message: "Crime reported successfully!",
            incidentId: incident._id,
            citizenReport
        });

    } catch (error) {
        console.error("Crime report error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});


router.get("/", authMiddleware, isPeter, async (req, res) => {
    try {
        const reports = await CrimeIncident.find({
            status: {
                $in: ["pending", "active"]
            }
        });

        return res.status(200).json({
            message: "All crime reports fetched successfully",
            reports
        });

    } catch (error) {
        return res.status(500).json({
            message: "Internal server error"
        });
    }
});

router.patch("/:id/accept", authMiddleware, isPeter, async (req, res) => {
    try {
        const { id } = req.params;

        const incident = await CrimeIncident.findOneAndUpdate(
            {
                _id: id,
                status: "pending"
            },
            {
                $set: { status: "active" }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!incident) {
            const existingIncident = await CrimeIncident.findById(id);

            if (!existingIncident) {
                return res.status(404).json({
                    message: "Crime incident not found"
                });
            }

            return res.status(400).json({
                message: `Cannot accept this incident because its current status is ${existingIncident.status}`
            });
        }

        return res.status(200).json({
            message: "Mission accepted successfully!",
            incident
        });

    } catch (error) {
        console.error("Accept mission error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});


// Peter completes a mission: active -> completed

router.patch("/:id/complete", authMiddleware, isPeter, async (req, res) => {
    try {
        const { id } = req.params;

        const incident = await CrimeIncident.findOneAndUpdate(
            {
                _id: id,
                status: "active"
            },
            {
                $set: { status: "completed" }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!incident) {
            const existingIncident = await CrimeIncident.findById(id);

            if (!existingIncident) {
                return res.status(404).json({
                    message: "Crime incident not found"
                });
            }

            return res.status(400).json({
                message: `Cannot complete this incident because its current status is ${existingIncident.status}`
            });
        }

        return res.status(200).json({
            message: "Mission completed successfully!",
            incident
        });

    } catch (error) {
        console.error("Complete mission error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});


router.get('/history', authMiddleware, isPeter, async (req, res) => {
    try {
        const reports = await CrimeIncident.find();

        return res.status(200).json({
            message: "All crime reports fetched successfully",
            reports
        });

    } catch (error) {
        return res.status(500).json({
            message: "Internal server error"
        });
    }
})

router.get("/my-reports", authMiddleware, async (req, res) => {
    try {
        const reports = await CitizenReport.find({
            reportedBy: req.user.userId
        }).populate("incidentId");

        return res.status(200).json({
            reports
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Internal server error"
        });
    }
});




export default router;