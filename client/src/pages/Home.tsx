import { trpc } from "@/lib/trpc";
import {
  ArrowRight,
  Brush,
  CheckCircle2,
  ChevronRight,
  Coins,
  Hand,
  Leaf,
  Monitor,
  Scissors,
  Shield,
  Sparkles,
  Star,
  Truck,
  Users,
  Wrench,
  Zap,
} from "lucide-react";
import { Link } from "wouter";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";

// Map category slugs to icons
const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  limpieza: <Sparkles className="h-6 w-6" />,
  "reparaciones-manitas": <Wrench className="h-6 w-6" />,
  mudanzas: <Truck className="h-6 w-6" />,
  jardineria: <Leaf className="h-6 w-6" />,
  pintura: <Brush className="h-6 w-6" />,
  climatizacion: <Zap className="h-6 w-6" />,
  informatica: <Monitor className="h-6 w-6" />,
  clases: <Star className="h-6 w-6" />,
  belleza: <Scissors className="h-6 w-6" />,
  mascotas: <Hand className="h-6 w-6" />,
};

const CATEGORY_COLORS = [
  "bg-orange-50 text-orange-600 border-orange-100",
  "bg-blue-50 text-blue-600 border-blue-100",
  "bg-green-50 text-green-600 border-green-100",
  "bg-purple-50 text-purple-600 border-purple-100",
  "bg-pink-50 text-pink-600 border-pink-100",
  "bg-yellow-50 text-yellow-600 border-yellow-100",
  "bg-teal-50 text-teal-600 border-teal-100",
  "bg-red-50 text-red-600 border-red-100",
  "bg-indigo-50 text-indigo-600 border-indigo-100",
  "bg-cyan-50 text-cyan-600 border-cyan-100",
];

const HOW_IT_WORKS = [
  { step: "01", title: "Elige tu servicio", desc: "Navega por nuestras categorías y encuentra el tipo de profesional que necesitas." },
  { step: "02", title: "Describe tu pedido", desc: "Cuéntanos qué necesitas, dónde y cuándo. Solo tarda 2 minutos." },
  { step: "03", title: "Recibe propuestas", desc: "Profesionales verificados en tu zona ven tu solicitud y te contactan directamente." },
];

const FEATURES = [
  { icon: <Shield className="h-5 w-5" />, title: "Profesionales verificados", desc: "Todos nuestros profesionales pasan por un proceso de verificación." },
  { icon: <Zap className="h-5 w-5" />, title: "Respuesta rápida", desc: "Recibe contacto de profesionales en menos de 24 horas." },
  { icon: <Star className="h-5 w-5" />, title: "Valoraciones reales", desc: "Lee opiniones de otros clientes antes de elegir." },
  { icon: <Users className="h-5 w-5" />, title: "Sin intermediarios", desc: "Contacto directo con el profesional, sin comisiones ocultas." },
];

