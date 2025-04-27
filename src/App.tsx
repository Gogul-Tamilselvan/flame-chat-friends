import { Toaster } from "@/components/ui/toaster"; // Only keeping Toaster here
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Auth";
import Chat from "./pages/Chat";
import ProfileSetup from "./pages/ProfileSetup";
import AdminPanel from "./pages/AdminPanel";
import NotFound from "./pages/NotFound";
import UserProfile from "./pages/UserProfile";

// Create query client instance for react-query
const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster /> {/* Only using Toaster here */}
        <BrowserRouter>
          <Routes>
            {/* Route to the Index page */}
            <Route path="/" element={<Index />} />
            
            {/* Route to admin login page */}
            <Route path="/admin-login" element={<Index isAdmin={true} />} />
            
            {/* Profile setup page route */}
            <Route path="/profile-setup" element={<ProfileSetup />} />
            
            {/* Chat page route */}
            <Route path="/chat" element={<Chat />} />
            
            {/* Admin panel route */}
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/profile/:id" element={<UserProfile />} />
            
            {/* Fallback route for non-existent pages */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
