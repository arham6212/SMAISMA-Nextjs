import type { Metadata } from "next";
import { Smaisma } from "../components/smaisma";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFoundPage() {
  return <Smaisma slug={["not-found"]} />;
}
