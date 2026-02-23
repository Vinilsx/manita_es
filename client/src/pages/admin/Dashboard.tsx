import { trpc } from "@/lib/trpc";
import { BarChart3, Coins, Tag, TrendingUp, Users } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";

export default function AdminDashboard() {
  const { data: stats, isLoading } = trpc.admin.stats.useQuery();

  const STAT_CARDS = [
    { label: "Usuarios totales", value: stats?.totalUsers ?? 0, icon: <Users className="h-5 w-5" />, color: "text-blue-500", bg: "bg-blue-50" },
    { label: "Profesionales", value: stats?.totalProviders ?? 0, icon: <TrendingUp className="h-5 w-5" />, color: "text-green-500", bg: "bg-green-50" },
    { label: "Solicitudes", value: stats?.totalRequests ?? 0, icon: <BarChart3 className="h-5 w-5" />, color: "text-purple-500", bg: "bg-purple-50" },
    { label: "Leads desbloqueados", value: stats?.totalUnlocks ?? 0, icon: <Coins className="h-5 w-5" />, color: "text-orange-500", bg: "bg-orange-50" },
    { label: "Tokens en circulación", value: stats?.totalTokensInCirculation ?? 0, icon: <Coins className="h-5 w-5" />, color: "text-yellow-500", bg: "bg-yellow-50" },
    { label: "Categorías activas", value: stats?.totalCategories ?? 0, icon: <Tag className="h-5 w-5" />, color: "text-teal-500", bg: "bg-teal-50" },
  ];

  return (
    <AdminLayout title="Panel de administración">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          Panel de administración
        </h1>
        <p className="text-muted-foreground text-sm">Resumen general de la plataforma Manita</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {STAT_CARDS.map((stat, i) => (
          <Card key={i} className="shadow-soft border-border/60">
            <CardContent className="p-5">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bg} ${stat.color} mb-3`}>
                {stat.icon}
              </div>
              <div className="text-2xl font-bold mb-0.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                {isLoading ? "—" : stat.value.toLocaleString("es-ES")}
              </div>
              <div className="text-xs text-muted-foreground">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-soft border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Solicitudes recientes</CardTitle>
          </CardHeader>
          <CardContent>
            {!stats?.recentRequests || stats.recentRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Sin solicitudes recientes</p>
            ) : (
              <div className="space-y-3">
                {stats.recentRequests.map((req: any) => (
                  <div key={req.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/40 border border-border/60">
                    <div>
                      <p className="text-sm font-medium truncate max-w-[200px]">{req.title}</p>
                      <p className="text-xs text-muted-foreground">{new Date(req.createdAt).toLocaleDateString("es-ES")}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${req.status === "open" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                      {req.status === "open" ? "Abierta" : req.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Nuevos usuarios</CardTitle>
          </CardHeader>
          <CardContent>
            {!stats?.recentUsers || stats.recentUsers.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Sin usuarios recientes</p>
            ) : (
              <div className="space-y-3">
                {stats.recentUsers.map((u: any) => (
                  <div key={u.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/40 border border-border/60">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold shrink-0">
                      {u.name?.charAt(0)?.toUpperCase() ?? "U"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{u.name ?? "Sin nombre"}</p>
                      <p className="text-xs text-muted-foreground truncate">{u.email ?? u.openId}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full shrink-0 ${u.role === "admin" ? "bg-red-100 text-red-700" : u.role === "provider" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"}`}>
                      {u.role === "admin" ? "Admin" : u.role === "provider" ? "Pro" : "Cliente"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
