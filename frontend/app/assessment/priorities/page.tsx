import { redirect } from "next/navigation";

// The two quizzes are now one. Old links and bookmarks land on the combined quiz.
export default function PrioritiesRedirect() {
  redirect("/assessment");
}