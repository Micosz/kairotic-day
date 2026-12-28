import { TaskFlowApp } from "@/components/taskflow/taskflow-app";

export default function Home() {
  return (
    <>
      {/* The news starts loading with the page instead of waiting for the scripts. useNews picks up this same request. */}
      <link rel="preload" href="/api/news" as="fetch" crossOrigin="anonymous" />
      <TaskFlowApp />
    </>
  );
}
