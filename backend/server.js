import express from 'express';
import authRoutes from './routes/auth.js'
import ConnectDb from './config/db.js';
import dotenv from "dotenv";
import dns from "node:dns";
import cookieParser from "cookie-parser";
import crimeRoutes from "./routes/crimeReports.js"
const app = express()

app.use(express.json());
app.use(cookieParser());
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const Port = 5000

app.use(express.json());
dotenv.config()


app.use("/api/auth", authRoutes)
app.use("/api/crime-reports", crimeRoutes)

await ConnectDb()

app.listen(Port, () => {
    console.log(`server listening on port ${Port}`)

})