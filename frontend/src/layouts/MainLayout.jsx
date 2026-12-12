import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";
import { useHealth } from "../context/HealthContext";

export function MainLayout({ apiStatus, children }) {
  const { status } = useHealth();

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#101828]">
      <Navbar apiStatus={apiStatus || status} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}
