import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Bell, CheckCheck } from "lucide-react";
import { Link } from "wouter";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";

export default function Notificaciones() {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const { data: notifications, isLoading } = trpc.notifications.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const markAllRead = trpc.notifications.markAllRead.useMutation({
    onSuccess: () => utils.notifications.list.invalidate(),
  });

  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => utils.notifications.list.invalidate(),
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Bell className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Acceso restringido</h2>
            <p className="text-muted-foreground mb-6">Inicia sesión para ver tus notificaciones.</p>
            <Button asChild className="shadow-brand">
              <a href={getLoginUrl()}>Iniciar sesión</a>
            </Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const unreadCount = notifications?.filter(n => !n.isRead).length ?? 0;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1 py-8 md:py-12">
        <div className="container max-w-2xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                Notificaciones
              </h1>
              {unreadCount > 0 && (
                <Badge className="bg-primary/10 text-primary border-0 text-xs">
                  {unreadCount} sin leer
                </Badge>
              )}
            </div>
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="text-xs"
              >
                <CheckCheck className="h-3.5 w-3.5 mr-1.5" />
                Marcar todas como leídas
              </Button>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 rounded-2xl bg-secondary animate-pulse" />
              ))}
            </div>
          ) : !notifications || notifications.length === 0 ? (
            <Card className="shadow-soft border-border/60">
              <CardContent className="py-16 text-center">
                <Bell className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Sin notificaciones</h3>
                <p className="text-muted-foreground text-sm">
                  Aquí aparecerán las notificaciones sobre nuevos leads y actividad de tu cuenta.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {notifications.map(notif => (
                <div
                  key={notif.id}
                  className={`flex gap-4 p-4 rounded-2xl border cursor-pointer transition-colors ${!notif.isRead ? "bg-primary/5 border-primary/20 hover:bg-primary/8" : "bg-background border-border/60 hover:bg-secondary/40"}`}
                  onClick={() => !notif.isRead && markRead.mutate({ id: notif.id })}
                >
                  <div className={`h-2.5 w-2.5 rounded-full mt-1.5 shrink-0 ${!notif.isRead ? "bg-primary" : "bg-muted-foreground/20"}`} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${!notif.isRead ? "" : "text-muted-foreground"}`}>{notif.title}</p>
                    {notif.body && (
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{notif.body}</p>
                    )}
                    <p className="text-[10px] text-muted-foreground mt-2">
                      {new Date(notif.createdAt).toLocaleDateString("es-ES", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
