import { TRPCError } from "@trpc/server";
import { buildContactNameSchema, buildEmailSchema, contactPreferenceSchema } from "@shared/contact";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { isValidSpanishPhone, toSpanishE164 } from "@shared/phone";
import {
  deriveUrgencyFromDeadline,
  getRequestDeadlineBounds,
  isValidDateInputValue,
  parseDateInputValue,
} from "@shared/request-deadline";
import { isValidSpanishPostalCode, MOVING_CATEGORY_SLUG } from "@shared/request-routing";
import {
  REQUEST_IMAGE_MAX_BYTES,
  REQUEST_IMAGE_MAX_COUNT,
  REQUEST_IMAGE_MAX_TOTAL_BYTES,
} from "@shared/request-images";
import { ENV } from "./_core/env";
import { getSessionCookieOptions } from "./_core/cookies";
import {
  consumeVerifiedPhoneVerification,
  createPhoneVerification,
  verifyPhoneVerificationCode,
  type PhoneVerificationPurpose,
} from "./phone-verification";
import { sendVerificationCodeSms } from "./sms";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from './db';
import {
  adminAddTokens,
  attachRequestImages,
  createCategory,
  createNotification,
  createPendingRequestImage,
  createProviderProfile,
  createServiceRequest,
  createSubcategory,
  deleteCategory,
  deleteSubcategory,
  getAllCategories,
  getAllCities,
  getAllProviders,
  getAllSubcategories,
  getAllUsers,
  getCategoryById,
  getCategoryBySlug,
  getCityById,
  getMatchingLeads,
  getPendingRequestImages,
  getProviderByEmail,
  getProviderCities,
  getProviderProfileById,
  getProviderProfileByUserId,
  getProviderReviews,
  getRequestImages,
  getProviderSubcategories,
  getRecentRequests,
  getServiceRequestById,
  getServiceRequestsByCustomer,
  getSubcategoriesByCategoryId,
  getTokenBalance,
  getTokenTransactions,
  getUnlockedLeads,
  getUserById,
  getUserNotifications,
  isLeadUnlocked,
  markAllNotificationsRead,
  markNotificationRead,
  notifyMatchingProviders,
  searchCities,
  setProviderCities,
  setProviderSubcategories,
  unlockLead,
  updateCategory,
  updateProviderProfile,
  updateRequestConfirmationStatus,
  updateUserRole,
} from "./db";
import { sendRequestConfirmationEmail } from "./email";
import { logger, serializeError } from "./_core/logger";
import { moveRequestImageToAttached, storeRequestImageUpload } from "./request-images";
import { assertCreateRequestRateLimit, assertUploadImageRateLimit } from "./request-rate-limit";

// ---------------------------------------------------------------------------
// Middleware: provider guard
// ---------------------------------------------------------------------------
const providerProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  const profile = await getProviderProfileByUserId(ctx.user.id);
  if (!profile) throw new TRPCError({ code: "FORBIDDEN", message: "Perfil de profesional no encontrado." });
  return next({ ctx: { ...ctx, providerProfile: profile } });
});

// ---------------------------------------------------------------------------
// Middleware: admin guard
// ---------------------------------------------------------------------------
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") throw new TRPCError({ code: "FORBIDDEN", message: "Acceso denegado." });
  return next({ ctx });
});

// ---------------------------------------------------------------------------
// Token cost constant
// ---------------------------------------------------------------------------
const UNLOCK_COST = 3;
const optionalRouteCitySchema = z
  .string()
  .trim()
  .optional()
  .transform(value => (value && value.length > 0 ? value : undefined));

const optionalPostalCodeSchema = z
  .string()
  .trim()
  .optional()
  .transform(value => (value && value.length > 0 ? value : undefined));

const spanishPhoneSchema = z
  .string()
  .min(1, "Introduce un teléfono")
  .refine(value => isValidSpanishPhone(value), "Introduce un teléfono español válido (+34)");

const optionalSpanishPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform(value => (value && value.length > 0 ? value : undefined))
  .refine(value => value === undefined || isValidSpanishPhone(value), "Introduce un teléfono español válido (+34)");

const requiredDateInputSchema = z
  .string()
  .trim()
  .min(1, "Selecciona una fecha")
  .refine(isValidDateInputValue, "Selecciona una fecha válida");

const phoneVerificationPurposeSchema = z.enum(["request_contact", "provider_signup"]);

