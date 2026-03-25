import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { ArrowRight, CheckCircle2, ChevronRight, Coins, Lock, MapPin, Shield, Star, TrendingUp, Unlock, Users } from "lucide-react";
import { Link } from "wouter";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";

const HOW_IT_WORKS = [
  { step: "01", icon: <Users className="h-6 w-6" />, title: "Crea tu perfil", desc: "Regístrate, configura tus categorías de servicio y las ciudades donde trabajas." },
  { step: "02", icon: <Lock className="h-6 w-6" />, title: "Ve los leads disponibles", desc: "Accede al listado de solicitudes que coinciden con tu perfil: categoría, ciudad y plazo." },
  { step: "03", icon: <Coins className="h-6 w-6" />, title: "Desbloquea con tokens", desc: "Gasta tokens para ver los datos de contacto del cliente y su solicitud completa." },
  { step: "04", icon: <TrendingUp className="h-6 w-6" />, title: "Contacta y trabaja", desc: "Llama o escribe directamente al cliente. Sin intermediarios, sin comisiones." },
];

const BENEFITS = [
  { icon: <MapPin className="h-5 w-5" />, title: "Solo leads en tu zona", desc: "Filtramos por ciudad para que solo veas solicitudes donde puedes trabajar." },
  { icon: <Shield className="h-5 w-5" />, title: "Clientes verificados", desc: "Cada solicitud pasa por filtros anti-spam para garantizar calidad." },
  { icon: <Unlock className="h-5 w-5" />, title: "Paga solo lo que usas", desc: "Solo gastas tokens cuando decides desbloquear un lead. Sin suscripciones." },
  { icon: <Star className="h-5 w-5" />, title: "Construye tu reputación", desc: "Acumula valoraciones de clientes y destaca frente a la competencia." },
];

const TOKEN_PACKAGES = [
  { tokens: 5, price: "4,99€", label: "Starter", popular: false, perToken: "0,99€/token" },
  { tokens: 15, price: "11,99€", label: "Popular", popular: true, perToken: "0,79€/token" },
  { tokens: 40, price: "27,99€", label: "Pro", popular: false, perToken: "0,69€/token" },
];

export default function Profesionales() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      {/* Hero */}
      <section className="hero-bg py-20 md:py-28">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="outline" className="mb-4 text-primary border-primary/30">Para profesionales</Badge>
            <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-6" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Accede a clientes que{" "}
              <span className="gradient-text">ya te están buscando</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
              Miles de clientes publican solicitudes cada día en Manita. Configura tu perfil,
              elige los leads que más te interesan y contacta directamente. Sin comisiones.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" asChild className="w-full sm:w-auto shadow-brand text-base px-8 h-12">
                <a href={getLoginUrl()}>
                  Empezar gratis
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
              {isAuthenticated && (
                <Button size="lg" variant="outline" asChild className="w-full sm:w-auto text-base px-8 h-12 bg-white">
                  <Link href="/pro/dashboard">
                    Mi dashboard <ChevronRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 mt-8 text-sm text-muted-foreground">
              {["Registro gratuito", "Sin cuota mensual", "Paga solo por leads"].map(item => (
                <div key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              ¿Cómo funciona para profesionales?
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((item, i) => (
              <div key={i} className="relative">
                <Card className="shadow-soft border-border/60 h-full">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        {item.icon}
                      </div>
                      <span className="text-2xl font-bold text-muted-foreground/30" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                        {item.step}
                      </span>
                    </div>
                    <h3 className="font-semibold mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-16 md:py-20 bg-secondary/40">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Todo lo que necesitas para crecer
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {BENEFITS.map((b, i) => (
              <div key={i} className="flex gap-4 p-5 rounded-2xl bg-background border border-border/60 shadow-soft">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {b.icon}
                </div>
                <div>
                  <h3 className="font-semibold mb-1">{b.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Token packages */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-3 text-primary border-primary/30">Tokens</Badge>
            <h2 className="text-2xl md:text-3xl font-bold mb-3" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Precios transparentes
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              Cada lead cuesta <strong>3 tokens</strong>. Compra el pack que más te convenga.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto">
            {TOKEN_PACKAGES.map((pkg, i) => (
              <Card key={i} className={`shadow-soft relative overflow-hidden ${pkg.popular ? "border-primary ring-2 ring-primary/20" : "border-border/60"}`}>
                {pkg.popular && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-primary" />
                )}
                <CardContent className="p-6 text-center">
                  {pkg.popular && (
                    <Badge className="mb-3 bg-primary/10 text-primary border-0">Más popular</Badge>
                  )}
                  <div className="text-4xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                    {pkg.tokens}
                  </div>
                  <div className="text-sm text-muted-foreground mb-4">tokens</div>
                  <div className="text-2xl font-bold mb-1">{pkg.price}</div>
                  <div className="text-xs text-muted-foreground mb-6">{pkg.perToken}</div>
                  <Button
                    className={`w-full ${pkg.popular ? "shadow-brand" : ""}`}
                    variant={pkg.popular ? "default" : "outline"}
                    asChild
                  >
                    <Link href="/pro/tokens">Comprar</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <p className="text-center text-xs text-muted-foreground mt-6">
            * Los precios son orientativos. La compra de tokens estará disponible próximamente.
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 bg-primary">
        <div className="container text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            ¿Listo para conseguir más clientes?
          </h2>
          <p className="text-white/80 mb-8 max-w-md mx-auto">
            Únete a miles de profesionales que ya usan Manita para hacer crecer su negocio.
          </p>
          <Button size="lg" variant="secondary" asChild className="shadow-lg text-base px-8 h-12">
            <a href={getLoginUrl()}>
              Crear mi perfil gratis
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
}
