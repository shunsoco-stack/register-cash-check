import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckDay } from "@/components/CheckDay";
import { isValidDate } from "@/lib/dates";
import "@/components/checks.css";

export const metadata: Metadata = { title: "日別点検" };

export default async function DatePage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;

  if (!isValidDate(date)) {
    notFound();
  }

  return <CheckDay key={date} date={date} />;
}