// ---------------------------------------------------------------------------
// App Router
// ---------------------------------------------------------------------------
export const appRouter = router({
  system: systemRouter,

  // -------------------------------------------------------------------------
  // Auth
  // -------------------------------------------------------------------------
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),

    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),

    setupRole: protectedProcedure
      .input(z.object({ role: z.enum(["provider"]) }))
      .mutation(async ({ ctx, input }) => {
        await updateUserRole(ctx.user.id, input.role);
        const existing = await getProviderProfileByUserId(ctx.user.id);
        if (!existing) {
          await createProviderProfile({ userId: ctx.user.id });
        }
        return { success: true };
      }),

    getProviderProfile: protectedProcedure.query(async ({ ctx }) => {
      return getProviderProfileByUserId(ctx.user.id);
    }),
  }),

  // -------------------------------------------------------------------------
  // Categories
  // -------------------------------------------------------------------------
  categories: router({
    list: publicProcedure.query(async () => {
      return getAllCategories();
    }),

    getBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        const category = await getCategoryBySlug(input.slug);
        if (!category) throw new TRPCError({ code: "NOT_FOUND" });
        const subs = await getSubcategoriesByCategoryId(category.id);
        return { category, subcategories: subs };
      }),

    listSubcategories: publicProcedure
      .input(z.object({ categoryId: z.number() }))
      .query(async ({ input }) => {
        return getSubcategoriesByCategoryId(input.categoryId);
      }),

    allSubcategories: publicProcedure.query(async () => {
      return getAllSubcategories();
    }),

    // Admin CRUD
    create: adminProcedure
      .input(z.object({ name: z.string().min(2), slug: z.string().min(2), icon: z.string().optional(), description: z.string().optional() }))
      .mutation(async ({ input }) => {
        await createCategory(input);
        return { success: true };
      }),

    update: adminProcedure
      .input(z.object({ id: z.number(), name: z.string().optional(), icon: z.string().optional(), description: z.string().optional() }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updateCategory(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteCategory(input.id);
        return { success: true };
      }),

    createSubcategory: adminProcedure
      .input(z.object({ categoryId: z.number(), name: z.string().min(2), slug: z.string().min(2) }))
      .mutation(async ({ input }) => {
        await createSubcategory(input);
        return { success: true };
      }),

    deleteSubcategory: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteSubcategory(input.id);
        return { success: true };
      }),
  }),

  // -------------------------------------------------------------------------
  // Cities / Locations
  // -------------------------------------------------------------------------
  cities: router({
    search: publicProcedure
      .input(z.object({ query: z.string().min(1) }))
      .query(async ({ input }) => {
        return searchCities(input.query, 20);
      }),

    list: publicProcedure.query(async () => {
      return getAllCities();
    }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return getCityById(input.id);
      }),
  }),

  phoneVerification: router({
    start: publicProcedure
      .input(
        z.object({
          phone: spanishPhoneSchema,
          purpose: phoneVerificationPurposeSchema,
        })
      )
      .mutation(async ({ input }) => {
        try {
          const normalizedPhone = toSpanishE164(input.phone);
          const verification = await createPhoneVerification({
            phone: normalizedPhone,
            purpose: input.purpose as PhoneVerificationPurpose,
          });

          await sendVerificationCodeSms(normalizedPhone, verification.verificationCode);

          return {
            verificationToken: verification.verificationToken,
            phone: normalizedPhone,
            expiresAt: verification.expiresAt,
          };
        } catch (error) {
          logger.error("phone_verification_start_failed", "Failed to start phone verification", {
            error: serializeError(error),
          });

          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: ENV.isProduction
              ? "No se pudo iniciar la verificación por SMS. Inténtalo de nuevo."
              : "No se pudo generar el código SMS de prueba. Comprueba la base de datos y ejecuta las migraciones pendientes.",
          });
        }
      }),

    verify: publicProcedure
      .input(
        z.object({
          verificationToken: z.string().min(10),
          code: z.string().trim().length(6, "Introduce el código de 6 dígitos"),
        })
      )
      .mutation(async ({ input }) => {
        const verified = await verifyPhoneVerificationCode(input);
        if (!verified) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "El código SMS no es válido o ha caducado." });
        }

        return {
          verificationToken: verified.verificationToken,
          phone: verified.phone,
          verifiedAt: verified.verifiedAt,
        };
      }),
  }),

  // -------------------------------------------------------------------------
  // Service Requests
  // -------------------------------------------------------------------------
  requests: router({
    create: publicProcedure
      .input(
        z.object({
          categoryId: z.number(),
          subcategoryId: z.number(),
          cityId: z.number(),
          fromCity: optionalRouteCitySchema,
          fromPostalCode: optionalPostalCodeSchema,
          toCity: optionalRouteCitySchema,
          toPostalCode: optionalPostalCodeSchema,
          title: z.string().min(5).max(200),
          description: z.string().min(10),
          deadlineStartDate: requiredDateInputSchema,
          deadlineEndDate: requiredDateInputSchema,
          contactName: buildContactNameSchema(),
          contactEmail: buildEmailSchema(),
          contactPreference: contactPreferenceSchema,
          contactPhone: spanishPhoneSchema,
          contactPhoneAlt: optionalSpanishPhoneSchema,
          phoneVerificationToken: z.string().min(10, "Debes verificar tu teléfono por SMS."),
          imageTokens: z.array(z.string().min(10)).max(REQUEST_IMAGE_MAX_COUNT).optional(),
          honeypot: z.string().max(0, "Spam detectado").optional(), // must be empty
        })
      )
      .mutation(async ({ ctx, input }) => {
        // Anti-spam: reject if honeypot is filled
        if (input.honeypot && input.honeypot.length > 0) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Solicitud rechazada." });
        }

        assertCreateRequestRateLimit(ctx.req);

        const category = await getCategoryById(input.categoryId);
        if (!category) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Categoria no valida." });
        }

        const originCity = await getCityById(input.cityId);
        if (!originCity) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Ciudad no valida." });
        }

        const isMovingRequest = category.slug === MOVING_CATEGORY_SLUG;
        const normalizedFromCity = input.fromCity?.trim() || originCity.name;
        const normalizedFromPostalCode = input.fromPostalCode?.trim();
        const normalizedToCity = input.toCity?.trim();
        const normalizedToPostalCode = input.toPostalCode?.trim();
        const normalizedContactPhone = toSpanishE164(input.contactPhone);
        const { minDate, maxDate } = getRequestDeadlineBounds();
        const deadlineStartDate = parseDateInputValue(input.deadlineStartDate);
        const deadlineEndDate = parseDateInputValue(input.deadlineEndDate);

        if (!deadlineStartDate || !deadlineEndDate) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Debes indicar un plazo válido para el servicio." });
        }

        if (input.deadlineStartDate < minDate || input.deadlineStartDate > maxDate) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `La fecha inicial debe estar entre hoy y los próximos 6 meses.`,
          });
        }

        if (input.deadlineEndDate < minDate || input.deadlineEndDate > maxDate) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `La fecha final debe estar entre hoy y los próximos 6 meses.`,
          });
        }

        if (input.deadlineEndDate < input.deadlineStartDate) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "La fecha final no puede ser anterior a la fecha inicial.",
          });
        }

        const derivedUrgency = deriveUrgencyFromDeadline(deadlineEndDate);

        if (isMovingRequest) {
          if (!normalizedFromPostalCode || !isValidSpanishPostalCode(normalizedFromPostalCode)) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "El codigo postal de origen no es valido." });
          }
          if (!normalizedToCity) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "La ciudad de destino es obligatoria." });
          }
          if (!normalizedToPostalCode || !isValidSpanishPostalCode(normalizedToPostalCode)) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "El codigo postal de destino no es valido." });
          }
        }

        const imageTokens = input.imageTokens ?? [];
        const pendingImages = await getPendingRequestImages(imageTokens);
        if (pendingImages.length !== imageTokens.length) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Algunas imágenes subidas ya no están disponibles." });
        }

        const totalImageBytes = pendingImages.reduce((sum, image) => sum + image.sizeBytes, 0);
        if (pendingImages.length > REQUEST_IMAGE_MAX_COUNT || totalImageBytes > REQUEST_IMAGE_MAX_TOTAL_BYTES) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Las imágenes exceden los límites permitidos." });
        }

        const consumedPhoneVerification = await consumeVerifiedPhoneVerification({
          verificationToken: input.phoneVerificationToken,
          phone: normalizedContactPhone,
          purpose: "request_contact",
        });

        if (!consumedPhoneVerification?.verifiedAt) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Debes verificar tu teléfono por SMS antes de enviar la solicitud.",
          });
        }

        const request = await createServiceRequest({
          customerId: ctx.user?.id,
          categoryId: input.categoryId,
          subcategoryId: input.subcategoryId,
          cityId: input.cityId,
          fromCity: normalizedFromCity,
          fromPostalCode: normalizedFromPostalCode,
          toCity: normalizedToCity,
          toPostalCode: normalizedToPostalCode,
          title: input.title,
          description: input.description,
          deadlineStartDate,
          deadlineEndDate,
          urgency: derivedUrgency,
          contactName: input.contactName,
          contactEmail: input.contactEmail,
          contactPreference: input.contactPreference,
          contactPhone: normalizedContactPhone,
          contactPhoneAlt: input.contactPhoneAlt ? toSpanishE164(input.contactPhoneAlt) : undefined,
          contactPhoneVerifiedAt: consumedPhoneVerification.verifiedAt,
        });

        if (!request) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

        logger.debug("request_created", "Public service request created", {
          requestId: request.id,
          categoryId: request.categoryId,
          subcategoryId: request.subcategoryId,
          cityId: request.cityId,
          hasImages: pendingImages.length > 0,
        });

        if (pendingImages.length > 0) {
          const attachedImages = await Promise.all(
            imageTokens.map(async (uploadToken, index) => {
              const image = pendingImages.find(item => item.uploadToken === uploadToken);
              if (!image) {
                throw new TRPCError({ code: "BAD_REQUEST", message: "Imagen no encontrada." });
              }

              const moved = await moveRequestImageToAttached(image.storageKey, request.id, index);
              return {
                id: image.id,
                storageKey: moved.storageKey,
                url: moved.url,
                sortOrder: index,
              };
            })
          );

          await attachRequestImages(request.id, attachedImages);
        }

        try {
          await sendRequestConfirmationEmail({
            requestId: request.id,
            contactName: request.contactName,
            contactEmail: request.contactEmail,
            title: request.title,
            description: request.description,
            deadlineStartDate: request.deadlineStartDate,
            deadlineEndDate: request.deadlineEndDate,
            contactPhone: request.contactPhone,
            contactPhoneAlt: request.contactPhoneAlt,
          });
          await updateRequestConfirmationStatus(request.id, "sent");
          logger.debug("request_confirmation_sent", "Request confirmation email sent", {
            requestId: request.id,
            to: request.contactEmail,
          });
        } catch (error) {
          logger.error("request_confirmation_failed", "Failed to send request confirmation email", {
            requestId: request.id,
            to: request.contactEmail,
            error: serializeError(error),
          });
          await updateRequestConfirmationStatus(request.id, "failed");
        }

        // Notify matching providers
        await notifyMatchingProviders(request.id, input.subcategoryId, input.cityId);

        return { id: request.id, success: true };
      }),

    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const req = await getServiceRequestById(input.id);
        if (!req) throw new TRPCError({ code: "NOT_FOUND" });
        const images = await getRequestImages(req.id);
        // Return limited info (no contact details)
        return {
          id: req.id,
          categoryId: req.categoryId,
          subcategoryId: req.subcategoryId,
          cityId: req.cityId,
          fromCity: req.fromCity,
          fromPostalCode: req.fromPostalCode,
          toCity: req.toCity,
          toPostalCode: req.toPostalCode,
          deadlineStartDate: req.deadlineStartDate,
          deadlineEndDate: req.deadlineEndDate,
          title: req.title,
          description: req.description,
          urgency: req.urgency,
          contactPreference: req.contactPreference,
          status: req.status,
          createdAt: req.createdAt,
          images,
        };
      }),

    uploadImage: publicProcedure
      .input(
        z.object({
          originalName: z.string().min(1).max(255).optional(),
          contentBase64: z.string().min(20),
        })
      )
      .mutation(async ({ ctx, input }) => {
        assertUploadImageRateLimit(ctx.req);

        const stored = await storeRequestImageUpload({
          base64Content: input.contentBase64,
          originalName: input.originalName,
        });

        if (stored.sizeBytes > REQUEST_IMAGE_MAX_BYTES) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "La imagen supera el tamaño máximo permitido." });
        }

        await createPendingRequestImage(stored);

        return {
          uploadToken: stored.uploadToken,
          url: stored.url,
          mimeType: stored.mimeType,
          sizeBytes: stored.sizeBytes,
          originalName: stored.originalName,
        };
      }),

    myRequests: protectedProcedure.query(async ({ ctx }) => {
      return getServiceRequestsByCustomer(ctx.user.id);
    }),
  }),

  // -------------------------------------------------------------------------
  // Leads (provider-facing)
  // -------------------------------------------------------------------------
  leads: router({
    list: providerProcedure
      .input(z.object({ page: z.number().default(0) }))
      .query(async ({ ctx, input }) => {
        const leads = await getMatchingLeads(ctx.providerProfile.id, input.page);
        const unlockedList = await getUnlockedLeads(ctx.providerProfile.id);
        const unlockedIds = new Set(unlockedList.map(u => u.requestId));

        return Promise.all(
          leads.map(async lead => ({
            ...lead,
            images: await getRequestImages(lead.id),
            isUnlocked: unlockedIds.has(lead.id),
            unlockCost: UNLOCK_COST,
          }))
        );
      }),

    unlock: providerProcedure
      .input(z.object({ requestId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const profile = ctx.providerProfile;

        // Check already unlocked
        const alreadyUnlocked = await isLeadUnlocked(profile.id, input.requestId);
        if (alreadyUnlocked) return { success: true, message: "Ya desbloqueado." };

        // Check balance
        if (profile.tokenBalance < UNLOCK_COST) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Tokens insuficientes para desbloquear este lead." });
        }

        // Check request exists
        const request = await getServiceRequestById(input.requestId);
        if (!request) throw new TRPCError({ code: "NOT_FOUND", message: "Solicitud no encontrada." });

        await unlockLead(profile.id, input.requestId, UNLOCK_COST);
        logger.debug("lead_unlocked", "Provider unlocked a lead", {
          providerId: profile.id,
          requestId: input.requestId,
          tokensSpent: UNLOCK_COST,
        });

        // Notify provider
        await createNotification({
          userId: ctx.user.id,
          title: "Lead desbloqueado",
          body: `Has desbloqueado la solicitud: ${request.title}`,
          type: "lead_unlocked",
          relatedId: input.requestId,
        });

        return { success: true };
      }),

    getUnlocked: providerProcedure
      .input(z.object({ requestId: z.number() }))
      .query(async ({ ctx, input }) => {
        const unlocked = await isLeadUnlocked(ctx.providerProfile.id, input.requestId);
        if (!unlocked) throw new TRPCError({ code: "FORBIDDEN", message: "Debes desbloquear este lead primero." });

        const request = await getServiceRequestById(input.requestId);
        if (!request) throw new TRPCError({ code: "NOT_FOUND" });
        const images = await getRequestImages(input.requestId);

        return { ...request, images }; // Full details including contact info
      }),

    unlockedList: providerProcedure.query(async ({ ctx }) => {
      return getUnlockedLeads(ctx.providerProfile.id);
    }),
  }),

  // -------------------------------------------------------------------------
  // Tokens
  // -------------------------------------------------------------------------
  tokens: router({
    balance: providerProcedure.query(async ({ ctx }) => {
      return { balance: ctx.providerProfile.tokenBalance };
    }),

    transactions: providerProcedure.query(async ({ ctx }) => {
      return getTokenTransactions(ctx.providerProfile.id);
    }),
  }),

  // -------------------------------------------------------------------------
  // Provider Profile
  // -------------------------------------------------------------------------
  provider: router({
    getProfile: providerProcedure.query(async ({ ctx }) => {
      const subcats = await getProviderSubcategories(ctx.providerProfile.id);
      const provCities = await getProviderCities(ctx.providerProfile.id);
      return {
        profile: ctx.providerProfile,
        subcategoryIds: subcats.map(s => s.subcategoryId),
        cityIds: provCities.map(c => c.cityId),
      };
    }),

    updateProfile: providerProcedure
      .input(z.object({
        bio: z.string().max(500).optional(),
        phone: z.string().max(30).optional(),
        subcategoryIds: z.array(z.number()).optional(),
        cityIds: z.array(z.number()).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { subcategoryIds, cityIds, ...profileData } = input;
        await updateProviderProfile(ctx.providerProfile.id, profileData);
        if (subcategoryIds !== undefined) await setProviderSubcategories(ctx.providerProfile.id, subcategoryIds);
        if (cityIds !== undefined) await setProviderCities(ctx.providerProfile.id, cityIds);
        return { success: true };
      }),

    getPublicProfile: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const profile = await getProviderProfileById(input.id);
        if (!profile) throw new TRPCError({ code: "NOT_FOUND" });
        const user = await getUserById(profile.userId);
        const subcats = await getProviderSubcategories(profile.id);
        const provCities = await getProviderCities(profile.id);
        const reviewList = await getProviderReviews(profile.id);
        return {
          profile: {
            id: profile.id,
            bio: profile.bio,
            avatarUrl: profile.avatarUrl,
            isVerified: profile.isVerified,
            avgRating: profile.avgRating,
            totalReviews: profile.totalReviews,
            createdAt: profile.createdAt,
          },
          user: { name: user?.name, email: user?.email },
          subcategoryIds: subcats.map(s => s.subcategoryId),
          cityIds: provCities.map(c => c.cityId),
          reviews: reviewList,
        };
      }),
  }),

  // -------------------------------------------------------------------------
  // Notifications
  // -------------------------------------------------------------------------
  notifications: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return getUserNotifications(ctx.user.id);
    }),

    markRead: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await markNotificationRead(input.id, ctx.user.id);
        return { success: true };
      }),

    markAllRead: protectedProcedure.mutation(async ({ ctx }) => {
      await markAllNotificationsRead(ctx.user.id);
      return { success: true };
    }),
  }),

  // -------------------------------------------------------------------------
  // Admin
  // -------------------------------------------------------------------------
  admin: router({
    stats: adminProcedure.query(async () => {
      const users = await getAllUsers(1000);
      const requests = await getRecentRequests(1000);
      const providers = await getAllProviders();
      const categories = await getAllCategories();
      // Count unlocks and token totals from token transactions
      const db = await getDb();
      let totalUnlocks = 0;
      let totalTokensInCirculation = 0;
      if (db) {
        const { tokenTransactions } = await import('../drizzle/schema');
        const { count, sum, sql: sqlFn } = await import('drizzle-orm');
        const unlockCount = await db.select({ c: count() }).from(tokenTransactions).where(sqlFn`${tokenTransactions.delta} < 0`);
        totalUnlocks = unlockCount[0]?.c ?? 0;
        const tokenSum = await db.select({ s: sum(tokenTransactions.delta) }).from(tokenTransactions).where(sqlFn`${tokenTransactions.delta} > 0`);
        totalTokensInCirculation = Number(tokenSum[0]?.s ?? 0);
      }
      return {
        totalUsers: users.length,
        totalProviders: providers.length,
        totalRequests: requests.length,
        openRequests: requests.filter(r => r.status === "open").length,
        totalUnlocks,
        totalTokensInCirculation,
        totalCategories: categories.length,
        recentRequests: requests.slice(0, 5),
        recentUsers: users.slice(0, 5),
      };
    }),

    listUsers: adminProcedure.query(async () => {
      return getAllUsers(100);
    }),

    listRequests: adminProcedure.query(async () => {
      return getRecentRequests(50);
    }),

    listProviders: adminProcedure.query(async () => {
      return getAllProviders();
    }),

    addTokens: adminProcedure
      .input(z.object({ email: z.string().email(), amount: z.number().min(1).max(1000), reason: z.string().min(3) }))
      .mutation(async ({ input }) => {
        const result = await getProviderByEmail(input.email);
        if (!result) throw new TRPCError({ code: "NOT_FOUND", message: "Profesional no encontrado con ese email." });

        await adminAddTokens(result.profile.id, input.amount, input.reason);

        await createNotification({
          userId: result.user.id,
          title: `+${input.amount} tokens añadidos`,
          body: `Motivo: ${input.reason}`,
          type: "token_added",
        });

        return { success: true };
      }),

    addTokensToUser: adminProcedure
      .input(z.object({ userId: z.number(), amount: z.number().min(1).max(1000), reason: z.string().min(3) }))
      .mutation(async ({ input }) => {
        const user = await getUserById(input.userId);
        if (!user) throw new TRPCError({ code: "NOT_FOUND", message: "Usuario no encontrado." });
        const profile = await getProviderProfileByUserId(input.userId);
        if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Perfil de profesional no encontrado." });
        await adminAddTokens(profile.id, input.amount, input.reason);
        await createNotification({
          userId: input.userId,
          title: `+${input.amount} tokens añadidos`,
          body: `Motivo: ${input.reason}`,
          type: "token_added",
        });
        return { success: true };
      }),

    updateUserRole: adminProcedure
      .input(z.object({ userId: z.number(), role: z.enum(["user", "provider", "admin"]) }))
      .mutation(async ({ input }) => {
        await updateUserRole(input.userId, input.role);
        if (input.role === "provider") {
          const existing = await getProviderProfileByUserId(input.userId);
          if (!existing) await createProviderProfile({ userId: input.userId });
        }
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
