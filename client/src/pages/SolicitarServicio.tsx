import { trpc } from "@/lib/trpc";
import { zodResolver } from "@hookform/resolvers/zod";
import { addMonths } from "date-fns";
import {
  buildContactNameSchema,
  buildEmailSchema,
  contactPreferenceSchema,
  getContactPreferenceLabel,
} from "@shared/contact";
import { formatSpanishPhoneDisplay, isValidSpanishPhone, toSpanishE164 } from "@shared/phone";
import {
  formatDateInputValue,
  formatDeadlineDate,
  formatDeadlineRange,
  getRequestDeadlineBounds,
  isValidDateInputValue,
  parseDateInputValue,
} from "@shared/request-deadline";
import { isValidSpanishPostalCode, MOVING_CATEGORY_SLUG } from "@shared/request-routing";
import {
  REQUEST_IMAGE_ALLOWED_MIME_TYPES,
  REQUEST_IMAGE_MAX_BYTES,
  REQUEST_IMAGE_MAX_COUNT,
  REQUEST_IMAGE_MAX_TOTAL_BYTES,
} from "@shared/request-images";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  MessageCircleMore,
  Phone,
  Search,
  User,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useSearch } from "wouter";
import { z } from "zod";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { Calendar as DateCalendar } from "../components/ui/calendar";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "../components/ui/input-otp";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "../components/ui/input-group";
import { Label } from "../components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { Textarea } from "../components/ui/textarea";

const wizardSchema = z
  .object({
    categoryId: z
      .number({
        error: issue => (issue.input === undefined ? "Selecciona una categoria" : "Selecciona una categoria"),
      })
      .min(1, "Selecciona una categoria"),
    subcategoryId: z
      .number({
        error: issue => (issue.input === undefined ? "Selecciona un servicio" : "Selecciona un servicio"),
      })
      .min(1, "Selecciona un servicio"),
    title: z.string().min(5, "El titulo debe tener al menos 5 caracteres").max(200),
    description: z.string().min(10, "Describe tu necesidad con al menos 10 caracteres"),
    cityId: z
      .number({
        error: issue => (issue.input === undefined ? "Selecciona una ciudad" : "Selecciona una ciudad"),
      })
      .min(1, "Selecciona una ciudad"),
    fromCity: z.string().optional(),
    fromPostalCode: z.string().optional().refine(value => !value || isValidSpanishPostalCode(value), "Introduce un codigo postal espanol valido"),
    toCity: z.string().optional(),
    toPostalCode: z.string().optional().refine(value => !value || isValidSpanishPostalCode(value), "Introduce un codigo postal espanol valido"),
    deadlineStartDate: z
      .string({
        error: issue => (issue.input === undefined ? "Selecciona la fecha inicial" : "Selecciona la fecha inicial"),
      })
      .min(1, "Selecciona la fecha inicial")
      .refine(isValidDateInputValue, "Selecciona una fecha valida"),
    deadlineEndDate: z
      .string({
        error: issue => (issue.input === undefined ? "Selecciona la fecha final" : "Selecciona la fecha final"),
      })
      .min(1, "Selecciona la fecha final")
      .refine(isValidDateInputValue, "Selecciona una fecha valida"),
    contactName: buildContactNameSchema("Introduce tu nombre completo", "Introduce un nombre valido"),
    contactEmail: buildEmailSchema("Introduce un email valido"),
    contactEmailConfirm: buildEmailSchema("Introduce un email valido"),
    contactPreference: contactPreferenceSchema,
    contactPhone: z
      .string({
        error: issue => (issue.input === undefined ? "Introduce un telefono espanol valido (+34)" : "Introduce un telefono espanol valido (+34)"),
      })
      .min(1, "Introduce un telefono espanol valido (+34)")
      .refine(v => isValidSpanishPhone(v), "Introduce un telefono espanol valido (+34)"),
    contactPhoneAlt: z.string().optional().refine(v => !v || isValidSpanishPhone(v), "Introduce un telefono espanol valido (+34)"),
    phoneVerificationToken: z.string().min(1, "Debes verificar tu telefono por SMS."),
    honeypot: z.string().max(0).optional(),
  })
  .superRefine((data, ctx) => {
    const { minDate, maxDate } = getRequestDeadlineBounds();

    if (data.deadlineStartDate && (data.deadlineStartDate < minDate || data.deadlineStartDate > maxDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deadlineStartDate"],
        message: "La fecha inicial debe estar dentro de los proximos 6 meses.",
      });
    }

    if (data.deadlineEndDate && (data.deadlineEndDate < minDate || data.deadlineEndDate > maxDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deadlineEndDate"],
        message: "La fecha final debe estar dentro de los proximos 6 meses.",
      });
    }

    if (
      data.deadlineStartDate &&
      data.deadlineEndDate &&
      isValidDateInputValue(data.deadlineStartDate) &&
      isValidDateInputValue(data.deadlineEndDate) &&
      data.deadlineEndDate < data.deadlineStartDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deadlineEndDate"],
        message: "La fecha final no puede ser anterior a la fecha inicial.",
      });
    }

    if (data.contactEmail !== data.contactEmailConfirm) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contactEmailConfirm"],
        message: "Los emails no coinciden.",
      });
    }
  });