export default function Home() {
  const { data: categories, isLoading } = trpc.categories.list.useQuery();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      {/* ------------------------------------------------------------------ */}
      {/* Hero */}
      {/* ------------------------------------------------------------------ */}
      <section className="hero-bg relative overflow-hidden">
        <div className="container py-20 md:py-28">
          <div className="max-w-3xl mx-auto text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-accent text-accent-foreground rounded-full px-4 py-1.5 text-sm font-medium mb-6 border border-primary/20">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              La plataforma de servicios de confianza en España
            </div>

            {/* Headline */}
            <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Tu pedido,{" "}
              <span className="gradient-text">tu manita.</span>
              <br />
              Profesionales al click.
            </h1>

            <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
              Conectamos clientes con los mejores profesionales independientes de España.
              Fontaneros, electricistas, limpieza, mudanzas y mucho más.
            </p>

            {/* Dual CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" asChild className="w-full sm:w-auto shadow-brand text-base px-8 h-12">
                <Link href="/solicitar">
                  Necesito un profesional
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="w-full sm:w-auto text-base px-8 h-12 bg-white">
                <Link href="/profesionales">
                  Soy profesional
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>

            {/* Trust signals */}
            <div className="flex flex-wrap items-center justify-center gap-6 mt-10 text-sm text-muted-foreground">
              {["Sin registro obligatorio", "Respuesta en 24h", "Profesionales verificados"].map(item => (
                <div key={item} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Decorative blobs */}
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Categories */}
      {/* ------------------------------------------------------------------ */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold mb-2" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                ¿Qué necesitas?
              </h2>
              <p className="text-muted-foreground">Elige entre nuestras categorías de servicios</p>
            </div>
            <Button variant="ghost" asChild className="hidden sm:flex items-center gap-1 text-primary">
              <Link href="/categorias">
                Ver todas <ChevronRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="h-28 rounded-2xl bg-secondary animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {categories?.map((cat, i) => (
                <Link key={cat.id} href={`/categorias/${cat.slug}`}>
                  <div className={`category-card cursor-pointer rounded-2xl border p-5 flex flex-col items-center text-center gap-3 ${CATEGORY_COLORS[i % CATEGORY_COLORS.length]}`}>
                    <div className="text-2xl">
                      {CATEGORY_ICONS[cat.slug] ?? <Wrench className="h-6 w-6" />}
                    </div>
                    <span className="text-sm font-semibold leading-tight">{cat.name}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-6 sm:hidden text-center">
            <Button variant="outline" asChild>
              <Link href="/categorias">Ver todas las categorías</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* How it works */}
      {/* ------------------------------------------------------------------ */}
      <section className="py-16 md:py-20 bg-secondary/40">
        <div className="container">
          <div className="text-center mb-12">
            <Badge variant="outline" className="mb-3 text-primary border-primary/30">¿Cómo funciona?</Badge>
            <h2 className="text-2xl md:text-3xl font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
              Tan fácil como 1, 2, 3
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {HOW_IT_WORKS.map((item, i) => (
              <div key={i} className="relative text-center">
                {i < HOW_IT_WORKS.length - 1 && (
                  <div className="hidden md:block absolute top-8 left-[calc(50%+40px)] right-0 h-0.5 bg-gradient-to-r from-primary/30 to-transparent" />
                )}
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary font-bold text-xl mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  {item.step}
                </div>
                <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-10">
            <Button size="lg" asChild className="shadow-brand">
              <Link href="/solicitar">
                Solicitar ahora — es gratis
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Features */}
      {/* ------------------------------------------------------------------ */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge variant="outline" className="mb-3 text-primary border-primary/30">Por qué Manita</Badge>
              <h2 className="text-2xl md:text-3xl font-bold mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                La forma más sencilla de encontrar profesionales
              </h2>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                Manita conecta a miles de clientes con profesionales de confianza en toda España.
                Sin complicaciones, sin intermediarios, sin sorpresas.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {FEATURES.map((f, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      {f.icon}
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm mb-0.5">{f.title}</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats card */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { value: "+10K", label: "Solicitudes completadas" },
                { value: "+2K", label: "Profesionales activos" },
                { value: "4.8★", label: "Valoración media" },
                { value: "48h", label: "Tiempo medio de respuesta" },
              ].map((stat, i) => (
                <Card key={i} className="shadow-soft border-border/60">
                  <CardContent className="p-6 text-center">
                    <div className="text-3xl font-bold gradient-text mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                      {stat.value}
                    </div>
                    <div className="text-xs text-muted-foreground">{stat.label}</div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* CTA Banner */}
      {/* ------------------------------------------------------------------ */}
      <section className="py-16 md:py-20 bg-primary">
        <div className="container text-center">
          <h2 className="text-2xl md:text-4xl font-bold text-white mb-4" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
            ¿Eres profesional?
          </h2>
          <p className="text-white/80 text-lg mb-8 max-w-xl mx-auto">
            Accede a miles de clientes en tu zona. Compra tokens y desbloquea los leads que más te interesen.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="lg" variant="secondary" asChild className="w-full sm:w-auto text-base px-8 h-12">
              <Link href="/profesionales">
                Conocer más
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <div className="flex items-center gap-2 text-white/70 text-sm">
              <Coins className="h-4 w-4" />
              Empieza con tokens de bienvenida
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
