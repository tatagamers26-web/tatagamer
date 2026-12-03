import type { Metadata } from "next";
import { AdminCommentsClient } from "./admin-comments-client";

export const metadata: Metadata = {
  title: "Comment Moderation",
  robots: { index: false, follow: false },
};

export default function AdminCommentsPage() {
  return <AdminCommentsClient />;
}
