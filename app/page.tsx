import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { LandingPage } from "@/components/landing/landing-page";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <LandingPage />
      </main>
      <Footer />
    </>
  );
}
