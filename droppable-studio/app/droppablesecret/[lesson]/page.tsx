import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findLesson } from "@/config/lessons";
import s from "./lesson.module.css";

type Props = { params: Promise<{ lesson: string }> };

/* reachable only by its link: never indexed, never linked from the site */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = findLesson((await params).lesson);
  return {
    title: lesson ? `${lesson.code} | Droppable Studio` : "Not found | Droppable Studio",
    description: "Droppable Studio lesson.",
    robots: { index: false, follow: false },
  };
}

export default async function LessonPage({ params }: Props) {
  const lesson = findLesson((await params).lesson);
  if (!lesson) notFound();

  return (
    <main className={s.page}>
      <header className={s.head}>
        <img src="/logo-sage.png" alt="Droppable Studio" />
        <h1>{lesson.code}</h1>
      </header>
      <div className={s.stage}>
        <iframe
          className={s.video}
          src={`https://player.mux.com/${lesson.playbackId}`}
          title={`Lesson ${lesson.code}`}
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    </main>
  );
}
