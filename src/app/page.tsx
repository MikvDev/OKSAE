import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Projects from "@/components/sections/Projects";
import Services from "@/components/sections/Services";
import ProcessGrowth from "@/components/sections/ProcessGrowth";
import Contact from "@/components/sections/Contact";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="conteudo" className="flex-1">
        <Hero />
        <About />
        <Projects />
        <Services />
        <ProcessGrowth />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
