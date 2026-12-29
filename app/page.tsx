"use client";

import { useRef } from "react";
import CardPanel from "@/components/CardPanel";
import Setup from "@/components/Setup";
import Table from "@/components/Table";
import TopBar from "@/components/TopBar";
import { useApp } from "@/lib/store";

export default function Home() {
  const app = useApp();
  const sheet = useRef<HTMLDialogElement>(null);

  // Saved state is only known in the browser; show bare felt until then.
  if (!app) return <div className="screen" />;
  if (!app.game || !app.seated) return <Setup app={app} />;

  const { game, showCount, progress } = app;
  return (
    <div className="screen flex">
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar game={game} showCount={showCount} onOpenCard={() => sheet.current?.showModal()} />
        <Table game={game} />
      </div>
      <aside className="hidden w-96 shrink-0 bg-rail p-3 lg:block">
        <CardPanel rules={game.rules} progress={progress} />
      </aside>
      <dialog
        ref={sheet}
        aria-label="Your strategy card"
        className="m-0 h-dvh max-h-none w-full max-w-none bg-rail p-2 pb-safe backdrop:bg-rail lg:hidden"
      >
        <CardPanel rules={game.rules} progress={progress} onClose={() => sheet.current?.close()} />
      </dialog>
    </div>
  );
}
