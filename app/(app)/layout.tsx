import Navbar from "@/components/Navbar";

// Shell for the signed-in app pages (Wardrobe, Stylist, Fitting Room, Saved).
// The landing page at app/page.tsx sits outside this group and renders the header itself.
// The plaid stripe and the StoreProvider are in app/layout.tsx.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-[1280px] px-5 pt-8 pb-12 sm:px-12">{children}</main>
    </>
  );
}