type WizardData = z.infer<typeof wizardSchema>;
type PendingImage = { file: File; previewUrl: string };

const STEPS = [
  { id: 1, label: "Servicio" },
  { id: 2, label: "Detalles" },
  { id: 3, label: "Ubicacion" },
  { id: 4, label: "Contacto" },
  { id: 5, label: "Revision" },
];

const CONTACT_PREFERENCE_OPTIONS = [
  { value: "email", label: "Email", icon: <Mail className="h-4 w-4" /> },
  { value: "phone", label: "Llamada", icon: <Phone className="h-4 w-4" /> },
  { value: "whatsapp", label: "WhatsApp", icon: <MessageCircleMore className="h-4 w-4" /> },
] as const;

const formatBytes = (value: number) =>
  value >= 1024 * 1024 ? `${(value / (1024 * 1024)).toFixed(1)} MB` : `${Math.ceil(value / 1024)} KB`;

const fileToBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.readAsDataURL(file);
  });

const isCalendarDateBeforeValue = (date: Date, value: string) => formatDateInputValue(date) < value;
const isCalendarDateAfterValue = (date: Date, value: string) => formatDateInputValue(date) > value;

export default function SolicitarServicio() {
  const utils = trpc.useUtils();
  const searchString = useSearch();
  const [, navigate] = useLocation();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [step, setStep] = useState(1);
  const [citySearch, setCitySearch] = useState("");
  const [selectedCityName, setSelectedCityName] = useState("");
  const [destinationCitySearch, setDestinationCitySearch] = useState("");
  const [selectedDestinationCityName, setSelectedDestinationCityName] = useState("");
  const [selectedCategoryName, setSelectedCategoryName] = useState("");
  const [selectedSubcategoryName, setSelectedSubcategoryName] = useState("");
  const [selectedImages, setSelectedImages] = useState<PendingImage[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isDeadlineStartOpen, setIsDeadlineStartOpen] = useState(false);
  const [isDeadlineEndOpen, setIsDeadlineEndOpen] = useState(false);
  const [submissionPhase, setSubmissionPhase] = useState<"idle" | "uploading" | "prefetching">("idle");
  const [smsVerificationToken, setSmsVerificationToken] = useState("");
  const [smsRequestedPhone, setSmsRequestedPhone] = useState<string | null>(null);
  const [smsCode, setSmsCode] = useState("");
  const [smsFeedback, setSmsFeedback] = useState<string | null>(null);
  const [smsError, setSmsError] = useState<string | null>(null);
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);

  const params = useMemo(() => new URLSearchParams(searchString), [searchString]);
  const preCategory = params.get("categoria") ? parseInt(params.get("categoria")!, 10) : undefined;
  const preSubcategory = params.get("subcategoria") ? parseInt(params.get("subcategoria")!, 10) : undefined;

  const form = useForm<WizardData>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      categoryId: preCategory,
      subcategoryId: preSubcategory,
      fromCity: "",
      fromPostalCode: "",
      toCity: "",
      toPostalCode: "",
      deadlineStartDate: "",
      deadlineEndDate: "",
      contactEmailConfirm: "",
      contactPreference: "phone",
      contactPhoneAlt: "",
      phoneVerificationToken: "",
      honeypot: "",
    },
  });

  const {
    watch,
    clearErrors,
    setError,
    setValue,
    formState: { errors },
  } = form;
  const watchedCategoryId = watch("categoryId");
  const watchedSubcategoryId = watch("subcategoryId");
  const watchedCityId = watch("cityId");
  const watchedToCity = watch("toCity");
  const watchedDeadlineStartDate = watch("deadlineStartDate");
  const watchedDeadlineEndDate = watch("deadlineEndDate");
  const watchedContactPhone = watch("contactPhone");
  const { minDate, maxDate } = getRequestDeadlineBounds();
  const minDeadlineDate = parseDateInputValue(minDate) ?? new Date();
  const maxDeadlineDate = parseDateInputValue(maxDate) ?? addMonths(new Date(), 6);
  const deadlineStartDateValue = parseDateInputValue(watchedDeadlineStartDate);
  const deadlineEndDateValue = parseDateInputValue(watchedDeadlineEndDate);
  const deadlineSummary = formatDeadlineRange(
    deadlineStartDateValue,
    deadlineEndDateValue
  );
  const normalizedWatchedContactPhone = watchedContactPhone && isValidSpanishPhone(watchedContactPhone)
    ? toSpanishE164(watchedContactPhone)
    : null;

  const { data: categories } = trpc.categories.list.useQuery();
  const { data: subcategoryData } = trpc.categories.listSubcategories.useQuery(
    { categoryId: watchedCategoryId! },
    { enabled: !!watchedCategoryId }
  );
  const { data: cities } = trpc.cities.search.useQuery(
    { query: citySearch },
    { enabled: citySearch.length >= 2 }
  );
  const { data: destinationCities } = trpc.cities.search.useQuery(
    { query: destinationCitySearch },
    { enabled: destinationCitySearch.length >= 2 }
  );
  const uploadImage = trpc.requests.uploadImage.useMutation();
  const createRequest = trpc.requests.create.useMutation();
  const startPhoneVerification = trpc.phoneVerification.start.useMutation({
    onSuccess: data => {
      setSmsVerificationToken(data.verificationToken);
      setSmsRequestedPhone(data.phone);
      setSmsCode("");
      setSmsError(null);
      setSmsFeedback("Te hemos enviado un codigo por SMS. Introducelo para confirmar tu telefono.");
      setValue("phoneVerificationToken", "", { shouldDirty: true, shouldValidate: true });
    },
    onError: error => {
      setSmsError(error.message);
      setSmsFeedback(null);
    },
  });
  const verifyPhoneCode = trpc.phoneVerification.verify.useMutation({
    onSuccess: data => {
      setValue("phoneVerificationToken", data.verificationToken, { shouldDirty: true, shouldValidate: true });
      setVerifiedPhone(data.phone);
      setSmsError(null);
      setSmsFeedback("Telefono verificado correctamente.");
    },
    onError: error => {
      setSmsError(error.message);
      setSmsFeedback(null);
    },
  });

  useEffect(() => {
    if (!preCategory || !categories) return;
    const category = categories.find(item => item.id === preCategory);
    if (category) setSelectedCategoryName(category.name);
  }, [categories, preCategory]);

  useEffect(() => {
    if (!preSubcategory || !subcategoryData) return;
    const subcategory = subcategoryData.find(item => item.id === preSubcategory);
    if (!subcategory) return;
    setSelectedSubcategoryName(subcategory.name);
    setStep(2);
  }, [preSubcategory, subcategoryData]);

  const selectedCategory = categories?.find(item => item.id === watchedCategoryId);
  const isMovingRequest = selectedCategory?.slug === MOVING_CATEGORY_SLUG;

  useEffect(() => {
    if (isMovingRequest) return;
    setValue("fromCity", "");
    setValue("fromPostalCode", "");
    setValue("toCity", "");
    setValue("toPostalCode", "");
    setSelectedDestinationCityName("");
    setDestinationCitySearch("");
  }, [isMovingRequest, setValue]);

  useEffect(() => {
    if (!smsRequestedPhone && !verifiedPhone) return;
    const referencePhone = verifiedPhone ?? smsRequestedPhone;
    if (normalizedWatchedContactPhone === referencePhone) return;

    setVerifiedPhone(null);
    setSmsRequestedPhone(null);
    setSmsVerificationToken("");
    setSmsCode("");
    setSmsFeedback(null);
    setSmsError(null);
    setValue("phoneVerificationToken", "", { shouldDirty: true, shouldValidate: true });
  }, [normalizedWatchedContactPhone, setValue, smsRequestedPhone, verifiedPhone]);

  const selectedImagesTotalBytes = selectedImages.reduce((sum, image) => sum + image.file.size, 0);
  const progressPct = ((step - 1) / (STEPS.length - 1)) * 100;

  const handleImageSelection = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    const nextImages = [...selectedImages];
    let totalBytes = selectedImagesTotalBytes;
    let nextError: string | null = null;

    for (const file of files) {
      if (!REQUEST_IMAGE_ALLOWED_MIME_TYPES.includes(file.type as (typeof REQUEST_IMAGE_ALLOWED_MIME_TYPES)[number])) {
        nextError = "Solo se permiten imagenes JPG, PNG o WebP.";
        continue;
      }
      if (file.size > REQUEST_IMAGE_MAX_BYTES) {
        nextError = `Cada imagen debe pesar como maximo ${formatBytes(REQUEST_IMAGE_MAX_BYTES)}.`;
        continue;
      }
      if (nextImages.length >= REQUEST_IMAGE_MAX_COUNT) {
        nextError = `Puedes adjuntar hasta ${REQUEST_IMAGE_MAX_COUNT} imagenes.`;
        break;
      }
      if (totalBytes + file.size > REQUEST_IMAGE_MAX_TOTAL_BYTES) {
        nextError = `El total de imagenes no puede superar ${formatBytes(REQUEST_IMAGE_MAX_TOTAL_BYTES)}.`;
        break;
      }

      nextImages.push({ file, previewUrl: URL.createObjectURL(file) });
      totalBytes += file.size;
    }

    setSelectedImages(nextImages);
    setImageError(nextError);
    event.target.value = "";
  };

  const removeSelectedImage = (target: PendingImage) => {
    URL.revokeObjectURL(target.previewUrl);
    setSelectedImages(current => current.filter(image => image.previewUrl !== target.previewUrl));
  };

  const goNext = async () => {
    if (step === 3 && isMovingRequest) {
      clearErrors(["fromPostalCode", "toCity", "toPostalCode"]);
      let hasMovingErrors = false;

      if (!watch("fromPostalCode") || !isValidSpanishPostalCode(watch("fromPostalCode") ?? "")) {
        setError("fromPostalCode", { type: "manual", message: "Introduce un codigo postal espanol valido" });
        hasMovingErrors = true;
      }

      if (!watch("toCity")) {
        setError("toCity", { type: "manual", message: "Selecciona una ciudad de destino" });
        hasMovingErrors = true;
      }

      if (!watch("toPostalCode") || !isValidSpanishPostalCode(watch("toPostalCode") ?? "")) {
        setError("toPostalCode", { type: "manual", message: "Introduce un codigo postal espanol valido" });
        hasMovingErrors = true;
      }

      if (hasMovingErrors) return;
    }

    const fields =
      step === 1
        ? ["categoryId", "subcategoryId"]
        : step === 2
          ? ["title", "description"]
          : step === 3
            ? (isMovingRequest
                ? ["cityId", "fromCity", "fromPostalCode", "toCity", "toPostalCode", "deadlineStartDate", "deadlineEndDate"]
                : ["cityId", "deadlineStartDate", "deadlineEndDate"])
            : ["contactName", "contactEmail", "contactEmailConfirm", "contactPreference", "contactPhone", "contactPhoneAlt", "phoneVerificationToken"];
    const valid = await form.trigger(fields as (keyof WizardData)[]);
    if (step === 4 && !watch("phoneVerificationToken")) {
      setError("phoneVerificationToken", { type: "manual", message: "Debes verificar tu telefono por SMS." });
      return;
    }
    if (valid) setStep(current => Math.min(current + 1, 5));
  };

  const goBack = () => setStep(current => Math.max(current - 1, 1));

  const onSubmit = async (data: WizardData) => {
    setSubmissionPhase("uploading");
    const imageTokens: string[] = [];
    for (const image of selectedImages) {
      const uploaded = await uploadImage.mutateAsync({
        originalName: image.file.name,
        contentBase64: await fileToBase64(image.file),
      });
      imageTokens.push(uploaded.uploadToken);
    }

    const { contactEmailConfirm: _contactEmailConfirm, ...payload } = data;

    const createdRequest = await createRequest.mutateAsync({
      ...payload,
      contactPhone: toSpanishE164(data.contactPhone),
      contactPhoneAlt: data.contactPhoneAlt ? toSpanishE164(data.contactPhoneAlt) : undefined,
      imageTokens,
    });

    setSubmissionPhase("prefetching");
    await utils.requests.getById.fetch({ id: createdRequest.id });
    navigate(`/solicitud/${createdRequest.id}`);
  };

  const isSubmitting = createRequest.isPending || uploadImage.isPending || submissionPhase === "prefetching";

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />

      {isSubmitting ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-sm rounded-2xl border border-border/60 bg-background p-6 text-center shadow-soft">
            <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-primary" />
            <h2 className="text-lg font-semibold">Enviando solicitud</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Estamos procesando tu pedido. En unos segundos te mostraremos la confirmacion.
            </p>
          </div>
        </div>
      ) : null}

      <div className="sticky top-16 z-40 border-b border-border/60 bg-background/95 backdrop-blur-sm">
        <div className="container py-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Solicitar servicio</h2>
            <span className="text-xs text-muted-foreground">Paso {step} de {STEPS.length}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary transition-all duration-500 ease-out" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="mt-2 hidden items-center justify-between sm:flex">
            {STEPS.map(item => (
              <div
                key={item.id}
                className={`text-xs font-medium transition-colors ${
                  item.id === step ? "text-primary" : item.id < step ? "text-muted-foreground" : "text-muted-foreground/40"
                }`}
              >
                {item.id < step ? <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-primary" /> : null}
                {item.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <main className="flex-1 py-8 md:py-12">
        <div className="container max-w-2xl">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <input type="text" {...form.register("honeypot")} className="hidden" tabIndex={-1} autoComplete="off" />

            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h1 className="mb-1 text-2xl font-bold">Que servicio necesitas?</h1>
                  <p className="text-muted-foreground">Elige la categoria y el tipo de servicio</p>
                </div>

                <div>
                  <Label className="mb-3 block text-sm font-semibold">Categoria <span className="text-destructive">*</span></Label>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {categories?.map(category => (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => {
                          setValue("categoryId", category.id);
                          setValue("subcategoryId", undefined as never);
                          setSelectedCategoryName(category.name);
                          setSelectedSubcategoryName("");
                        }}
                        className={`rounded-xl border p-4 text-left transition-all ${
                          watchedCategoryId === category.id
                            ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                            : "border-border hover:border-primary/40 hover:bg-secondary/60"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Wrench className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">{category.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                  {errors.categoryId && <p className="mt-2 text-xs text-destructive">{errors.categoryId.message}</p>}
                </div>

                {watchedCategoryId && subcategoryData && (
                  <div>
                    <Label className="mb-3 block text-sm font-semibold">Tipo de servicio <span className="text-destructive">*</span></Label>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {subcategoryData.map(subcategory => (
                        <button
                          key={subcategory.id}
                          type="button"
                          onClick={() => {
                            setValue("subcategoryId", subcategory.id);
                            setSelectedSubcategoryName(subcategory.name);
                          }}
                          className={`flex items-center justify-between rounded-xl border p-4 text-left transition-all ${
                            watchedSubcategoryId === subcategory.id
                              ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                              : "border-border hover:border-primary/40 hover:bg-secondary/60"
                          }`}
                        >
                          <span className="text-sm font-medium">{subcategory.name}</span>
                          {watchedSubcategoryId === subcategory.id ? <CheckCircle2 className="h-4 w-4 text-primary" /> : null}
                        </button>
                      ))}
                    </div>
                    {errors.subcategoryId && <p className="mt-2 text-xs text-destructive">{errors.subcategoryId.message}</p>}
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h1 className="mb-1 text-2xl font-bold">Describe tu necesidad</h1>
                  <p className="text-muted-foreground">Cuanto mas detallado, mejores propuestas recibiras</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title" className="font-semibold">Titulo de la solicitud <span className="text-destructive">*</span></Label>
                  <Input
                    id="title"
                    placeholder="Ej: Necesito fontanero para cambiar grifo de cocina"
                    {...form.register("title")}
                    className={errors.title ? "border-destructive" : ""}
                  />
                  {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="font-semibold">Descripcion detallada <span className="text-destructive">*</span></Label>
                  <Textarea
                    id="description"
                    rows={5}
                    placeholder="Describe el trabajo que necesitas: que hay que hacer, dimensiones, acceso, materiales o cualquier detalle util."
                    {...form.register("description")}
                    className={errors.description ? "border-destructive" : ""}
                  />
                  {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
                  <p className="text-xs text-muted-foreground">Minimo 10 caracteres</p>
                </div>

                <div className="space-y-3 rounded-xl border border-border/60 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">Imagenes del trabajo</p>
                      <p className="text-xs text-muted-foreground">
                        Hasta {REQUEST_IMAGE_MAX_COUNT} imagenes, {formatBytes(REQUEST_IMAGE_MAX_BYTES)} por archivo y {formatBytes(REQUEST_IMAGE_MAX_TOTAL_BYTES)} en total.
                      </p>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                      <ImagePlus className="mr-2 h-4 w-4" />
                      Anadir
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={REQUEST_IMAGE_ALLOWED_MIME_TYPES.join(",")}
                      multiple
                      className="hidden"
                      onChange={handleImageSelection}
                    />
                  </div>

                  {imageError && <p className="text-sm text-destructive">{imageError}</p>}

                  {selectedImages.length > 0 ? (
                    <div className="space-y-2 rounded-xl border border-border/60 bg-secondary/20 p-3">
                      {selectedImages.map((image, index) => (
                        <div key={image.previewUrl} className="flex items-center justify-between gap-3 text-sm">
                          <button
                            type="button"
                            onClick={() => window.open(image.previewUrl, "_blank", "noopener,noreferrer")}
                            className="font-medium text-primary underline-offset-2 hover:underline"
                          >
                            Imagen {index + 1}
                          </button>
                          <span className="flex-1 truncate text-muted-foreground">{image.file.name}</span>
                          <span className="text-xs text-muted-foreground">{formatBytes(image.file.size)}</span>
                          <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeSelectedImage(image)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-border/80 p-4 text-center text-sm text-muted-foreground">
                      Anade fotos para que los profesionales entiendan mejor el trabajo.
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h1 className="mb-1 text-2xl font-bold">Donde y cuando?</h1>
                  <p className="text-muted-foreground">Indica la ubicacion y disponibilidad</p>
                </div>

                {!isMovingRequest ? (
                  <div className="space-y-2">
                    <Label className="font-semibold">Ciudad <span className="text-destructive">*</span></Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        placeholder="Buscar ciudad..."
                        value={citySearch}
                        onChange={event => setCitySearch(event.target.value)}
                        className="pl-9"
                      />
                    </div>
                    {citySearch.length >= 2 && cities && (
                      <div className="overflow-hidden rounded-xl border border-border/60">
                        {cities.map(city => (
                          <button
                            key={city.id}
                            type="button"
                            onClick={() => {
                              setValue("cityId", city.id);
                              setSelectedCityName(`${city.name}, ${city.province ?? city.community}`);
                              setCitySearch("");
                            }}
                            className="flex w-full items-center gap-2 border-b border-border/60 px-4 py-3 text-left last:border-0"
                          >
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span>{city.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {watchedCityId && selectedCityName ? <p className="text-sm text-primary">{selectedCityName}</p> : null}
                    {errors.cityId ? <p className="text-xs text-destructive">{errors.cityId.message}</p> : null}
                  </div>
                ) : (
                  <div className="space-y-4 rounded-xl border border-border/60 p-4">
                    <div>
                      <h2 className="font-semibold">Origen y destino</h2>
                      <p className="text-sm text-muted-foreground">
                        Solo pedimos ciudad y codigo postal para que el profesional pueda evaluar el servicio.
                      </p>
                    </div>

                    <div className="space-y-4 rounded-xl border border-border/60 bg-secondary/20 p-4">
                      <div>
                        <h3 className="text-sm font-semibold">Origen</h3>
                        <p className="text-xs text-muted-foreground">Selecciona la ciudad de origen e informa su codigo postal.</p>
                      </div>

                      <div className="space-y-2">
                        <Label className="font-semibold">Ciudad de origen <span className="text-destructive">*</span></Label>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            placeholder="Buscar ciudad de origen..."
                            value={citySearch}
                            onChange={event => setCitySearch(event.target.value)}
                            className="pl-9"
                          />
                        </div>
                        {citySearch.length >= 2 && cities ? (
                          <div className="overflow-hidden rounded-xl border border-border/60">
                            {cities.map(city => (
                              <button
                                key={city.id}
                                type="button"
                                onClick={() => {
                                  setValue("cityId", city.id);
                                  setValue("fromCity", city.name);
                                  setSelectedCityName(`${city.name}, ${city.province ?? city.community}`);
                                  setCitySearch("");
                                }}
                                className="flex w-full items-center gap-2 border-b border-border/60 px-4 py-3 text-left last:border-0"
                              >
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <span>{city.name}</span>
                              </button>
                            ))}
                          </div>
                        ) : null}
                        {watchedCityId && selectedCityName ? <p className="text-sm text-primary">{selectedCityName}</p> : null}
                        {errors.cityId ? <p className="text-xs text-destructive">{errors.cityId.message}</p> : null}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="fromPostalCode" className="font-semibold">Codigo postal de origen <span className="text-destructive">*</span></Label>
                        <Input
                          id="fromPostalCode"
                          inputMode="numeric"
                          maxLength={5}
                          placeholder="28001"
                          {...form.register("fromPostalCode")}
                        />
                        {errors.fromPostalCode ? <p className="text-xs text-destructive">{errors.fromPostalCode.message}</p> : null}
                      </div>
                    </div>

                    <div className="space-y-4 rounded-xl border border-border/60 bg-secondary/20 p-4">
                      <div>
                        <h3 className="text-sm font-semibold">Destino</h3>
                        <p className="text-xs text-muted-foreground">Selecciona la ciudad de destino e informa su codigo postal.</p>
                      </div>

                      <div className="space-y-2">
                        <Label className="font-semibold">Ciudad de destino <span className="text-destructive">*</span></Label>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            placeholder="Buscar ciudad de destino..."
                            value={destinationCitySearch}
                            onChange={event => setDestinationCitySearch(event.target.value)}
                            className="pl-9"
                          />
                        </div>
                        {destinationCitySearch.length >= 2 && destinationCities ? (
                          <div className="overflow-hidden rounded-xl border border-border/60">
                            {destinationCities.map(city => (
                              <button
                                key={city.id}
                                type="button"
                                onClick={() => {
                                  setValue("toCity", city.name);
                                  setSelectedDestinationCityName(`${city.name}, ${city.province ?? city.community}`);
                                  setDestinationCitySearch("");
                                }}
                                className="flex w-full items-center gap-2 border-b border-border/60 px-4 py-3 text-left last:border-0"
                              >
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <span>{city.name}</span>
                              </button>
                            ))}
                          </div>
                        ) : null}
                        {selectedDestinationCityName ? <p className="text-sm text-primary">{selectedDestinationCityName}</p> : null}
                        {!selectedDestinationCityName && watchedToCity ? <p className="text-sm text-primary">{watchedToCity}</p> : null}
                        {errors.toCity ? <p className="text-xs text-destructive">{errors.toCity.message}</p> : null}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="toPostalCode" className="font-semibold">Codigo postal de destino <span className="text-destructive">*</span></Label>
                        <Input
                          id="toPostalCode"
                          inputMode="numeric"
                          maxLength={5}
                          placeholder="08001"
                          {...form.register("toPostalCode")}
                        />
                        {errors.toPostalCode ? <p className="text-xs text-destructive">{errors.toPostalCode.message}</p> : null}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label className="font-semibold">Plazo del pedido <span className="text-destructive">*</span></Label>
                    <p className="text-xs text-muted-foreground">Maximo hasta {maxDate.split("-").reverse().join("/")}</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Desde</Label>
                      <Popover open={isDeadlineStartOpen} onOpenChange={setIsDeadlineStartOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            className={`w-full justify-between text-left font-normal ${!deadlineStartDateValue ? "text-muted-foreground" : ""}`}
                          >
                            <span>{deadlineStartDateValue ? formatDeadlineDate(deadlineStartDateValue) : "Selecciona fecha inicial"}</span>
                            <CalendarDays className="h-4 w-4" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <DateCalendar
                            mode="single"
                            selected={deadlineStartDateValue}
                            defaultMonth={deadlineStartDateValue ?? minDeadlineDate}
                            onSelect={date => {
                              if (!date) return;
                              const nextValue = formatDateInputValue(date);
                              setValue("deadlineStartDate", nextValue, { shouldDirty: true, shouldValidate: true });
                              if (watchedDeadlineEndDate && watchedDeadlineEndDate < nextValue) {
                                setValue("deadlineEndDate", "", { shouldDirty: true, shouldValidate: true });
                              }
                              setIsDeadlineStartOpen(false);
                            }}
                            disabled={date => isCalendarDateBeforeValue(date, minDate) || isCalendarDateAfterValue(date, maxDate)}
                            startMonth={minDeadlineDate}
                            endMonth={maxDeadlineDate}
                            captionLayout="dropdown"
                          />
                        </PopoverContent>
                      </Popover>
                      {errors.deadlineStartDate ? <p className="text-xs text-destructive">{errors.deadlineStartDate.message}</p> : null}
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Hasta</Label>
                      <Popover open={isDeadlineEndOpen} onOpenChange={setIsDeadlineEndOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            className={`w-full justify-between text-left font-normal ${!deadlineEndDateValue ? "text-muted-foreground" : ""}`}
                          >
                            <span>{deadlineEndDateValue ? formatDeadlineDate(deadlineEndDateValue) : "Selecciona fecha final"}</span>
                            <CalendarDays className="h-4 w-4" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <DateCalendar
                            mode="single"
                            selected={deadlineEndDateValue}
                            defaultMonth={deadlineEndDateValue ?? deadlineStartDateValue ?? minDeadlineDate}
                            onSelect={date => {
                              if (!date) return;
                              setValue("deadlineEndDate", formatDateInputValue(date), { shouldDirty: true, shouldValidate: true });
                              setIsDeadlineEndOpen(false);
                            }}
                            disabled={date =>
                              isCalendarDateBeforeValue(date, watchedDeadlineStartDate || minDate) ||
                              isCalendarDateAfterValue(date, maxDate)
                            }
                            startMonth={deadlineStartDateValue ?? minDeadlineDate}
                            endMonth={maxDeadlineDate}
                            captionLayout="dropdown"
                          />
                        </PopoverContent>
                      </Popover>
                      {errors.deadlineEndDate ? <p className="text-xs text-destructive">{errors.deadlineEndDate.message}</p> : null}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Indica el intervalo en el que te gustaria realizar el trabajo.
                  </p>
                </div>

              </div>
            )}

            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h1 className="mb-1 text-2xl font-bold">Tus datos de contacto</h1>
                  <p className="text-muted-foreground">Solo los profesionales que desbloqueen tu solicitud veran esta informacion.</p>
                </div>

                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-primary">
                  Tus datos estan protegidos. Solo se comparten con profesionales verificados.
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactName" className="font-semibold">Nombre completo <span className="text-destructive">*</span></Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="contactName" {...form.register("contactName")} className={`pl-9 ${errors.contactName ? "border-destructive" : ""}`} />
                  </div>
                  {errors.contactName && <p className="text-xs text-destructive">{errors.contactName.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactEmail" className="font-semibold">Email <span className="text-destructive">*</span></Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="contactEmail" type="email" {...form.register("contactEmail")} className={`pl-9 ${errors.contactEmail ? "border-destructive" : ""}`} />
                  </div>
                  {errors.contactEmail && <p className="text-xs text-destructive">{errors.contactEmail.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactEmailConfirm" className="font-semibold">Confirmar email <span className="text-destructive">*</span></Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="contactEmailConfirm" type="email" {...form.register("contactEmailConfirm")} className={`pl-9 ${errors.contactEmailConfirm ? "border-destructive" : ""}`} />
                  </div>
                  {errors.contactEmailConfirm && <p className="text-xs text-destructive">{errors.contactEmailConfirm.message}</p>}
                </div>

                <div className="space-y-3">
                  <Label className="font-semibold">Forma preferida de contacto <span className="text-destructive">*</span></Label>
                  <RadioGroup
                    value={watch("contactPreference")}
                    onValueChange={value => setValue("contactPreference", value as WizardData["contactPreference"], { shouldDirty: true, shouldValidate: true })}
                    className="grid gap-3 sm:grid-cols-3"
                  >
                    {CONTACT_PREFERENCE_OPTIONS.map(option => (
                      <div key={option.value}>
                        <RadioGroupItem value={option.value} id={`contactPreference-${option.value}`} className="sr-only" />
                        <Label
                          htmlFor={`contactPreference-${option.value}`}
                          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border p-4 text-sm transition-all ${
                            watch("contactPreference") === option.value
                              ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                              : "border-border hover:border-primary/40"
                          }`}
                        >
                          {option.icon}
                          <span className="font-medium">{option.label}</span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactPhone" className="font-semibold">Telefono principal <span className="text-destructive">*</span></Label>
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
                  <p className="text-xs text-muted-foreground">Solo aceptamos telefonos de Espana. El prefijo +34 es fijo.</p>
                </div>

                <div className="space-y-3 rounded-xl border border-border/60 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">Verificacion por SMS <span className="text-destructive">*</span></p>
                      <p className="text-xs text-muted-foreground">Debes confirmar tu telefono antes de enviar la solicitud.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!normalizedWatchedContactPhone || startPhoneVerification.isPending}
                      onClick={() => {
                        setSmsError(null);
                        setSmsFeedback(null);
                        startPhoneVerification.mutate({
                          phone: watchedContactPhone ?? "",
                          purpose: "request_contact",
                        });
                      }}
                    >
                      {startPhoneVerification.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Enviando...
                        </>
                      ) : (
                        "Enviar codigo"
                      )}
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Codigo SMS</Label>
                    <InputOTP
                      maxLength={6}
                      value={smsCode}
                      onChange={value => {
                        setSmsCode(value);
                        setSmsError(null);
                      }}
                    >
                      <InputOTPGroup>
                        {Array.from({ length: 6 }).map((_, index) => (
                          <InputOTPSlot key={index} index={index} />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      size="sm"
                      disabled={!smsVerificationToken || smsCode.length !== 6 || verifyPhoneCode.isPending}
                      onClick={() =>
                        verifyPhoneCode.mutate({
                          verificationToken: smsVerificationToken,
                          code: smsCode,
                        })
                      }
                    >
                      {verifyPhoneCode.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Verificando...
                        </>
                      ) : (
                        "Confirmar telefono"
                      )}
                    </Button>

                    {verifiedPhone && normalizedWatchedContactPhone === verifiedPhone ? (
                      <p className="text-sm text-green-700">Telefono verificado.</p>
                    ) : null}
                  </div>

                  {errors.phoneVerificationToken ? <p className="text-xs text-destructive">{errors.phoneVerificationToken.message}</p> : null}
                  {smsError ? <p className="text-xs text-destructive">{smsError}</p> : null}
                  {smsFeedback ? <p className={`text-xs ${verifiedPhone ? "text-green-700" : "text-muted-foreground"}`}>{smsFeedback}</p> : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contactPhoneAlt" className="font-semibold">Telefono alternativo</Label>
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
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-6">
                <div>
                  <h1 className="mb-1 text-2xl font-bold">Revisa tu solicitud</h1>
                  <p className="text-muted-foreground">Confirma los datos antes de enviar.</p>
                </div>

                <div className="space-y-3 rounded-xl border border-border/60 p-4 text-sm">
                  <p><strong>Servicio:</strong> {selectedCategoryName} &gt; {selectedSubcategoryName}</p>
                  <p><strong>Titulo:</strong> {watch("title")}</p>
                  <p><strong>Descripcion:</strong> {watch("description")}</p>
                  <p><strong>Ciudad:</strong> {selectedCityName}</p>
                  {isMovingRequest ? <p><strong>Origen:</strong> {selectedCityName} ({watch("fromPostalCode")})</p> : null}
                  {isMovingRequest ? <p><strong>Destino:</strong> {watch("toCity")} ({watch("toPostalCode")})</p> : null}
                  <p><strong>Plazo del pedido:</strong> {deadlineSummary}</p>
                  <p><strong>Nombre:</strong> {watch("contactName")}</p>
                  <p><strong>Email:</strong> {watch("contactEmail")}</p>
                  <p><strong>Contacto preferido:</strong> {getContactPreferenceLabel(watch("contactPreference"))}</p>
                  <p><strong>Telefono:</strong> {formatSpanishPhoneDisplay(toSpanishE164(watch("contactPhone")))}</p>
                  {watch("contactPhoneAlt") ? (
                    <p><strong>Telefono alt.:</strong> {formatSpanishPhoneDisplay(toSpanishE164(watch("contactPhoneAlt") ?? ""))}</p>
                  ) : null}
                  {selectedImages.length > 0 ? <p><strong>Imagenes:</strong> {selectedImages.length} adjuntas</p> : null}
                </div>

                {selectedImages.length > 0 ? (
                  <div className="space-y-2 rounded-xl border border-border/60 bg-secondary/20 p-3 text-sm">
                    {selectedImages.map((image, index) => (
                      <div key={image.previewUrl} className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => window.open(image.previewUrl, "_blank", "noopener,noreferrer")}
                          className="font-medium text-primary underline-offset-2 hover:underline"
                        >
                          Imagen {index + 1}
                        </button>
                        <span className="truncate text-muted-foreground">{image.file.name}</span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {(createRequest.error || uploadImage.error || imageError) ? (
                  <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
                    {createRequest.error?.message ?? uploadImage.error?.message ?? imageError}
                  </div>
                ) : null}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-border/60 pt-6">
              <Button type="button" variant="ghost" onClick={goBack} disabled={step === 1}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Atras
              </Button>
              {step < 5 ? (
                <Button type="button" onClick={goNext}>
                  Siguiente
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Enviando solicitud...
                    </>
                  ) : (
                    <>
                      Enviar solicitud
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </>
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
