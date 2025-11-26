const { S3Client, DeleteObjectCommand } = require("@aws-sdk/client-s3");
require("dotenv").config();

const s3 = new S3Client({
  region: process.env.S3_REGION,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY,
    secretAccessKey: process.env.S3_SECRET_KEY,
  },
});

const deleteFileFromS3 = async (fileUrl) => {
  try {
    if (!fileUrl) return;

    const key = fileUrl.split(".amazonaws.com/")[1];
    if (!key) return;

    await s3.send(
      new DeleteObjectCommand({
        Bucket: process.env.S3_BUCKET_NAME,
        Key: key,
      })
    );

    console.log("Deleted:", key);
  } catch (error) {
    console.log("S3 delete error:", error);
  }
};

module.exports = deleteFileFromS3;
