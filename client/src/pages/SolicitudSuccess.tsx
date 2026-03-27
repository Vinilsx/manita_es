import { trpc } from "@/lib/trpc";
import { getContactPreferenceLabel } from "@shared/contact";
import { formatDeadlineRange } from "@shared/request-deadline";
import { ArrowRight, CheckCircle2, Clock, Mail, MessageSquare, Star } from "lucide-react";
import { Link, useParams } from "wouter";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";

const NEXT_STEPS = [
  { icon: <Clock className="h-5 w-5" />, title: "Profesionales notificados", desc: "Hemos avisado a los profesionales de tu zona que ofrecen este servicio." },
  { icon: <Mail className="h-5 w-5" />, title: "Recibirás contacto directo", desc: "Los profesionales interesados te contactarán por email o teléfono." },
  { icon: <MessageSquare className="h-5 w-5" />, title: "Compara y elige", desc: "Habla con varios profesionales y elige el que mejor se adapte a tus necesidades." },
  { icon: <Star className="h-5 w-5" />, title: "Valora el servicio", desc: "Después del trabajo, deja una valoración para ayudar a otros clientes." },
];

export default function SolicitudSuccess() {
  const { id } = useParams<{ id: string }>();
  const requestId = parseInt(id ?? "0");

  const { data: request } = trpc.requests.getById.useQuery(
    { id: requestId },
    { enabled: !!requestId && requestId > 0 }
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      <main className="flex-1 py-12 md:py-20">
        <div className="container max-w-2xl">
          {/* Success header */}
          <div className="text-center mb-10">
            <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-green-100 mb-6">
              <CheckCircle2 className="h-10 w-10 text-green-600" />
            </div>
            <h1 className="text-3xl font-bold mb-3" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              ¡Solicitud enviada!
            </h1>
            <p className="text-muted-foreground text-lg">
              Tu solicitud ha sido publicada correctamente.
            </p>
            {request && (
              <Badge variant="outline" className="mt-3 text-muted-foreground">
                Referencia: #{request.id}
              </Badge>
            )}
          </div>

          {/* Request summary */}
          {request ? (
            <Card className="shadow-soft border-border/60 mb-8">
              <CardContent className="p-6">
                <h3 className="font-semibold mb-4">Resumen de tu solicitud</h3>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Título</span>
                    <span className="font-medium text-right max-w-[60%]">{request.title}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Estado</span>
                    <Badge className="bg-green-100 text-green-700 border-0 text-xs">Abierta</Badge>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Publicada</span>
                    <span className="font-medium">{new Date(request.createdAt).toLocaleDateString("es-ES")}</span>
                  </div>
                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-muted-foreground">Plazo del pedido</span>
                    <span className="max-w-[60%] text-right font-medium">
                      {formatDeadlineRange(request.deadlineStartDate, request.deadlineEndDate)}
                    </span>
                  </div>
                  {request.contactPreference ? (
                    <div className="flex justify-between gap-4 text-sm">
                      <span className="text-muted-foreground">Contacto preferido</span>
                      <span className="max-w-[60%] text-right font-medium">{getContactPreferenceLabel(request.contactPreference)}</span>
                    </div>
                  ) : null}
                  {request.fromCity && request.fromPostalCode && request.toCity && request.toPostalCode ? (
                    <>
                      <div className="flex justify-between gap-4 text-sm">
                        <span className="text-muted-foreground">Origen</span>
                        <span className="max-w-[60%] text-right font-medium">{request.fromCity} ({request.fromPostalCode})</span>
                      </div>
                      <div className="flex justify-between gap-4 text-sm">
                        <span className="text-muted-foreground">Destino</span>
                        <span className="max-w-[60%] text-right font-medium">{request.toCity} ({request.toPostalCode})</span>
                      </div>
                    </>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* What happens next */}
          <div className="mb-8">
            <h2 className="text-xl font-bold mb-6" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              ¿Qué pasa ahora?
            </h2>
            <div className="space-y-4">
              {NEXT_STEPS.map((step, i) => (
                <div key={i} className="flex gap-4 p-4 rounded-xl bg-secondary/40 border border-border/60">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    {step.icon}
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm mb-0.5">{step.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button asChild className="flex-1 shadow-brand">
              <Link href="/solicitar">
                Nueva solicitud
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" asChild className="flex-1">
              <Link href="/">Volver al inicio</Link>
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
