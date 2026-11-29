
import { defineRelations } from "drizzle-orm";
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Users
export const users = pgTable("users", {
  user_id: serial("user_id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  session_id: varchar("session_id", { length: 64 }).primaryKey(),
  user_id: integer("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
  expires_at: timestamp("expires_at").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

// Posts
export const posts = pgTable("posts", {
  post_id: serial("post_id").primaryKey(),
  title: varchar("title", { length: 255 }),
  content: text("content").notNull(),
  image_url: text("image_url"),
  author_id: integer("author_id")
    .notNull()
    .references(() => users.user_id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Comments
export const comments = pgTable("comments", {
  comment_id: serial("comment_id").primaryKey(),
  content: text("content").notNull(),

  post_id: integer("post_id")
    .notNull()
    .references(() => posts.post_id, { onDelete: "cascade" }),

  author_id: integer("author_id")
    .notNull()
    .references(() => users.user_id, { onDelete: "cascade" }),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Likes
export const likes = pgTable(
  "likes",
  {
    like_id: serial("like_id").primaryKey(),

    post_id: integer("post_id")
      .notNull()
      .references(() => posts.post_id, { onDelete: "cascade" }),

    user_id: integer("user_id")
      .notNull()
      .references(() => users.user_id, { onDelete: "cascade" }),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("likes_user_post_unique").on(
      table.user_id,
      table.post_id
    ),
  ]
);

// Relations
export const relations = defineRelations(
  { users, posts, comments, likes },
  (r) => ({
    users: {
      posts: r.many.posts(),
      comments: r.many.comments({
        from: r.users.user_id,
        to: r.comments.author_id,
      }),
      likes: r.many.likes({
        from: r.users.user_id,
        to: r.likes.user_id,
      }),
    },

    posts: {
      author: r.one.users({
        from: r.posts.author_id,
        to: r.users.user_id,
      }),
      comments: r.many.comments({
        from: r.posts.post_id,
        to: r.comments.post_id,
      }),
      likes: r.many.likes({
        from: r.posts.post_id,
        to: r.likes.post_id,
      }),
    },

    comments: {
      author: r.one.users({
        from: r.comments.author_id,
        to: r.users.user_id,
      }),
      post: r.one.posts({
        from: r.comments.post_id,
        to: r.posts.post_id,
      }),
    },

    likes: {
      user: r.one.users({
        from: r.likes.user_id,
        to: r.users.user_id,
      }),
      post: r.one.posts({
        from: r.likes.post_id,
        to: r.posts.post_id,
      }),
    },
  })
);
