import type { Metadata } from "next";
import { MessagesPanel } from "@/components/admin/MessagesPanel";
import { listMessages } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Messages" };

export default async function AdminMessagesPage() {
  const messages = await listMessages();
  return <MessagesPanel messages={messages} />;
}
