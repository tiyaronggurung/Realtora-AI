import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAdmin } from "@/hooks/use-admin";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";
import { 
  Users, 
  Shield, 
  ShieldCheck, 
  ShieldAlert, 
  Loader2, 
  Search,
  UserPlus,
  Trash2,
  Crown
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

interface UserWithRoles {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  roles: string[];
}

type AppRole = "admin" | "moderator" | "user";

const ROLE_CONFIG: Record<AppRole, { label: string; icon: React.ElementType; color: string }> = {
  admin: { label: "Admin", icon: Crown, color: "bg-destructive/10 text-destructive border-destructive/20" },
  moderator: { label: "Moderator", icon: ShieldCheck, color: "bg-accent/10 text-accent border-accent/20" },
  user: { label: "User", icon: Shield, color: "bg-primary/10 text-primary border-primary/20" },
};

export default function AdminUsers() {
  const { isAdmin, loading: adminLoading } = useAdmin();
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  
  const [users, setUsers] = useState<UserWithRoles[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserWithRoles | null>(null);
  const [selectedRole, setSelectedRole] = useState<AppRole>("user");
  const [showAddRoleDialog, setShowAddRoleDialog] = useState(false);
  const [showRemoveRoleDialog, setShowRemoveRoleDialog] = useState(false);
  const [roleToRemove, setRoleToRemove] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
    }
  }, [isAdmin]);

  const fetchUsers = async () => {
    try {
      // Fetch all profiles (admin policy allows this)
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("user_id, display_name, avatar_url, created_at")
        .order("created_at", { ascending: false });

      if (profilesError) {
        console.error("Error fetching profiles:", profilesError);
        return;
      }

      // Fetch all roles
      const { data: roles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id, role");

      if (rolesError) {
        console.error("Error fetching roles:", rolesError);
      }

      // Combine profiles with roles
      const usersWithRoles: UserWithRoles[] = (profiles || []).map((profile) => ({
        user_id: profile.user_id,
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        created_at: profile.created_at,
        roles: (roles || [])
          .filter((r) => r.user_id === profile.user_id)
          .map((r) => r.role),
      }));

      setUsers(usersWithRoles);
    } catch (err) {
      console.error("Error in fetchUsers:", err);
    } finally {
      setLoading(false);
    }
  };

  const logAuditAction = async (
    action: string,
    targetUserId: string,
    targetRole: string,
    details: Record<string, unknown> = {}
  ) => {
    if (!currentUser) return;
    
    try {
      // Use type assertion since the table was just created and types may not be regenerated yet
      await (supabase.from("audit_logs") as any).insert({
        admin_id: currentUser.id,
        action,
        target_user_id: targetUserId,
        target_role: targetRole,
        details,
      });
    } catch (err) {
      console.error("Error logging audit action:", err);
    }
  };

  const handleAddRole = async () => {
    if (!selectedUser || !selectedRole || !currentUser) return;
    
    setProcessing(true);
    try {
      const { error } = await supabase.from("user_roles").insert({
        user_id: selectedUser.user_id,
        role: selectedRole,
      });

      if (error) {
        if (error.code === "23505") {
          toast({
            title: "Role already exists",
            description: `${selectedUser.display_name || "User"} already has the ${selectedRole} role.`,
            variant: "destructive",
          });
        } else {
          console.error("Error adding role:", error);
          toast({
            title: "Error",
            description: "Failed to add role. Please try again.",
            variant: "destructive",
          });
        }
      } else {
        // Log the audit action
        await logAuditAction("role_added", selectedUser.user_id, selectedRole, {
          target_display_name: selectedUser.display_name,
        });
        
        toast({
          title: "Role added",
          description: `Successfully added ${selectedRole} role to ${selectedUser.display_name || "user"}.`,
        });
        fetchUsers();
      }
    } catch (err) {
      console.error("Error in handleAddRole:", err);
    } finally {
      setProcessing(false);
      setShowAddRoleDialog(false);
      setSelectedUser(null);
    }
  };

  const handleRemoveRole = async () => {
    if (!selectedUser || !roleToRemove) return;
    
    // Prevent removing your own admin role
    if (selectedUser.user_id === currentUser?.id && roleToRemove === "admin") {
      toast({
        title: "Cannot remove own admin role",
        description: "You cannot remove your own admin role.",
        variant: "destructive",
      });
      setShowRemoveRoleDialog(false);
      return;
    }
    
    setProcessing(true);
    try {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", selectedUser.user_id)
        .eq("role", roleToRemove as "admin" | "moderator" | "user");

      if (error) {
        console.error("Error removing role:", error);
        toast({
          title: "Error",
          description: "Failed to remove role. Please try again.",
          variant: "destructive",
        });
      } else {
        // Log the audit action
        await logAuditAction("role_removed", selectedUser.user_id, roleToRemove, {
          target_display_name: selectedUser.display_name,
        });
        
        toast({
          title: "Role removed",
          description: `Successfully removed ${roleToRemove} role from ${selectedUser.display_name || "user"}.`,
        });
        fetchUsers();
      }
    } catch (err) {
      console.error("Error in handleRemoveRole:", err);
    } finally {
      setProcessing(false);
      setShowRemoveRoleDialog(false);
      setSelectedUser(null);
      setRoleToRemove(null);
    }
  };

  const filteredUsers = users.filter((user) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      (user.display_name?.toLowerCase().includes(searchLower) ?? false) ||
      user.user_id.toLowerCase().includes(searchLower) ||
      user.roles.some((role) => role.toLowerCase().includes(searchLower))
    );
  });

  if (adminLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-primary">
              <ShieldAlert className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">User Management</h1>
              <p className="text-muted-foreground">Manage user roles and permissions</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Users className="w-4 h-4" />
                Total Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">{users.length}</p>
            </CardContent>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Crown className="w-4 h-4" />
                Admins
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">
                {users.filter((u) => u.roles.includes("admin")).length}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                Moderators
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">
                {users.filter((u) => u.roles.includes("moderator")).length}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Regular Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">
                {users.filter((u) => u.roles.length === 0).length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Users Table */}
        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <CardTitle>Users</CardTitle>
                <CardDescription>View and manage user roles</CardDescription>
              </div>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                {searchQuery ? "No users found matching your search" : "No users found"}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Roles</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user.user_id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {user.avatar_url ? (
                              <img
                                src={user.avatar_url}
                                alt=""
                                className="w-8 h-8 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center text-white text-sm font-semibold">
                                {user.display_name?.[0]?.toUpperCase() || "U"}
                              </div>
                            )}
                            <div>
                              <p className="font-medium text-foreground">
                                {user.display_name || "Unknown User"}
                              </p>
                              <p className="text-xs text-muted-foreground truncate max-w-[150px]">
                                {user.user_id}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {user.roles.length === 0 ? (
                              <span className="text-sm text-muted-foreground">No roles</span>
                            ) : (
                              user.roles.map((role) => {
                                const config = ROLE_CONFIG[role as AppRole];
                                if (!config) return null;
                                const IconComponent = config.icon;
                                return (
                                  <Badge
                                    key={role}
                                    variant="outline"
                                    className={`${config.color} gap-1`}
                                  >
                                    <IconComponent className="w-3 h-3" />
                                    {config.label}
                                    <button
                                      onClick={() => {
                                        setSelectedUser(user);
                                        setRoleToRemove(role);
                                        setShowRemoveRoleDialog(true);
                                      }}
                                      className="ml-1 hover:text-destructive transition-colors"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </Badge>
                                );
                              })
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {format(new Date(user.created_at), "MMM d, yyyy")}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedUser(user);
                              setShowAddRoleDialog(true);
                            }}
                            className="gap-1"
                          >
                            <UserPlus className="w-4 h-4" />
                            Add Role
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Role Dialog */}
      <AlertDialog open={showAddRoleDialog} onOpenChange={setShowAddRoleDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Add Role</AlertDialogTitle>
            <AlertDialogDescription>
              Add a new role to {selectedUser?.display_name || "this user"}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Select
              value={selectedRole}
              onValueChange={(value) => setSelectedRole(value as AppRole)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-destructive" />
                    Admin - Full system access
                  </div>
                </SelectItem>
                <SelectItem value="moderator">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-accent" />
                    Moderator - Content moderation
                  </div>
                </SelectItem>
                <SelectItem value="user">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-primary" />
                    User - Standard access
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleAddRole} disabled={processing}>
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                "Add Role"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove Role Dialog */}
      <AlertDialog open={showRemoveRoleDialog} onOpenChange={setShowRemoveRoleDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Role</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove the <strong>{roleToRemove}</strong> role from{" "}
              <strong>{selectedUser?.display_name || "this user"}</strong>? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveRole}
              disabled={processing}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Removing...
                </>
              ) : (
                "Remove Role"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
