import { notFound } from "next/navigation";
import Quiz from "@/components/quiz/quiz";
import { isMode } from "@/lib/quiz";

export const metadata = { title: "Career quiz | Lantern" };

export default async function QuizPage({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  if (!isMode(mode)) notFound();
  return <Quiz mode={mode} />;
}