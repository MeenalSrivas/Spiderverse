
import mongoose from "mongoose";

const crimeIncidentSchema = new mongoose.Schema({

    crimeType: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },

    location: {
        address: {
            type: String,
            required: true,
            trim: true
        },

        coordinates: {
            type: {
                type: String,
                enum: ["Point"],
                default: "Point"
            },

            coordinates: {
                type: [Number],
                required: true
            }
        }
    },

    description: {
        type: String,
        required: true,
        trim: true
    },

    occurredAt: {
        type: Date,
        required: true
    },

    status: {
        type: String,
        enum: ["pending", "active", "completed"],
        default: "pending"
    },

    reportCount: {
        type: Number,
        default: 1
    }

}, { timestamps: true });


crimeIncidentSchema.index({
    "location.coordinates": "2dsphere"
});

const CrimeIncident = mongoose.model(
    "CrimeIncident",
    crimeIncidentSchema
);

export default CrimeIncident;
