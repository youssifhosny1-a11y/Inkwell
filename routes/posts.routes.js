import express from "express";
import { and, count, desc, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { comments, likes, posts, users } from "../db/schema.js";
import { checkAuth } from "../middleware/checkAuth.js";
import { uploadImage } from "../middleware/upload.js";
import { ValidateBody } from "../middleware/validateBody.js";
import { commentSchema, postSchema } from "../validation-schemas/auth.js";

export const postsRouter = express.Router();
postsRouter.use(checkAuth);

async function formatPosts(rows, userId) {
  return Promise.all(rows.map(async (post) => {
    const [[likeCount], [commentCount], liked] = await Promise.all([
      db.select({ value: count() }).from(likes).where(eq(likes.post_id, post.id)),
      db.select({ value: count() }).from(comments).where(eq(comments.post_id, post.id)),
      db.select({ id: likes.like_id }).from(likes).where(and(eq(likes.post_id, post.id), eq(likes.user_id, userId))).limit(1),
    ]);
    return { ...post, like_count: Number(likeCount.value), comment_count: Number(commentCount.value), liked_by_me: liked.length > 0 };
  }));
}

postsRouter.get("/", async (req, res, next) => {
  try {
    const rows = await db.select({ id: posts.post_id, content: posts.content, image: posts.image_url, created_at: posts.createdAt, username: users.name })
      .from(posts).innerJoin(users, eq(posts.author_id, users.user_id)).orderBy(desc(posts.createdAt));
    res.json({ data: await formatPosts(rows, req.user.id) });
  } catch (error) { next(error); }
});

postsRouter.post("/", uploadImage("image"), ValidateBody(postSchema), async (req, res, next) => {
  try {
    const [post] = await db.insert(posts).values({ content: req.body.content, image_url: req.file?.filename ?? null, author_id: req.user.id }).returning();
    res.status(201).json({ message: "post created successfully", data: { id: post.post_id, user_id: post.author_id, content: post.content, image: post.image_url, created_at: post.createdAt } });
  } catch (error) { next(error); }
});

postsRouter.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) return res.status(404).json({ error: "post not found" });
    const rows = await db.select({ id: posts.post_id, content: posts.content, image: posts.image_url, created_at: posts.createdAt, username: users.name })
      .from(posts).innerJoin(users, eq(posts.author_id, users.user_id)).where(eq(posts.post_id, id)).limit(1);
    if (!rows.length) return res.status(404).json({ error: "post not found" });
    const [post] = await formatPosts(rows, req.user.id);
    const postComments = await db.select({ id: comments.comment_id, content: comments.content, created_at: comments.createdAt, username: users.name })
      .from(comments).innerJoin(users, eq(comments.author_id, users.user_id)).where(eq(comments.post_id, id)).orderBy(comments.createdAt);
    res.json({ data: { post, comments: postComments } });
  } catch (error) { next(error); }
});

postsRouter.post("/:id/like", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [post] = await db.select({ id: posts.post_id }).from(posts).where(eq(posts.post_id, id)).limit(1);
    if (!post) return res.status(404).json({ error: "post not found" });
    const [existing] = await db.select({ id: likes.like_id }).from(likes).where(and(eq(likes.post_id, id), eq(likes.user_id, req.user.id))).limit(1);
    if (existing) await db.delete(likes).where(eq(likes.like_id, existing.id));
    else await db.insert(likes).values({ post_id: id, user_id: req.user.id });
    const [result] = await db.select({ value: count() }).from(likes).where(eq(likes.post_id, id));
    res.json({ data: { liked: !existing, like_count: Number(result.value) } });
  } catch (error) { next(error); }
});

postsRouter.post("/:id/comments", ValidateBody(commentSchema), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [post] = await db.select({ id: posts.post_id }).from(posts).where(eq(posts.post_id, id)).limit(1);
    if (!post) return res.status(404).json({ error: "post not found" });
    const [comment] = await db.insert(comments).values({ post_id: id, author_id: req.user.id, content: req.body.content }).returning();
    res.status(201).json({ message: "comment created successfully", data: { id: comment.comment_id, content: comment.content, created_at: comment.createdAt, username: req.user.username } });
  } catch (error) { next(error); }
});
