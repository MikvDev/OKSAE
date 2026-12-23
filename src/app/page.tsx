import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Projects from "@/components/sections/Projects";
import Services from "@/components/sections/Services";
import Process from "@/components/sections/Process";
import Contact from "@/components/sections/Contact";
import FallingLeaves from "@/components/ui/FallingLeaves";

export default function Home() {
  return (
    <>
      <Navbar />
      <FallingLeaves />
      <main id="conteudo" className="flex-1">
        <Hero />
        <About />
        <Projects />
        <Services />
        <Process />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
