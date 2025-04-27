import { useState, useEffect } from "react";
import { Navigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getActiveUsers, createChatRoom, getAllChatRooms } from "@/lib/chat-service";
import { UserProfile } from "@/contexts/AuthContext";
import { LogOut, Users, MessageSquare, PlusCircle } from "lucide-react";
import ProfileEditModal from "@/components/profile/ProfileEditModal";

interface ChatRoom {
  id: string;
  name: string;
  createdBy: string;
  createdAt: any;
  members: string[];
}

export default function AdminPanel() {
  const { currentUser, userProfile, logout, isAdmin } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [roomName, setRoomName] = useState("");
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [newRoomName, setNewRoomName] = useState("");
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Redirect if user is not logged in or not an admin
  if (!currentUser) {
    return <Navigate to="/admin-login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/chat" replace />;
  }

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const usersData = await getActiveUsers();
        setUsers(usersData);
      } catch (error) {
        console.error("Error fetching users:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
    // Set up a refresh interval
    const interval = setInterval(fetchUsers, 60000); // Refresh every minute
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const roomsData = await getAllChatRooms();
        setRooms(roomsData);
      } catch (error) {
        console.error("Error fetching rooms:", error);
      }
    };

    fetchRooms();
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const handleCreateRoom = async () => {
    if (!newRoomName || !currentUser) return;

    try {
      await createChatRoom(newRoomName, currentUser.uid);
      const updatedRooms = await getAllChatRooms();
      setRooms(updatedRooms);
      setNewRoomName("");
      setShowRoomModal(false);
    } catch (error) {
      console.error("Error creating room:", error);
    }
  };

  const handleAddUserToRoom = (roomId: string) => {
    // Logic to add a user to a chat room by roomId
    console.log(`Adding user to room: ${roomId}`);
  };

  const handleAddUsersToRoom = async () => {
    if (!selectedRoom || selectedUsers.length === 0) return;
    try {
      // Logic to add users to room would go here
      // Reset selection
      setSelectedUsers([]);
      setSelectedRoom(null);
    } catch (error) {
      console.error("Error adding users to room:", error);
    }
  };

  const navigateToRoom = (roomId: string) => {
    // Navigate to room chat
    window.location.href = `/chat?room=${roomId}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-r from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="container px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-primary">FlameChat Admin</h1>
            <Badge className="bg-secondary">Admin Panel</Badge>
          </div>
          
          <div className="flex items-center gap-3">
            <Link to="/chat" className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <MessageSquare className="h-4 w-4 mr-2" />
                Chat Rooms
              </Button>
            </Link>
            
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setShowProfileModal(true)}
            >
              <Avatar className="h-8 w-8 border-2 border-primary">
                <AvatarImage src={userProfile?.photoURL || ""} />
                <AvatarFallback>
                  {userProfile?.username?.charAt(0).toUpperCase() || "A"}
                </AvatarFallback>
              </Avatar>
              <span className="font-medium ml-2">
                {userProfile?.username}
              </span>
            </Button>
            
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" /> Logout
            </Button>
          </div>
        </div>
      </header>
      
      {/* Main content */}
      <div className="container py-6 space-y-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Total Users</CardTitle>
              <CardDescription>Active users count</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <Users className="h-5 w-5 text-muted-foreground mr-2" />
                <span className="text-2xl font-bold">{users.length}</span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Admin Users</CardTitle>
              <CardDescription>Administrators count</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <Users className="h-5 w-5 text-muted-foreground mr-2" />
                <span className="text-2xl font-bold">
                  {users.filter(user => user.isAdmin).length}
                </span>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Message Cleanup</CardTitle>
              <CardDescription>Auto deletion status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <MessageSquare className="h-5 w-5 text-green-500 mr-2" />
                <span className="text-sm font-medium">Active (1 hour TTL)</span>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="flex justify-between">
          <Button
            variant="default"
            className="w-full sm:w-48"
            onClick={() => setShowRoomModal(true)}
          >
            <PlusCircle className="h-5 w-5 mr-2" /> Create Chat Room
          </Button>
          
          {/* Option to Add Users to a Room */}
          <Button
            variant="outline"
            className="w-full sm:w-48"
            onClick={() => alert("Adding users to a room (functionality not implemented yet).")}
          >
            Add Users to Room
          </Button>
        </div>
        
        {showRoomModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-white p-6 rounded-lg w-96">
              <h2 className="text-xl font-semibold mb-4">Create Chat Room</h2>
              <input
                type="text"
                placeholder="Room Name"
                className="w-full px-4 py-2 border border-gray-300 rounded mb-4"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
              />
              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setShowRoomModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateRoom}>Create Room</Button>
              </div>
            </div>
          </div>
        )}
        
        {/* Tab Content */}
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="rooms">Chat Rooms</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="p-0 pt-4">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>
                  View and manage all registered users
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-4">Loading users...</div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>User</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Age</TableHead>
                          <TableHead>Gender</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {users.map((user) => (
                          <TableRow key={user.uid}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={user.photoURL || ""} />
                                  <AvatarFallback>
                                    {user.username?.charAt(0).toUpperCase() || "U"}
                                  </AvatarFallback>
                                </Avatar>
                                <span>{user.username}</span>
                              </div>
                            </TableCell>
                            <TableCell>{user.email}</TableCell>
                            <TableCell>{user.age || "-"}</TableCell>
                            <TableCell>
                              {user.gender ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1) : "-"}
                            </TableCell>
                            <TableCell>
                              {user.isAdmin ? (
                                <Badge className="bg-secondary">Admin</Badge>
                              ) : (
                                <Badge variant="outline">User</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                        
                        {users.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center py-4">
                              No users found
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rooms">
            <Card>
              <CardHeader>
                <CardTitle>Chat Rooms</CardTitle>
                <CardDescription>Manage chat rooms and their members</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between mb-4">
                  <Button
                    variant="default"
                    onClick={() => setShowRoomModal(true)}
                  >
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create Room
                  </Button>
                </div>

                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Room Name</TableHead>
                        <TableHead>Members</TableHead>
                        <TableHead>Created By</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rooms.map((room) => (
                        <TableRow key={room.id}>
                          <TableCell>{room.name}</TableCell>
                          <TableCell>{room.members.length} members</TableCell>
                          <TableCell>{room.createdBy}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => navigateToRoom(room.id)}
                              >
                                <MessageSquare className="h-4 w-4 mr-2" />
                                Join
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedRoom(room)}
                              >
                                <Users className="h-4 w-4 mr-2" />
                                Add Members
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {rooms.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-4">
                            No rooms found
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add members modal */}
        {selectedRoom && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-white p-6 rounded-lg w-96">
              <h2 className="text-xl font-semibold mb-4">Add Members to {selectedRoom.name}</h2>
              <div className="max-h-60 overflow-y-auto mb-4">
                {users.map((user) => (
                  <div key={user.uid} className="flex items-center gap-2 p-2">
                    <input
                      type="checkbox"
                      checked={selectedUsers.includes(user.uid)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedUsers([...selectedUsers, user.uid]);
                        } else {
                          setSelectedUsers(selectedUsers.filter(id => id !== user.uid));
                        }
                      }}
                    />
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.photoURL || ""} />
                      <AvatarFallback>
                        {user.username?.charAt(0).toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <span>{user.username}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between">
                <Button variant="outline" onClick={() => {
                  setSelectedRoom(null);
                  setSelectedUsers([]);
                }}>
                  Cancel
                </Button>
                <Button onClick={handleAddUsersToRoom}>Add Selected Users</Button>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Profile Edit Modal */}
      <ProfileEditModal 
        isOpen={showProfileModal} 
        onClose={() => setShowProfileModal(false)} 
      />
    </div>
  );
}
