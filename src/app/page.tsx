import { About } from "@/components/About";
import { Approach } from "@/components/Approach";
import { Archive } from "@/components/Archive";
import { Contact } from "@/components/Contact";
import { Hero } from "@/components/Hero";
import { PageMotion } from "@/components/PageMotion";
import { Services } from "@/components/Services";
import { Showcase } from "@/components/Showcase";
import { Statement } from "@/components/Statement";
import { WordRun } from "@/components/WordRun";

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Showcase />
      <WordRun />
      <Archive />
      <Services />
      <Approach />
      <Statement />
      <Contact />
      <PageMotion />
    </>
  );
}
