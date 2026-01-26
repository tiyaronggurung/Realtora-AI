import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { supabase } from "@/integrations/supabase/client";
import { useAdmin } from "@/hooks/use-admin";
import { Navigate } from "react-router-dom";
import { 
  ClipboardList, 
  ShieldAlert, 
  Loader2, 
  Search,
  UserPlus,
  UserMinus,
  Clock,
  Filter
} from "lucide-react";
import { format } from "date-fns";

interface AuditLog {
  id: string;
  admin_id: string;
  action: string;
  target_user_id: string | null;
  target_role: string | null;
  details: {
    target_display_name?: string;
  } | null;
  created_at: string;
  admin_profile?: {
    display_name: string | null;
  };
}

const ACTION_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  role_added: { 
    label: "Role Added", 
    icon: UserPlus, 
    color: "bg-primary/10 text-primary border-primary/20" 
  },
  role_removed: { 
    label: "Role Removed", 
    icon: UserMinus, 
    color: "bg-destructive/10 text-destructive border-destructive/20" 
  },
};

export default function AdminAuditLogs() {
  const { isAdmin, loading: adminLoading } = useAdmin();
  
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [adminProfiles, setAdminProfiles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");

  useEffect(() => {
    if (isAdmin) {
      fetchAuditLogs();
    }
  }, [isAdmin]);

  const fetchAuditLogs = async () => {
    try {
      // Fetch audit logs
      const { data: auditLogs, error } = await (supabase.from("audit_logs") as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) {
        console.error("Error fetching audit logs:", error);
        return;
      }

      setLogs(auditLogs || []);

      // Fetch admin profiles for display names
      if (auditLogs && auditLogs.length > 0) {
        const adminIds = [...new Set(auditLogs.map((log: AuditLog) => log.admin_id))] as string[];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", adminIds);

        if (profiles) {
          const profileMap: Record<string, string> = {};
          profiles.forEach((p) => {
            profileMap[p.user_id] = p.display_name || "Unknown Admin";
          });
          setAdminProfiles(profileMap);
        }
      }
    } catch (err) {
      console.error("Error in fetchAuditLogs:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter((log) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      (log.details?.target_display_name?.toLowerCase().includes(searchLower) ?? false) ||
      (log.target_role?.toLowerCase().includes(searchLower) ?? false) ||
      (adminProfiles[log.admin_id]?.toLowerCase().includes(searchLower) ?? false);
    
    const matchesAction = actionFilter === "all" || log.action === actionFilter;
    
    return matchesSearch && matchesAction;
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
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-primary">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Audit Logs</h1>
            <p className="text-muted-foreground">Track admin actions and role changes</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <ClipboardList className="w-4 h-4" />
                Total Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">{logs.length}</p>
            </CardContent>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                Roles Added
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">
                {logs.filter((l) => l.action === "role_added").length}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <UserMinus className="w-4 h-4" />
                Roles Removed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">
                {logs.filter((l) => l.action === "role_removed").length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Logs Table */}
        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <CardTitle>Activity Log</CardTitle>
                <CardDescription>Recent admin actions</CardDescription>
              </div>
              <div className="flex flex-col md:flex-row gap-2">
                <div className="relative w-full md:w-48">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Select value={actionFilter} onValueChange={setActionFilter}>
                    <SelectTrigger className="pl-9">
                      <SelectValue placeholder="Filter by action" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Actions</SelectItem>
                      <SelectItem value="role_added">Role Added</SelectItem>
                      <SelectItem value="role_removed">Role Removed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="relative w-full md:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search logs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                {searchQuery || actionFilter !== "all" 
                  ? "No logs found matching your filters" 
                  : "No audit logs yet"}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Action</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Target User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Timestamp</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.map((log) => {
                      const actionConfig = ACTION_CONFIG[log.action] || {
                        label: log.action,
                        icon: ClipboardList,
                        color: "bg-gray-500/10 text-gray-500 border-gray-500/20",
                      };
                      const IconComponent = actionConfig.icon;
                      
                      return (
                        <TableRow key={log.id}>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`${actionConfig.color} gap-1`}
                            >
                              <IconComponent className="w-3 h-3" />
                              {actionConfig.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <span className="font-medium text-foreground">
                              {adminProfiles[log.admin_id] || "Unknown Admin"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-foreground">
                              {log.details?.target_display_name || "Unknown User"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="capitalize">
                              {log.target_role || "N/A"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              {format(new Date(log.created_at), "MMM d, yyyy 'at' h:mm a")}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
