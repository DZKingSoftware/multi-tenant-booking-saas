
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Pages
import HomePage from '@/pages/HomePage';
import BookingPage from '@/pages/BookingPage';
import StaffLoginPage from '@/pages/StaffLoginPage';
import StaffDashboard from '@/pages/StaffDashboard';
import StaffSchedule from '@/pages/StaffSchedule';

function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/book/:tenantId" element={<BookingPage />} />
        
        {/* Staff routes */}
        <Route path="/staff/login" element={<StaffLoginPage />} />
        <Route path="/staff/dashboard" element={<StaffDashboard />} />
        <Route path="/staff/schedule" element={<StaffSchedule />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
