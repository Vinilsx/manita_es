import { trpc } from "@/lib/trpc";
import { BarChart3, Calendar, Eye } from "lucide-react";
import { useState } from "react";
import AdminLayout from "../../components/AdminLayout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  open: { label: "Abierta", color: "bg-green-100 text-green-700" },
  closed: { label: "Cerrada", color: "bg-gray-100 text-gray-600" },
  cancelled: { label: "Cancelada", color: "bg-red-100 text-red-700" },
};

const URGENCY_LABELS: Record<string, string> = {
  high: "Urgente",
  medium: "Normal",
  low: "Sin prisa",
};

export default function AdminSolicitudes() {
  const { data: requests, isLoading } = trpc.admin.listRequests.useQuery();
  const [selected, setSelected] = useState<any | null>(null);

  return (
    <AdminLayout title="Solicitudes">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Solicitudes</h1>
        <p className="text-muted-foreground text-sm">Todas las solicitudes de servicio publicadas en la plataforma</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total", value: requests?.length ?? 0, color: "text-blue-500", bg: "bg-blue-50" },
          { label: "Abiertas", value: requests?.filter(r => r.status === "open").length ?? 0, color: "text-green-500", bg: "bg-green-50" },
          { label: "Cerradas", value: requests?.filter(r => r.status === "closed").length ?? 0, color: "text-gray-500", bg: "bg-gray-50" },
          { label: "Urgentes", value: requests?.filter(r => r.urgency === "high").length ?? 0, color: "text-red-500", bg: "bg-red-50" },
        ].map((s, i) => (
          <Card key={i} className="shadow-soft border-border/60">
            <CardContent className="p-4">
              <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${s.bg} ${s.color} mb-2`}>
                <BarChart3 className="h-4 w-4" />
              </div>
              <div className="text-xl font-bold">{isLoading ? "—" : s.value}</div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="shadow-soft border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Listado de solicitudes</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-16 rounded-lg bg-secondary animate-pulse" />)}
            </div>
          ) : !requests || requests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No hay solicitudes aún.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {requests.map(req => {
                const status = STATUS_LABELS[req.status ?? "open"];
                return (
                  <div key={req.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl bg-secondary/30 border border-border/60">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium truncate max-w-[300px]">{req.title}</span>
                        <Badge className={`text-[10px] border-0 ${status.color}`}>{status.label}</Badge>
                        {req.urgency && (
                          <Badge variant="outline" className="text-[10px]">{URGENCY_LABELS[req.urgency]}</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(req.createdAt).toLocaleDateString("es-ES")}
                        </div>
                        <span>ID #{req.id}</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs shrink-0"
                      onClick={() => setSelected(req)}
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Ver
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Solicitud #{selected?.id}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3 text-sm">
              <div className="p-3 rounded-lg bg-secondary/50 border border-border/60">
                <p className="font-semibold mb-1">{selected.title}</p>
                <p className="text-muted-foreground">{selected.description}</p>
              </div>
              {[
                { label: "Estado", value: STATUS_LABELS[selected.status ?? "open"]?.label },
                { label: "Urgencia", value: URGENCY_LABELS[selected.urgency ?? "medium"] },
                { label: "Fecha", value: new Date(selected.createdAt).toLocaleDateString("es-ES") },
                { label: "Contacto", value: selected.contactName },
                { label: "Email", value: selected.contactEmail },
                ...(selected.contactPhoneAlt ? [{ label: "Tel. alternativo", value: selected.contactPhoneAlt }] : []),
                ...(selected.contactPhone ? [{ label: "Teléfono", value: selected.contactPhone }] : []),
              ].map(item => (
                <div key={item.label} className="flex justify-between">
                  <span className="text-muted-foreground">{item.label}</span>
                  <span className="font-medium">{item.value}</span>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
