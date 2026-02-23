import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { ArrowRight, Bell, Coins, Search, TrendingUp, Unlock } from "lucide-react";
import { Link } from "wouter";
import ProLayout from "../../components/ProLayout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";

export default function ProDashboard() {
  const { user } = useAuth();

  const { data: tokenData } = trpc.tokens.balance.useQuery();
  const { data: leads } = trpc.leads.list.useQuery({ page: 0 });
  const { data: unlockedList } = trpc.leads.unlockedList.useQuery();
  const { data: notifications } = trpc.notifications.list.useQuery();

  const unreadNotifications = notifications?.filter(n => !n.isRead).length ?? 0;
  const availableLeads = leads?.filter(l => !l.isUnlocked).length ?? 0;

  const STATS = [
    { label: "Tokens disponibles", value: tokenData?.balance ?? 0, icon: <Coins className="h-5 w-5" />, color: "text-orange-500", bg: "bg-orange-50", href: "/pro/tokens" },
    { label: "Leads disponibles", value: availableLeads, icon: <Search className="h-5 w-5" />, color: "text-blue-500", bg: "bg-blue-50", href: "/pro/leads" },
    { label: "Leads desbloqueados", value: unlockedList?.length ?? 0, icon: <Unlock className="h-5 w-5" />, color: "text-green-500", bg: "bg-green-50", href: "/pro/leads" },
    { label: "Notificaciones", value: unreadNotifications, icon: <Bell className="h-5 w-5" />, color: "text-purple-500", bg: "bg-purple-50", href: "/notificaciones" },
  ];

  return (
    <ProLayout title="Dashboard">
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
          ¡Hola, {user?.name?.split(" ")[0] ?? "profesional"}! 👋
        </h1>
        <p className="text-muted-foreground">Aquí tienes un resumen de tu actividad en Manita.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {STATS.map((stat, i) => (
          <Link key={i} href={stat.href}>
            <Card className="shadow-soft border-border/60 cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.bg} ${stat.color} mb-3`}>
                  {stat.icon}
                </div>
                <div className="text-2xl font-bold mb-0.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  {stat.value}
                </div>
                <div className="text-xs text-muted-foreground">{stat.label}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Recent leads */}
        <Card className="shadow-soft border-border/60">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Leads recientes</CardTitle>
              <Button variant="ghost" size="sm" asChild className="text-primary text-xs">
                <Link href="/pro/leads">Ver todos <ArrowRight className="ml-1 h-3 w-3" /></Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!leads || leads.length === 0 ? (
              <div className="text-center py-6">
                <Search className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No hay leads disponibles aún.</p>
                <p className="text-xs text-muted-foreground mt-1">Configura tus categorías y ciudades en tu perfil.</p>
                <Button size="sm" variant="outline" asChild className="mt-3">
                  <Link href="/pro/perfil">Configurar perfil</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {leads.slice(0, 4).map(lead => (
                  <div key={lead.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/40 border border-border/60">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{lead.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Badge variant="outline" className="text-[10px]">
                          {lead.urgency === "high" ? "Urgente" : lead.urgency === "low" ? "Sin prisa" : "Normal"}
                        </Badge>
                        {lead.isUnlocked && <Badge className="text-[10px] bg-green-100 text-green-700 border-0">Desbloqueado</Badge>}
                      </div>
                    </div>
                    {!lead.isUnlocked && (
                      <Badge variant="outline" className="text-[10px] text-primary border-primary/30 shrink-0 ml-2">
                        {lead.unlockCost} tokens
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="shadow-soft border-border/60">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Notificaciones</CardTitle>
              <Button variant="ghost" size="sm" asChild className="text-primary text-xs">
                <Link href="/notificaciones">Ver todas <ArrowRight className="ml-1 h-3 w-3" /></Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!notifications || notifications.length === 0 ? (
              <div className="text-center py-6">
                <Bell className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Sin notificaciones.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {notifications.slice(0, 4).map(notif => (
                  <div key={notif.id} className={`flex gap-3 p-3 rounded-lg border ${!notif.isRead ? "bg-primary/5 border-primary/20" : "bg-secondary/40 border-border/60"}`}>
                    <div className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${!notif.isRead ? "bg-primary" : "bg-muted-foreground/30"}`} />
                    <div>
                      <p className="text-sm font-medium">{notif.title}</p>
                      {notif.body && <p className="text-xs text-muted-foreground mt-0.5">{notif.body}</p>}
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {new Date(notif.createdAt).toLocaleDateString("es-ES")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Token CTA if low */}
      {(tokenData?.balance ?? 0) < 3 && (
        <Card className="shadow-soft border-primary/20 bg-primary/5">
          <CardContent className="p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-sm">Tokens bajos</p>
                <p className="text-xs text-muted-foreground">Necesitas al menos 3 tokens para desbloquear un lead.</p>
              </div>
            </div>
            <Button size="sm" asChild className="shadow-brand shrink-0">
              <Link href="/pro/tokens">Comprar tokens</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </ProLayout>
  );
}
