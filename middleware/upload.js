import multer from "multer";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const uploadDir = fileURLToPath(new URL("../uploads/", import.meta.url));
const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
  if (allowed.has(file.mimetype)) cb(null, true);
  else cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "image"));
} });

export function uploadImage(field) {
  return (req, res, next) => upload.single(field)(req, res, (error) => {
    if (!error) return next();
    const message = error.code === "LIMIT_FILE_SIZE" ? "image must be smaller than 5MB" : "image must be jpg, jpeg, png, webp or gif";
    res.status(422).json({ errors: { image: { errors: [message] } } });
  });
}
