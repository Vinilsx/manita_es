import { trpc } from "@/lib/trpc";
import { Loader2, Search, Shield, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import AdminLayout from "../../components/AdminLayout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  admin: { label: "Admin", color: "bg-red-100 text-red-700" },
  provider: { label: "Profesional", color: "bg-blue-100 text-blue-700" },
  user: { label: "Cliente", color: "bg-gray-100 text-gray-600" },
};

export default function AdminUsuarios() {
  const utils = trpc.useUtils();
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const { data: users, isLoading } = trpc.admin.listUsers.useQuery();

  const updateRole = trpc.admin.updateUserRole.useMutation({
    onSuccess: () => {
      toast.success("Rol actualizado correctamente.");
      utils.admin.listUsers.invalidate();
      setUpdatingId(null);
    },
    onError: (err) => { toast.error(err.message); setUpdatingId(null); },
  });

  const addTokens = trpc.admin.addTokensToUser.useMutation({
    onSuccess: () => {
      toast.success("Tokens añadidos correctamente.");
    },
    onError: (err) => toast.error(err.message),
  });

  const filtered = users?.filter(u =>
    !search ||
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout title="Usuarios">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Usuarios</h1>
        <p className="text-muted-foreground text-sm">Gestiona los usuarios registrados en la plataforma</p>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar por nombre o email..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      <Card className="shadow-soft border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {filtered?.length ?? 0} usuario(s)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-16 rounded-lg bg-secondary animate-pulse" />)}
            </div>
          ) : !filtered || filtered.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <User className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No se encontraron usuarios.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map(u => {
                const roleInfo = ROLE_LABELS[u.role ?? "user"];
                return (
                  <div key={u.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl bg-secondary/30 border border-border/60">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold shrink-0">
                        {u.name?.charAt(0)?.toUpperCase() ?? "U"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{u.name ?? "Sin nombre"}</p>
                        <p className="text-xs text-muted-foreground truncate">{u.email ?? u.openId}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={`text-xs border-0 ${roleInfo.color}`}>{roleInfo.label}</Badge>

                      {/* Role selector */}
                      <Select
                        value={u.role ?? "user"}
                        onValueChange={(newRole) => {
                          setUpdatingId(u.id);
                          updateRole.mutate({ userId: u.id, role: newRole as any });
                        }}
                        disabled={updatingId === u.id}
                      >
                        <SelectTrigger className="h-7 text-xs w-32">
                          {updatingId === u.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <SelectValue />}
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="user">Cliente</SelectItem>
                          <SelectItem value="provider">Profesional</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>

                      {/* Add tokens button (for providers) */}
                      {u.role === "provider" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => addTokens.mutate({ userId: u.id, amount: 10, reason: "Tokens de bienvenida (admin)" })}
                          disabled={addTokens.isPending}
                        >
                          <Shield className="h-3 w-3 mr-1" />
                          +10 tokens
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
