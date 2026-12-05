import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Capabilities from "@/components/Capabilities";
import Philosophy from "@/components/Philosophy";
import Constellation from "@/components/Constellation";
import Workshop from "@/components/Workshop";
import Journey from "@/components/Journey";
import Life from "@/components/Life";
import Contact from "@/components/Contact";
import { getPortfolioContent } from "@/lib/portfolio-store";

export const dynamic = "force-dynamic";

export default async function Page() {
  const content = await getPortfolioContent();

  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Capabilities />
        <Workshop projects={content.projects} />
        <Constellation projects={content.projects} />
        <Philosophy />
        <Journey />
        <Life />
        <Contact contact={content.contact} />
      </main>
    </>
  );
}
