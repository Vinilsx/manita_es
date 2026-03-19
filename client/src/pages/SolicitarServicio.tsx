import { trpc } from "@/lib/trpc";
import { zodResolver } from "@hookform/resolvers/zod";
import { formatSpanishPhoneDisplay, isValidSpanishPhone, toSpanishE164 } from "@shared/phone";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  User,
  Wrench,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useSearch } from "wouter";
import { z } from "zod";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "../components/ui/input-group";
import { Label } from "../components/ui/label";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { Textarea } from "../components/ui/textarea";

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------
const wizardSchema = z.object({
  categoryId: z.number().min(1, "Selecciona una categoría"),
  subcategoryId: z.number().min(1, "Selecciona un servicio"),
  title: z.string().min(5, "El título debe tener al menos 5 caracteres").max(200),
  description: z.string().min(10, "Describe tu necesidad con al menos 10 caracteres"),
  cityId: z.number().min(1, "Selecciona una ciudad"),
  preferredDate: z.string().optional(),
  urgency: z.enum(["low", "medium", "high"]).optional(),
  contactName: z.string().min(2, "Introduce tu nombre completo"),
  contactEmail: z.string().email("Introduce un email válido"),
  contactPhone: z
    .string()
    .min(6, "Introduce un teléfono válido")
    .max(30, "El teléfono es demasiado largo"),
  honeypot: z.string().max(0).optional(),
});

const enhancedWizardSchema = wizardSchema.extend({
  contactPhone: z
    .string()
    .min(1, "Introduce un teléfono")
    .refine(value => isValidSpanishPhone(value), "Introduce un teléfono español válido (+34)"),
  contactPhoneAlt: z
    .string()
    .optional()
    .refine(value => !value || isValidSpanishPhone(value), "Introduce un teléfono español válido (+34)"),
});

type WizardData = z.infer<typeof enhancedWizardSchema>;

const STEPS = [
  { id: 1, label: "Servicio" },
  { id: 2, label: "Detalles" },
  { id: 3, label: "Ubicación" },
  { id: 4, label: "Contacto" },
  { id: 5, label: "Revisión" },
];

const URGENCY_OPTIONS = [
  { value: "low", label: "Sin prisa", desc: "En los próximos días", icon: <Clock className="h-4 w-4" /> },
  { value: "medium", label: "Normal", desc: "Esta semana", icon: <Calendar className="h-4 w-4" /> },
  { value: "high", label: "Urgente", desc: "Hoy o mañana", icon: <Zap className="h-4 w-4" /> },
];

