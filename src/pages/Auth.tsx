
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LoginForm from "@/components/auth/LoginForm";
import SignupForm from "@/components/auth/SignupForm";

export default function Auth({ isAdmin = false }) {
  const [activeTab, setActiveTab] = useState<string>("login");
  const { currentUser, userProfile, isAdmin: userIsAdmin } = useAuth();

  if (currentUser) {
    // If this is the admin page but user is not an admin, redirect to main chat
    if (isAdmin && !userIsAdmin) {
      return <Navigate to="/chat" replace />;
    }
    
    // If user has a profile, go to appropriate destination
    if (userProfile) {
      if (isAdmin && userIsAdmin) {
        return <Navigate to="/admin" replace />;
      }
      return <Navigate to="/chat" replace />;
    }
    
    // If user has logged in but no profile yet, redirect to profile setup
    return <Navigate to="/profile-setup" replace />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-gray-50 to-gray-100 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary">
            {isAdmin ? "FlameChat Admin" : "FlameChat"}
          </h1>
          <p className="text-muted-foreground">
            {isAdmin 
              ? "Admin Portal" 
              : "Connect with your friends in real-time"
            }
          </p>
        </div>
        
        {isAdmin ? (
          <LoginForm isAdmin={true} />
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-2 mb-4">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="signup">Sign up</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <LoginForm />
            </TabsContent>
            <TabsContent value="signup">
              <SignupForm />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}
