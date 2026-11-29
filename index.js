import "dotenv/config";
import express from "express";
import { pagesRouter } from "./routes/pages.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { postsRouter } from "./routes/posts.routes.js";

const app = express();

app.use((req, res, next) => {
  console.log(new Date().toLocaleString(), req.method, req.url);
  next();
});

app.use(express.json());
app.use("/uploads", express.static("uploads"));
app.use("/auth", authRouter);
app.use("/api/posts", postsRouter);
app.use(pagesRouter);

app.use((err, req, res, next) => {
  console.log("err", err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: "something went wrong" });
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`listening on port ${port}`);
});
