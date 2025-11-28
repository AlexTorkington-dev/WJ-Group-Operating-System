import { ReactNode } from "react";
import { AppSidebar } from "@/components/app-sidebar";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen w-full">
      <AppSidebar />
      <main className="flex-1 p-6 bg-gray-50 min-h-screen overflow-auto">
        {children}
      </main>
    </div>
  );
}
