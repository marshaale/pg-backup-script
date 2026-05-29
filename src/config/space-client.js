const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");

const {
  DO_SPACES_KEY,
  DO_SPACES_SECRET,
  DO_SPACES_BUCKET,
  DO_SPACES_REGION,
  DO_SPACES_ENDPOINT,
} = require("./env");
const { assertRequiredEnv } = require("../utils/env");

const requiredEnv = {
  DO_SPACES_KEY,
  DO_SPACES_SECRET,
  DO_SPACES_BUCKET,
  DO_SPACES_REGION,
  DO_SPACES_ENDPOINT,
};

assertRequiredEnv("DigitalOcean Spaces", requiredEnv);

const endpoint = DO_SPACES_ENDPOINT.startsWith("http")
  ? DO_SPACES_ENDPOINT
  : `https://${DO_SPACES_ENDPOINT}`;

const spaceClient = new S3Client({
  region: DO_SPACES_REGION,
  endpoint,
  credentials: {
    accessKeyId: DO_SPACES_KEY,
    secretAccessKey: DO_SPACES_SECRET,
  },
});

async function writeObject(key, body, options = {}) {
  return spaceClient.send(
    new PutObjectCommand({
      Bucket: DO_SPACES_BUCKET,
      Key: key,
      Body: body,
      ContentType: options.contentType,
      ACL: options.acl,
      Metadata: options.metadata,
    }),
  );
}

async function readObject(key) {
  return spaceClient.send(
    new GetObjectCommand({
      Bucket: DO_SPACES_BUCKET,
      Key: key,
    }),
  );
}

async function deleteObject(key) {
  return spaceClient.send(
    new DeleteObjectCommand({
      Bucket: DO_SPACES_BUCKET,
      Key: key,
    }),
  );
}

module.exports = {
  spaceClient,
  bucket: DO_SPACES_BUCKET,
  writeObject,
  readObject,
  deleteObject,
};
