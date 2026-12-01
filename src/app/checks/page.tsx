import type { Metadata } from "next";
import { ChecksList } from "@/components/ChecksList";
import "@/components/checks.css";

export const metadata: Metadata = { title: "点検一覧" };

export default function ChecksPage() {
  return <ChecksList />;
}
