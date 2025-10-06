import express from "express";
import authRoutes from "./routes/authRoutes.js";
import itemRoute from "./routes/itemRoute.js"
import reportRoute from "./routes/reportRoutes.js"
import bulkUploadRoute from "./routes/bulkUploadRoute.js"
import analyseRoute from "./routes/analyzeRoute.js"
import upload from "./routes/uploadRoute.js"
import collectionRoute from "./routes/collectionFieldRoute.js"
import emailRoute from "./routes/emailRoute.js";
import analyticRoute from "./routes/analyticsRoute.js"
import dotenv from "dotenv";
import cors from 'cors';

const app = express();

app.use(
  cors({
    origin: "http://localhost:3001", // frontend origin
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true, // if you use cookies/auth headers
  })
);

app.use(express.json());

dotenv.config();

// Routes
app.use("/auth", authRoutes);
app.use("/item", itemRoute);
app.use("/report", reportRoute);
app.use("/bulk-upload", bulkUploadRoute);
app.use("/analyze", analyseRoute);
app.use("/upload", upload);
app.use("/fields", collectionRoute);
app.use("/email", emailRoute);
app.use("/dashboard", analyticRoute);

app.listen(3000, () => {
  console.log("🚀 Server started on port 3000");
});
