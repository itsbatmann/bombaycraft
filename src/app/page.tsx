import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { Hero } from "@/components/Hero";
import { PageMotion } from "@/components/PageMotion";
import { Projects } from "@/components/Projects";
import { Services } from "@/components/Services";
import { Showcase } from "@/components/Showcase";
import { Split } from "@/components/Split";

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <Showcase />
      <Split />
      <Services />
      <Projects />
      <Contact />
      <PageMotion />
    </>
  );
}
