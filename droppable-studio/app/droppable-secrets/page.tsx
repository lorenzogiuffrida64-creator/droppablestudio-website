import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import Reveals from "@/components/Reveals";
import SecretsFlow from "@/components/secrets/SecretsFlow";

const title = "Droppable Secrets for Brands | Droppable Studio";
const description =
  "Answer seven quick questions about your AI content and get the free guide that fixes your biggest problem, sent to your email.";

export const metadata: Metadata = {
  metadataBase: new URL("https://droppablestudio.com"),
  title,
  description,
  alternates: { canonical: "/droppable-secrets" },
  openGraph: { title, description, url: "/droppable-secrets", type: "website" },
};

export default function DroppableSecretsPage() {
  return (
    <>
      <Nav page="secrets" />
      <SecretsFlow />
      <Footer />
      <Reveals />
    </>
  );
}
