import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Navbar from './ui/topbar/Navbar';
import AbbreviationsModal from './ui/AbbreviationsModal';
import { useDate } from '../context/DateContext';

export default function Layout({ children }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isAbbrModalOpen, setIsAbbrModalOpen] = useState(false);
  const { selectedDate, setSelectedDate } = useDate();

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const toggleAbbrModal = () => setIsAbbrModalOpen(!isAbbrModalOpen);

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
          onOpenAbbreviations={toggleAbbrModal}
        />
        
        <AbbreviationsModal 
          isOpen={isAbbrModalOpen} 
          onClose={() => setIsAbbrModalOpen(false)} 
        />
        
        {/* Scrollable Content Canvas */}
        <main 
          className="flex-1 overflow-y-auto bg-transparent p-6 md:p-8" 
          style={{ height: 'calc(100vh - var(--navbar-height))', marginTop: 'var(--navbar-height)' }}
        >
          <div className="max-w-[1200px] mx-auto h-full space-y-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
