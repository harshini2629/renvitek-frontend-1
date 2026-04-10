import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Navbar from './ui/topbar/Navbar';
import { useDate } from '../context/DateContext';

export default function Layout({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { selectedDate, setSelectedDate } = useDate();

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  return (
    <div className="flex bg-transparent text-[var(--color-text-primary)] min-h-screen overflow-hidden">
      {/* Sidebar - Fixed to the left */}
      <Sidebar 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col transition-all duration-300 h-screen ${isSidebarOpen ? 'ml-64' : 'ml-0'}`}>
        {/* Navbar (formerly Topbar) - Fixed at top of main area */}
        <Navbar 
          onToggleSidebar={toggleSidebar}
          isSidebarOpen={isSidebarOpen}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          onOpenAbbreviations={() => {}} // Can be linked to global state if needed
        />
        
        {/* Scrollable Content Canvas */}
        <main className="flex-1 overflow-y-auto bg-transparent p-4 md:p-8">
          <div className="max-w-[1600px] h-full space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
