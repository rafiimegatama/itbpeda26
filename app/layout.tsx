import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { Sidebar } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";

export const metadata: Metadata = {
  title: "IT Business Partner Workspace",
  description: "Enterprise Project Intelligence Platform",
};

// The shell reads live data (pending-approvals badge), so render dynamically.
export const dynamic = "force-dynamic";

const themeScript = `try{if(localStorage.getItem('eda-theme')==='light')document.documentElement.setAttribute('data-theme','light')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="bg-[var(--background)] text-[var(--foreground)] antialiased">
        <AppShell sidebar={<Sidebar />} topbar={<Topbar />}>{children}</AppShell>
      </body>
    </html>
  );
}
