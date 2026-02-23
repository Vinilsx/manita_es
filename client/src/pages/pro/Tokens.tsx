import { trpc } from "@/lib/trpc";
import { ArrowDownLeft, ArrowUpRight, Clock, Coins, Package, TrendingUp } from "lucide-react";
import ProLayout from "../../components/ProLayout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Separator } from "../../components/ui/separator";

const TOKEN_PACKAGES = [
  { tokens: 5, price: "4,99€", label: "Starter", perToken: "0,99€/token", popular: false },
  { tokens: 15, price: "11,99€", label: "Popular", perToken: "0,79€/token", popular: true },
  { tokens: 40, price: "27,99€", label: "Pro", perToken: "0,69€/token", popular: false },
];

export default function ProTokens() {
  const { data: tokenData, isLoading: balanceLoading } = trpc.tokens.balance.useQuery();
  const { data: transactions, isLoading: txLoading } = trpc.tokens.transactions.useQuery();

  const balance = tokenData?.balance ?? 0;

  return (
    <ProLayout title="Mis tokens">
      <div className="max-w-2xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Mis tokens</h1>
          <p className="text-muted-foreground text-sm">Gestiona tu saldo de tokens para desbloquear leads</p>
        </div>

        {/* Balance card */}
        <Card className="shadow-soft border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Saldo actual</p>
                <div className="flex items-end gap-2">
                  <span className="text-5xl font-bold text-primary" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                    {balanceLoading ? "—" : balance}
                  </span>
                  <span className="text-lg text-muted-foreground mb-1">tokens</span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {balance >= 3 ? `Puedes desbloquear hasta ${Math.floor(balance / 3)} lead(s)` : "Necesitas al menos 3 tokens para desbloquear un lead"}
                </p>
              </div>
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                <Coins className="h-8 w-8 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Buy tokens */}
        <Card className="shadow-soft border-border/60 mb-6">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">Comprar tokens</CardTitle>
            </div>
            <p className="text-xs text-muted-foreground">Cada lead cuesta 3 tokens. Sin suscripciones ni cuotas.</p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {TOKEN_PACKAGES.map((pkg, i) => (
                <div key={i} className={`relative rounded-xl border p-4 text-center ${pkg.popular ? "border-primary ring-2 ring-primary/20" : "border-border/60"}`}>
                  {pkg.popular && (
                    <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                      <Badge className="text-[10px] bg-primary text-primary-foreground border-0 px-2">Popular</Badge>
                    </div>
                  )}
                  <div className="text-3xl font-bold mb-0.5" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>{pkg.tokens}</div>
                  <div className="text-xs text-muted-foreground mb-2">tokens</div>
                  <div className="text-base font-bold mb-0.5">{pkg.price}</div>
                  <div className="text-[10px] text-muted-foreground">{pkg.perToken}</div>
                </div>
              ))}
            </div>

            {/* Coming soon notice */}
            <div className="p-4 rounded-xl bg-secondary/60 border border-border/60 text-center">
              <div className="flex items-center justify-center gap-2 text-muted-foreground mb-2">
                <Clock className="h-4 w-4" />
                <span className="text-sm font-medium">Próximamente disponible</span>
              </div>
              <p className="text-xs text-muted-foreground">
                La compra de tokens estará disponible muy pronto. Por ahora, contacta con el equipo de Manita para obtener tokens.
              </p>
              <Button variant="outline" size="sm" className="mt-3 text-xs">
                Contactar soporte
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* How tokens work */}
        <Card className="shadow-soft border-border/60 mb-6">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <CardTitle className="text-base">¿Cómo funcionan los tokens?</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {[
              { q: "¿Cuánto cuesta desbloquear un lead?", a: "Cada lead cuesta 3 tokens." },
              { q: "¿Qué obtengo al desbloquear?", a: "Accedes al nombre, email, teléfono y descripción completa del cliente." },
              { q: "¿Los tokens caducan?", a: "No. Tus tokens no tienen fecha de caducidad." },
              { q: "¿Puedo desbloquear el mismo lead dos veces?", a: "No, cada lead solo se puede desbloquear una vez por profesional." },
            ].map((item, i) => (
              <div key={i}>
                <p className="font-medium">{item.q}</p>
                <p className="text-muted-foreground text-xs mt-0.5">{item.a}</p>
                {i < 3 && <Separator className="mt-3" />}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Transaction history */}
        <Card className="shadow-soft border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Historial de transacciones</CardTitle>
          </CardHeader>
          <CardContent>
            {txLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-12 rounded-lg bg-secondary animate-pulse" />)}
              </div>
            ) : !transactions || transactions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Coins className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Sin transacciones aún.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {transactions.map(tx => (
                  <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/40 border border-border/60">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${tx.delta > 0 ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"}`}>
                        {tx.delta > 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownLeft className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{tx.reason}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(tx.createdAt).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                      </div>
                    </div>
                    <span className={`font-bold text-sm ${tx.delta > 0 ? "text-green-600" : "text-red-600"}`}>
                      {tx.delta > 0 ? "+" : ""}{tx.delta}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ProLayout>
  );
}
