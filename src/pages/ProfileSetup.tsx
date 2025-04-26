
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import ProfileForm from "@/components/auth/ProfileForm";

export default function ProfileSetup() {
  const { currentUser, userProfile, isAdmin } = useAuth();

  // If no user is logged in, redirect to auth page
  if (!currentUser) {
    return <Navigate to="/" replace />;
  }

  // If user has a profile, redirect to appropriate page
  if (userProfile?.username) {
    if (isAdmin) {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/chat" replace />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-gray-50 to-gray-100 p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-primary">Complete Your Profile</h1>
          <p className="text-muted-foreground">
            Add some information about yourself before joining the chat
          </p>
        </div>
        
        <ProfileForm />
      </div>
    </div>
  );
}
