
import mongoose from "mongoose";

const citizenReportSchema = new mongoose.Schema({

    incidentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "CrimeIncident",
        required: true
    },

    reportedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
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

    evidence: [{
        type: String
    }]

}, { timestamps: true });


const CitizenReport = mongoose.model(
    "CitizenReport",
    citizenReportSchema
);

export default CitizenReport;
