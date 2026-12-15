import type { Metadata } from "next";
import TestRunner from "@/components/TestRunner";

export const metadata: Metadata = { title: "Test · Testintelig" };

export default function TestPage() {
  return <TestRunner />;
}
