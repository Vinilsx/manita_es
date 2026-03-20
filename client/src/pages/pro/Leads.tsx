import { trpc } from "@/lib/trpc";
import { AlertCircle, Calendar, ChevronLeft, ChevronRight, Coins, Lock, Loader2, MapPin, Search, Unlock, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import ProLayout from "../../components/ProLayout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";

type LeadImage = {
  id: number;
  url: string;
  originalName?: string | null;
};

type LeadItem = {
  id: number;
  title: string;
  description: string;
  categoryId: number;
  subcategoryId: number;
  cityId: number;
  cityName?: string | null;
  cityProvince?: string | null;
  cityCommunity?: string | null;
  fromCity?: string | null;
  fromPostalCode?: string | null;
  toCity?: string | null;
  toPostalCode?: string | null;
  urgency: "low" | "medium" | "high" | null;
  status: string;
  createdAt: Date;
  images?: LeadImage[];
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
  const [viewerState, setViewerState] = useState<{
    requestId: number;
    index: number;
  } | null>(null);

  const { data: tokenData } = trpc.tokens.balance.useQuery();
  const { data: leads, isLoading } = trpc.leads.list.useQuery({ page: 0 });

  const unlockMutation = trpc.leads.unlock.useMutation({
    onSuccess: async () => {
      toast.success("Lead desbloqueado. Ya puedes ver los datos de contacto.");
      await utils.leads.list.invalidate();
      await utils.tokens.balance.invalidate();

      if (selectedLead) {
        const details = await utils.leads.getUnlocked.fetch({ requestId: selectedLead.id });
        setUnlockedDetails(prev => ({ ...prev, [selectedLead.id]: details }));
      }
      setSelectedLead(null);
    },
    onError: err => {
      toast.error(err.message);
      setSelectedLead(null);
    },
  });

  const handleUnlock = () => {
    if (!selectedLead) return;
    unlockMutation.mutate({ requestId: selectedLead.id });
  };

  const handleViewDetails = async (lead: LeadItem) => {
    if (unlockedDetails[lead.id]) return;
    try {
      const details = await utils.leads.getUnlocked.fetch({ requestId: lead.id });
      setUnlockedDetails(prev => ({ ...prev, [lead.id]: details }));
    } catch {
      // ignore
    }
  };

  const findLeadImages = (requestId: number) => leads?.find(lead => lead.id === requestId)?.images ?? [];
  const viewerImages = viewerState ? (unlockedDetails[viewerState.requestId]?.images ?? findLeadImages(viewerState.requestId)) : [];
  const activeViewerImage = viewerState ? viewerImages[viewerState.index] : null;

  return (
    <ProLayout title="Leads disponibles">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="mb-1 text-2xl font-bold">Leads disponibles</h1>
          <p className="text-sm text-muted-foreground">Solicitudes que coinciden con tus categorias y ciudades</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-2">
          <Coins className="h-4 w-4 text-primary" />
          <span className="font-bold text-primary">{tokenData?.balance ?? 0}</span>
          <span className="text-xs text-muted-foreground">tokens</span>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl bg-secondary" />
          ))}
        </div>
      ) : !leads || leads.length === 0 ? (
        <Card className="border-border/60 shadow-soft">
          <CardContent className="py-16 text-center">
            <Search className="mx-auto mb-4 h-12 w-12 text-muted-foreground/30" />
            <h3 className="mb-2 text-lg font-semibold">No hay leads disponibles</h3>
            <p className="mx-auto max-w-sm text-sm text-muted-foreground">
              Asegurate de haber configurado tus categorias de servicio y ciudades en tu perfil.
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
            const cityLabel = lead.cityProvince
              ? `${lead.cityName}, ${lead.cityProvince}`
              : lead.cityCommunity
                ? `${lead.cityName}, ${lead.cityCommunity}`
                : lead.cityName ?? `Ciudad #${lead.cityId}`;

            return (
              <Card key={lead.id} className={`shadow-soft transition-all ${lead.isUnlocked ? "border-green-200 bg-green-50/30" : "border-border/60"}`}>
                <CardContent className="p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold">{lead.title}</h3>
                        <Badge className={`border-0 text-[10px] ${urgency.color}`}>{urgency.label}</Badge>
                        {lead.isUnlocked ? (
                          <Badge className="border-0 bg-green-100 text-[10px] text-green-700">
                            <Unlock className="mr-1 h-3 w-3" />Desbloqueado
                          </Badge>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(lead.createdAt).toLocaleDateString("es-ES")}
                        </div>
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {cityLabel}
                        </div>
                      </div>

                      <div className="mt-3 rounded-lg border border-border/60 bg-secondary/20 p-3">
                        <p className="text-sm text-foreground">{lead.description}</p>
                        {lead.fromCity && lead.fromPostalCode && lead.toCity && lead.toPostalCode ? (
                          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                            <div className="rounded-lg border border-border/60 bg-background p-3">
                              <p className="text-xs font-semibold text-muted-foreground">Origen</p>
                              <p>{lead.fromCity}</p>
                              <p className="text-xs text-muted-foreground">CP {lead.fromPostalCode}</p>
                            </div>
                            <div className="rounded-lg border border-border/60 bg-background p-3">
                              <p className="text-xs font-semibold text-muted-foreground">Destino</p>
                              <p>{lead.toCity}</p>
                              <p className="text-xs text-muted-foreground">CP {lead.toPostalCode}</p>
                            </div>
                          </div>
                        ) : null}
                        {lead.images?.length ? (
                          <div className="pt-2 text-sm">
                            <p className="mb-1 text-xs font-semibold text-muted-foreground">Imagenes:</p>
                            <div className="flex flex-wrap gap-3">
                              {lead.images.map((image, index) => (
                                <button
                                  key={image.id}
                                  type="button"
                                  onClick={() => setViewerState({ requestId: lead.id, index })}
                                  className="text-primary underline-offset-2 hover:underline"
                                >
                                  Imagen {index + 1}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </div>

                      {lead.isUnlocked && details ? (
                        <div className="mt-3 space-y-1.5 rounded-lg border border-green-200 bg-green-50 p-3">
                          <p className="text-xs font-semibold text-green-800">Datos de contacto:</p>
                          <p className="text-sm font-medium">{details.contactName}</p>
                          <p className="text-sm text-green-700">{details.contactEmail}</p>
                          {details.contactPhone ? <p className="text-sm text-green-700">{details.contactPhone}</p> : null}
                          {details.contactPhoneAlt ? <p className="text-sm text-green-700">{details.contactPhoneAlt}</p> : null}
                        </div>
                      ) : null}

                      {lead.isUnlocked && !details ? (
                        <Button size="sm" variant="outline" className="mt-3 border-green-300 text-xs text-green-700 hover:bg-green-50" onClick={() => handleViewDetails(lead)}>
                          Ver datos de contacto
                        </Button>
                      ) : null}
                    </div>

                    {!lead.isUnlocked ? (
                      <Button
                        size="sm"
                        className="shrink-0 shadow-brand"
                        onClick={() => setSelectedLead(lead)}
                        disabled={(tokenData?.balance ?? 0) < lead.unlockCost}
                      >
                        <Lock className="mr-1.5 h-3.5 w-3.5" />
                        Desbloquear · {lead.unlockCost} tokens
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {(tokenData?.balance ?? 0) < 3 && leads && leads.length > 0 ? (
        <Card className="mt-4 border-orange-200 bg-orange-50/50 shadow-soft">
          <CardContent className="flex items-center gap-3 p-4">
            <AlertCircle className="h-5 w-5 shrink-0 text-orange-500" />
            <p className="text-sm text-orange-700">
              Necesitas al menos <strong>3 tokens</strong> para desbloquear un lead. <a href="/pro/tokens" className="font-medium underline">Comprar tokens</a>
            </p>
          </CardContent>
        </Card>
      ) : null}

      <Dialog open={!!selectedLead} onOpenChange={() => setSelectedLead(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Desbloquear lead</DialogTitle>
            <DialogDescription>
              Vas a gastar <strong>{selectedLead?.unlockCost} tokens</strong> para ver los datos de contacto completos de esta solicitud.
            </DialogDescription>
          </DialogHeader>

          {selectedLead ? (
            <div className="my-2 rounded-lg border border-border/60 bg-secondary/50 p-3">
              <p className="text-sm font-medium">{selectedLead.title}</p>
              <div className="mt-1 flex items-center gap-2">
                <Badge className={`border-0 text-[10px] ${URGENCY_LABELS[selectedLead.urgency ?? "medium"].color}`}>
                  {URGENCY_LABELS[selectedLead.urgency ?? "medium"].label}
                </Badge>
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between rounded-lg border border-primary/20 bg-primary/5 p-3 text-sm">
            <span className="text-muted-foreground">Tu saldo actual</span>
            <span className="font-bold text-primary">{tokenData?.balance ?? 0} tokens</span>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedLead(null)} disabled={unlockMutation.isPending}>
              Cancelar
            </Button>
            <Button onClick={handleUnlock} disabled={unlockMutation.isPending} className="shadow-brand">
              {unlockMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Desbloqueando...
                </>
              ) : (
                <>Desbloquear · {selectedLead?.unlockCost} tokens</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewerState} onOpenChange={() => setViewerState(null)}>
        <DialogContent className="max-w-4xl p-4" showCloseButton={false}>
          {activeViewerImage ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  Imagen {viewerState!.index + 1} de {viewerImages.length}
                </div>
                <Button variant="ghost" size="icon" onClick={() => setViewerState(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="relative flex items-center justify-center rounded-lg bg-slate-100 p-3">
                {viewerImages.length > 1 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="absolute left-3 top-1/2 -translate-y-1/2"
                    onClick={() =>
                      setViewerState(current =>
                        current
                          ? {
                              ...current,
                              index: current.index === 0 ? viewerImages.length - 1 : current.index - 1,
                            }
                          : current
                      )
                    }
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                ) : null}

                <img src={activeViewerImage.url} alt={activeViewerImage.originalName ?? "Adjunto"} className="max-h-[70vh] w-full object-contain" />

                {viewerImages.length > 1 ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    onClick={() =>
                      setViewerState(current =>
                        current
                          ? {
                              ...current,
                              index: current.index === viewerImages.length - 1 ? 0 : current.index + 1,
                            }
                          : current
                      )
                    }
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </ProLayout>
  );
}
