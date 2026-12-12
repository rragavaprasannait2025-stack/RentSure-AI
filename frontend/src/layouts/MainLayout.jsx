import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";

export function MainLayout({ apiStatus, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#101828]">
      <Navbar apiStatus={apiStatus} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}