export default function SolicitarServicio() {
  const searchString = useSearch();
  const [, navigate] = useLocation();
  const [step, setStep] = useState(1);
  const [citySearch, setCitySearch] = useState("");
  const [selectedCityName, setSelectedCityName] = useState("");
  const [selectedCategoryName, setSelectedCategoryName] = useState("");
  const [selectedSubcategoryName, setSelectedSubcategoryName] = useState("");

  // Parse query params for pre-selection
  const params = useMemo(() => new URLSearchParams(searchString), [searchString]);
  const preCategory = params.get("categoria") ? parseInt(params.get("categoria")!) : undefined;
  const preSubcategory = params.get("subcategoria") ? parseInt(params.get("subcategoria")!) : undefined;

  const form = useForm<WizardData>({
    resolver: zodResolver(enhancedWizardSchema),
    defaultValues: {
      categoryId: preCategory,
      subcategoryId: preSubcategory,
      urgency: "medium",
      contactPhoneAlt: "",
      honeypot: "",
    },
  });

  const { watch, setValue, formState: { errors } } = form;
  const watchedCategoryId = watch("categoryId");
  const watchedSubcategoryId = watch("subcategoryId");
  const watchedCityId = watch("cityId");

  // Data queries
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: subcategoryData } = trpc.categories.listSubcategories.useQuery(
    { categoryId: watchedCategoryId! },
    { enabled: !!watchedCategoryId }
  );
  const { data: cities } = trpc.cities.search.useQuery(
    { query: citySearch },
    { enabled: citySearch.length >= 2 }
  );

  const createRequest = trpc.requests.create.useMutation({
    onSuccess: (data) => {
      navigate(`/solicitud/${data.id}`);
    },
  });

  // Pre-select category/subcategory from URL params
  useEffect(() => {
    if (preCategory && categories) {
      const cat = categories.find(c => c.id === preCategory);
      if (cat) setSelectedCategoryName(cat.name);
    }
  }, [preCategory, categories]);

  useEffect(() => {
    if (preSubcategory && subcategoryData) {
      const sub = subcategoryData.find(s => s.id === preSubcategory);
      if (sub) { setSelectedSubcategoryName(sub.name); setStep(2); }
    }
  }, [preSubcategory, subcategoryData]);

  const goNext = async () => {
    let fieldsToValidate: (keyof WizardData)[] = [];
    if (step === 1) fieldsToValidate = ["categoryId", "subcategoryId"];
    if (step === 2) fieldsToValidate = ["title", "description"];
    if (step === 3) fieldsToValidate = ["cityId"];
    if (step === 4) fieldsToValidate = ["contactName", "contactEmail", "contactPhone", "contactPhoneAlt"];

    const valid = await form.trigger(fieldsToValidate);
    if (valid) setStep(s => Math.min(s + 1, 5));
  };

  const goBack = () => setStep(s => Math.max(s - 1, 1));

  const onSubmit = (data: WizardData) => {
    createRequest.mutate({
      ...data,
      contactPhone: toSpanishE164(data.contactPhone),
      contactPhoneAlt: data.contactPhoneAlt ? toSpanishE164(data.contactPhoneAlt) : undefined,
    });
  };

  const progressPct = ((step - 1) / (STEPS.length - 1)) * 100;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      {/* Progress header */}
      <div className="sticky top-16 z-40 bg-background/95 backdrop-blur-sm border-b border-border/60">
        <div className="container py-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Solicitar servicio</h2>
            <span className="text-xs text-muted-foreground">Paso {step} de {STEPS.length}</span>
          </div>
          {/* Progress bar */}
          <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          {/* Step labels */}
          <div className="hidden sm:flex items-center justify-between mt-2">
            {STEPS.map(s => (
              <div key={s.id} className={`text-xs font-medium transition-colors ${s.id === step ? "text-primary" : s.id < step ? "text-muted-foreground" : "text-muted-foreground/40"}`}>
                {s.id < step ? <CheckCircle2 className="h-3.5 w-3.5 inline mr-1 text-primary" /> : null}
                {s.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Wizard content */}
      <main className="flex-1 py-8 md:py-12">
        <div className="container max-w-2xl">
          <form onSubmit={form.handleSubmit(onSubmit)}>

            {/* Honeypot (hidden anti-spam) */}
            <input type="text" {...form.register("honeypot")} className="hidden" tabIndex={-1} autoComplete="off" />

            {/* ----------------------------------------------------------------
                Step 1: Category + Subcategory
            ---------------------------------------------------------------- */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>¿Qué servicio necesitas?</h1>
                  <p className="text-muted-foreground">Elige la categoría y el tipo de servicio</p>
                </div>

                {/* Categories */}
                <div>
                  <Label className="text-sm font-semibold mb-3 block">Categoría</Label>
                  {!categories ? (
                    <div className="grid grid-cols-2 gap-3">
                      {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-16 rounded-xl bg-secondary animate-pulse" />)}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {categories.map(cat => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setValue("categoryId", cat.id);
                            setValue("subcategoryId", undefined as any);
                            setSelectedCategoryName(cat.name);
                            setSelectedSubcategoryName("");
                          }}
                          className={`rounded-xl border p-4 text-left transition-all ${watchedCategoryId === cat.id ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-border hover:border-primary/40 hover:bg-secondary/60"}`}
                        >
                          <div className="flex items-center gap-2">
                            <Wrench className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm font-medium">{cat.name}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {errors.categoryId && <p className="text-xs text-destructive mt-2">{errors.categoryId.message}</p>}
                </div>

                {/* Subcategories */}
                {watchedCategoryId && subcategoryData && (
                  <div>
                    <Label className="text-sm font-semibold mb-3 block">Tipo de servicio</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {subcategoryData.map(sub => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => { setValue("subcategoryId", sub.id); setSelectedSubcategoryName(sub.name); }}
                          className={`rounded-xl border p-4 text-left transition-all flex items-center justify-between ${watchedSubcategoryId === sub.id ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-border hover:border-primary/40 hover:bg-secondary/60"}`}
                        >
                          <span className="text-sm font-medium">{sub.name}</span>
                          {watchedSubcategoryId === sub.id && <CheckCircle2 className="h-4 w-4 text-primary" />}
                        </button>
                      ))}
                    </div>
                    {errors.subcategoryId && <p className="text-xs text-destructive mt-2">{errors.subcategoryId.message}</p>}
                  </div>
                )}
              </div>
            )}

            {/* ----------------------------------------------------------------
                Step 2: Title + Description
            ---------------------------------------------------------------- */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Describe tu necesidad</h1>
                  <p className="text-muted-foreground">Cuanto más detallado, mejores propuestas recibirás</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title" className="font-semibold">Título de la solicitud <span className="text-destructive">*</span></Label>
                  <Input
                    id="title"
                    placeholder="Ej: Necesito fontanero para cambiar grifo de cocina"
                    {...form.register("title")}
                    className={errors.title ? "border-destructive" : ""}
                  />
                  {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="font-semibold">Descripción detallada <span className="text-destructive">*</span></Label>
                  <Textarea
                    id="description"
                    placeholder="Describe el trabajo que necesitas: qué hay que hacer, dimensiones, materiales, acceso, etc."
                    rows={5}
                    {...form.register("description")}
                    className={errors.description ? "border-destructive" : ""}
                  />
                  {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
                  <p className="text-xs text-muted-foreground">Mínimo 10 caracteres</p>
                </div>

              </div>
            )}

            {/* ----------------------------------------------------------------
                Step 3: City + Date + Urgency
            ---------------------------------------------------------------- */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>¿Dónde y cuándo?</h1>
                  <p className="text-muted-foreground">Indica la ubicación y disponibilidad</p>
                </div>

                {/* City search */}
                <div className="space-y-2">
                  <Label className="font-semibold">Ciudad <span className="text-destructive">*</span></Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar ciudad..."
                      value={citySearch}
                      onChange={e => setCitySearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  {citySearch.length >= 2 && cities && cities.length > 0 && (
                    <div className="border border-border rounded-xl overflow-hidden shadow-soft">
                      {cities.map(city => (
                        <button
                          key={city.id}
                          type="button"
                          onClick={() => {
                            setValue("cityId", city.id);
                            setSelectedCityName(`${city.name}, ${city.province ?? city.community}`);
                            setCitySearch("");
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-secondary flex items-center gap-2 border-b border-border/60 last:border-0 transition-colors"
                        >
                          <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                          <div>
                            <span className="text-sm font-medium">{city.name}</span>
                            <span className="text-xs text-muted-foreground ml-2">{city.province ?? city.community}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {watchedCityId && selectedCityName && (
                    <div className="flex items-center gap-2 p-3 bg-primary/5 border border-primary/20 rounded-xl">
                      <MapPin className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium text-primary">{selectedCityName}</span>
                      <button type="button" onClick={() => { setValue("cityId", undefined as any); setSelectedCityName(""); }} className="ml-auto text-xs text-muted-foreground hover:text-foreground">Cambiar</button>
                    </div>
                  )}
                  {errors.cityId && <p className="text-xs text-destructive">{errors.cityId.message}</p>}
                </div>

                {/* Preferred date */}
                <div className="space-y-2">
                  <Label htmlFor="preferredDate" className="font-semibold">Fecha preferida (opcional)</Label>
                  <Input
                    id="preferredDate"
                    type="date"
                    {...form.register("preferredDate")}
                    min={new Date().toISOString().split("T")[0]}
                  />
                </div>

                {/* Urgency */}
                <div className="space-y-3">
                  <Label className="font-semibold">Urgencia</Label>
                  <RadioGroup
                    value={watch("urgency") ?? "medium"}
                    onValueChange={v => setValue("urgency", v as any)}
                    className="grid grid-cols-3 gap-3"
                  >
                    {URGENCY_OPTIONS.map(opt => (
                      <div key={opt.value}>
                        <RadioGroupItem value={opt.value} id={`urgency-${opt.value}`} className="sr-only" />
                        <Label
                          htmlFor={`urgency-${opt.value}`}
                          className={`cursor-pointer flex flex-col items-center gap-2 p-4 rounded-xl border text-center transition-all ${watch("urgency") === opt.value ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-border hover:border-primary/40"}`}
                        >
                          <div className={`${watch("urgency") === opt.value ? "text-primary" : "text-muted-foreground"}`}>{opt.icon}</div>
                          <span className="text-xs font-semibold">{opt.label}</span>
                          <span className="text-[10px] text-muted-foreground">{opt.desc}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
              </div>
            )}

            {/* ----------------------------------------------------------------
                Step 4: Contact info
            ---------------------------------------------------------------- */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Tus datos de contacto</h1>
                </div>

                <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl text-sm text-primary">
                  🔒 Tus datos están protegidos. Solo se comparten con profesionales verificados.
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactName" className="font-semibold">Nombre completo <span className="text-destructive">*</span></Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="contactName" placeholder="Tu nombre" className={`pl-9 ${errors.contactName ? "border-destructive" : ""}`} {...form.register("contactName")} />
                  </div>
                  {errors.contactName && <p className="text-xs text-destructive">{errors.contactName.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactEmail" className="font-semibold">Email <span className="text-destructive">*</span></Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="contactEmail" type="email" placeholder="tu@email.com" className={`pl-9 ${errors.contactEmail ? "border-destructive" : ""}`} {...form.register("contactEmail")} />
                  </div>
                  {errors.contactEmail && <p className="text-xs text-destructive">{errors.contactEmail.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactPhone" className="font-semibold">Teléfono <span className="text-destructive">*</span></Label>
                  <InputGroup className={errors.contactPhone ? "border-destructive" : ""}>
                    <InputGroupAddon>
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <InputGroupText>+34</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      id="contactPhone"
                      type="tel"
                      inputMode="numeric"
                      placeholder="600 000 000"
                      maxLength={13}
                      {...form.register("contactPhone")}
                    />
                  </InputGroup>
                  {errors.contactPhone && <p className="text-xs text-destructive">{errors.contactPhone.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactPhoneAlt" className="font-semibold">Teléfono alternativo</Label>
                  <InputGroup className={errors.contactPhoneAlt ? "border-destructive" : ""}>
                    <InputGroupAddon>
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <InputGroupText>+34</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      id="contactPhoneAlt"
                      type="tel"
                      inputMode="numeric"
                      placeholder="611 111 111"
                      maxLength={13}
                      {...form.register("contactPhoneAlt")}
                    />
                  </InputGroup>
                  {errors.contactPhoneAlt && <p className="text-xs text-destructive">{errors.contactPhoneAlt.message}</p>}
                  <p className="text-xs text-muted-foreground">Opcional. Puedes dejar un segundo numero de contacto.</p>
                </div>
              </div>
            )}

            {/* ----------------------------------------------------------------
                Step 5: Review
            ---------------------------------------------------------------- */}
            {step === 5 && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-2xl font-bold mb-1" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>Revisa tu solicitud</h1>
                  <p className="text-muted-foreground">Confirma los datos antes de enviar</p>
                </div>

                <div className="space-y-4">
                  {[
                    { label: "Servicio", value: `${selectedCategoryName} › ${selectedSubcategoryName}` },
                    { label: "Título", value: watch("title") },
                    { label: "Descripción", value: watch("description") },
                    { label: "Ciudad", value: selectedCityName },
                    { label: "Urgencia", value: URGENCY_OPTIONS.find(o => o.value === watch("urgency"))?.label ?? "Normal" },
                    { label: "Nombre", value: watch("contactName") },
                    { label: "Email", value: watch("contactEmail") },
                    ...(watch("contactPhoneAlt")
                      ? [{ label: "Tel. alternativo", value: formatSpanishPhoneDisplay(watch("contactPhoneAlt") ?? "") }]
                      : []),
                    { label: "Tel?fono", value: formatSpanishPhoneDisplay(watch("contactPhone")) },
                  ].map(item => (
                    <div key={item.label} className="flex gap-3 p-4 rounded-xl bg-secondary/50 border border-border/60">
                      <span className="text-xs font-semibold text-muted-foreground w-24 shrink-0 pt-0.5">{item.label}</span>
                      <span className="text-sm">{item.value}</span>
                    </div>
                  ))}
                </div>

                {createRequest.error && (
                  <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-sm text-destructive">
                    {createRequest.error.message}
                  </div>
                )}
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-border/60">
              <Button
                type="button"
                variant="ghost"
                onClick={goBack}
                disabled={step === 1}
                className="text-muted-foreground"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Atrás
              </Button>

              {step < 5 ? (
                <Button type="button" onClick={goNext} className="shadow-brand">
                  Siguiente
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={createRequest.isPending}
                  className="shadow-brand"
                >
                  {createRequest.isPending ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enviando...</>
                  ) : (
                    <>Enviar solicitud <ChevronRight className="ml-2 h-4 w-4" /></>
                  )}
                </Button>
              )}
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}
