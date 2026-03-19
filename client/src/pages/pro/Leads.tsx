import { trpc } from "@/lib/trpc";
import { AlertCircle, Calendar, Coins, Lock, Loader2, MapPin, Search, Unlock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ProLayout from "../../components/ProLayout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";

type LeadItem = {
  id: number;
  title: string;
  categoryId: number;
  subcategoryId: number;
  cityId: number;
  urgency: "low" | "medium" | "high" | null;
  status: string;
  createdAt: Date;
  isUnlocked: boolean;
  unlockCost: number;
};

const URGENCY_LABELS: Record<string, { label: string; color: string }> = {
  high: { label: "Urgente", color: "bg-red-100 text-red-700" },
  medium: { label: "Normal", color: "bg-blue-100 text-blue-700" },
  low: { label: "Sin prisa", color: "bg-gray-100 text-gray-700" },
};

export default function ProLeads() {
  const utils = trpc.useUtils();
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);
  const [unlockedDetails, setUnlockedDetails] = useState<Record<number, any>>({});

  const { data: tokenData } = trpc.tokens.balance.useQuery();
  const { data: leads, isLoading } = trpc.leads.list.useQuery({ page: 0 });

  const unlockMutation = trpc.leads.unlock.useMutation({
    onSuccess: async () => {
      toast.success("¡Lead desbloqueado! Ya puedes ver los datos de contacto.");
      await utils.leads.list.invalidate();
      await utils.tokens.balance.invalidate();

      // Fetch full details
      if (selectedLead) {
        const details = await utils.leads.getUnlocked.fetch({ requestId: selectedLead.id });
        setUnlockedDetails(prev => ({ ...prev, [selectedLead.id]: details }));
      }
      setSelectedLead(null);
    },
    onError: (err) => {
      toast.error(err.message);
      setSelectedLead(null);
    },
  });

  const handleUnlock = () => {
    if (!selectedLead) return;
    unlockMutation.mutate({ requestId: selectedLead.id });
  };

  const handleViewDetails = async (lead: LeadItem) => {
    if (unlockedDetails[lead.id]) return; // already fetched
    try {
      const details = await utils.leads.getUnlocked.fetch({ requestId: lead.id });
      setUnlockedDetails(prev => ({ ...prev, [lead.id]: details }));
    } catch {
      // ignore
    }
  };

  return (
    <ProLayout title="Leads disponibles">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Leads disponibles</h1>
          <p className="text-muted-foreground text-sm">Solicitudes que coinciden con tus categorías y ciudades</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/5 border border-primary/20">
          <Coins className="h-4 w-4 text-primary" />
          <span className="font-bold text-primary">{tokenData?.balance ?? 0}</span>
          <span className="text-xs text-muted-foreground">tokens</span>
        </div>
      </div>

      {/* Leads list */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-secondary animate-pulse" />
          ))}
        </div>
      ) : !leads || leads.length === 0 ? (
        <Card className="shadow-soft border-border/60">
          <CardContent className="py-16 text-center">
            <Search className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay leads disponibles</h3>
            <p className="text-muted-foreground text-sm max-w-sm mx-auto">
              Asegúrate de haber configurado tus categorías de servicio y ciudades en tu perfil.
            </p>
            <Button variant="outline" asChild className="mt-4">
              <a href="/pro/perfil">Configurar perfil</a>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {leads.map(lead => {
            const urgency = URGENCY_LABELS[lead.urgency ?? "medium"];
            const details = unlockedDetails[lead.id];

            return (
              <Card key={lead.id} className={`shadow-soft transition-all ${lead.isUnlocked ? "border-green-200 bg-green-50/30" : "border-border/60"}`}>
                <CardContent className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="flex-1 min-w-0">
                      {/* Title and badges */}
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="font-semibold text-base">{lead.title}</h3>
                        <Badge className={`text-[10px] border-0 ${urgency.color}`}>{urgency.label}</Badge>
                        {lead.isUnlocked && (
                          <Badge className="text-[10px] bg-green-100 text-green-700 border-0">
                            <Unlock className="h-3 w-3 mr-1" />Desbloqueado
                          </Badge>
                        )}
                      </div>

                      {/* Meta */}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(lead.createdAt).toLocaleDateString("es-ES")}
                        </div>
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          Ciudad #{lead.cityId}
                        </div>
                      </div>

                      {/* Unlocked details */}
                      {lead.isUnlocked && details && (
                        <div className="mt-3 p-3 rounded-lg bg-green-50 border border-green-200 space-y-1.5">
                          <p className="text-xs font-semibold text-green-800">Datos de contacto:</p>
                          <p className="text-sm font-medium">{details.contactName}</p>
                          <p className="text-sm text-green-700">{details.contactEmail}</p>
                          {details.contactPhone && <p className="text-sm text-green-700">{details.contactPhone}</p>}
                          {details.contactPhoneAlt && <p className="text-sm text-green-700">{details.contactPhoneAlt}</p>}
                          <p className="text-xs text-muted-foreground mt-2 pt-2 border-t border-green-200">{details.description}</p>
                        </div>
                      )}

                      {lead.isUnlocked && !details && (
                        <Button size="sm" variant="outline" className="mt-3 text-xs border-green-300 text-green-700 hover:bg-green-50" onClick={() => handleViewDetails(lead)}>
                          Ver datos de contacto
                        </Button>
                      )}
                    </div>

                    {/* Action */}
                    {!lead.isUnlocked && (
                      <Button
                        size="sm"
                        className="shrink-0 shadow-brand"
                        onClick={() => setSelectedLead(lead)}
                        disabled={(tokenData?.balance ?? 0) < lead.unlockCost}
                      >
                        <Lock className="h-3.5 w-3.5 mr-1.5" />
                        Desbloquear · {lead.unlockCost} tokens
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Low tokens warning */}
      {(tokenData?.balance ?? 0) < 3 && leads && leads.length > 0 && (
        <Card className="mt-4 border-orange-200 bg-orange-50/50 shadow-soft">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-orange-500 shrink-0" />
            <p className="text-sm text-orange-700">
              Necesitas al menos <strong>3 tokens</strong> para desbloquear un lead.{" "}
              <a href="/pro/tokens" className="underline font-medium">Comprar tokens</a>
            </p>
          </CardContent>
        </Card>
      )}

      {/* Unlock confirmation dialog */}
      <Dialog open={!!selectedLead} onOpenChange={() => setSelectedLead(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Desbloquear lead</DialogTitle>
            <DialogDescription>
              Vas a gastar <strong>{selectedLead?.unlockCost} tokens</strong> para ver los datos de contacto completos de esta solicitud.
            </DialogDescription>
          </DialogHeader>

          {selectedLead && (
            <div className="p-3 rounded-lg bg-secondary/50 border border-border/60 my-2">
              <p className="text-sm font-medium">{selectedLead.title}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={`text-[10px] border-0 ${URGENCY_LABELS[selectedLead.urgency ?? "medium"].color}`}>
                  {URGENCY_LABELS[selectedLead.urgency ?? "medium"].label}
                </Badge>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-sm p-3 rounded-lg bg-primary/5 border border-primary/20">
            <span className="text-muted-foreground">Tu saldo actual</span>
            <span className="font-bold text-primary">{tokenData?.balance ?? 0} tokens</span>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedLead(null)} disabled={unlockMutation.isPending}>
              Cancelar
            </Button>
            <Button onClick={handleUnlock} disabled={unlockMutation.isPending} className="shadow-brand">
              {unlockMutation.isPending ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Desbloqueando...</>
              ) : (
                <>Desbloquear · {selectedLead?.unlockCost} tokens</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProLayout>
  );
}
