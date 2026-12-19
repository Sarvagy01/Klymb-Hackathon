import { useState } from "react";
import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";

export default function DashboardLayout({
  navItems = [],
  title,
  subtitle,
  user,
  unreadCount = 0,
  onNotificationClick,
  rightSlot,
  sidebarFooter,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas text-main">
      <Sidebar
        navItems={navItems}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        footerSlot={sidebarFooter}
      />
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Navbar
          title={title}
          subtitle={subtitle}
          user={user}
          unreadCount={unreadCount}
          onNotificationClick={onNotificationClick}
          rightSlot={rightSlot}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
