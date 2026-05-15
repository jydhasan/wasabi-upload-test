import express from "express";
import multer from "multer";
import cors from "cors";
import dotenv from "dotenv";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import fs from "fs";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.static("public")); // 👈 HTML serve করবে

const upload = multer({ dest: "uploads/" });

const s3 = new S3Client({
  region: process.env.WASABI_REGION,
  endpoint: process.env.WASABI_ENDPOINT,
  credentials: {
    accessKeyId: process.env.WASABI_ACCESS_KEY,
    secretAccessKey: process.env.WASABI_SECRET_KEY,
  },
});

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const file = req.file;
    const fileStream = fs.createReadStream(file.path);

    const key = Date.now() + "_" + file.originalname;

    const params = {
      Bucket: process.env.WASABI_BUCKET,
      Key: key,
      Body: fileStream,
      ContentType: file.mimetype,
    };

    await s3.send(new PutObjectCommand(params));

    const fileUrl = `${process.env.WASABI_ENDPOINT}/${process.env.WASABI_BUCKET}/${key}`;

    fs.unlinkSync(file.path);

    res.json({ success: true, url: fileUrl });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Upload failed" });
  }
});

app.listen(3000, () => console.log("Server running on 3000"));