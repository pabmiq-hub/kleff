// @ts-nocheck
import { useState, useEffect } from "react";
import { RichTextEditor } from "@/konektum/ui/rich-text-editor";
import { Button } from "@/konektum/ui/button";
import { Input } from "@/konektum/ui/input";
import { Label } from "@/konektum/ui/label";
import { Switch } from "@/konektum/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/konektum/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/konektum/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/konektum/ui/select";
import { Textarea } from "@/konektum/ui/textarea";
import { HIGHLIGHT_PRESETS, normalizeHighlights, readEventSections, mergeEventSections, type HighlightRow, type EventSections } from "@/lib/registrations-content";
import { Loader2, Save, Eye, ClipboardList, Lock, KeyRound, Bell } from "lucide-react";
import { useToast } from "@/konektum/hooks/use-toast";
import { supabase } from "@/konektum/supabase";
import EventPreferencesEditor, { EventPreferences } from "./EventPreferencesEditor";
import EventQuotasEditor, { SlotQuota } from "./EventQuotasEditor";
import GroupRoundsEditor, { GroupRound } from "./GroupRoundsEditor";
import RegistrationFormEditor, { FormField, getDefaultFields } from "./RegistrationFormEditor";
import RegistrationFormPreviewModal from "./RegistrationFormPreviewModal";
import GameModeEditor from "./GameModeEditor";
import { GameModeConfig, EMPTY_GAME_MODE, normalizeGameMode } from "@/konektum/lib/gameMode";
import { FeatureGate } from "@/konektum/components/FeatureGate";
import { useFeatures } from "@/konektum/hooks/useFeatures";
import { useAuth } from "@/konektum/hooks/useAuth";
import { useOrganizer } from "@/konektum/hooks/useOrganizer";
import EventSeriesManager from "./EventSeriesManager";
import EventGamesCatalogEditor from "./EventGamesCatalogEditor";
import CustomTableLayoutDialog from "./CustomTableLayoutDialog";
import { CustomTableLayout, isCustomTablesEnabled } from "@/konektum/lib/customTableLayout";
import { Settings2, Languages, Sparkles } from "lucide-react";
import { Checkbox } from "@/konektum/ui/checkbox";
import WrappedQuestionsEditor from "./WrappedQuestionsEditor";
import IcebreakersEditor from "./IcebreakersEditor";
import { normalizeIcebreakers, serializeIcebreakers, type IcebreakersConfig } from "@/konektum/lib/icebreakers";
import { slugifyEventName, slugifyEventDraft } from "@/konektum/lib/publicUrls";
import { DEFAULT_WRAPPED_QUESTIONS, getWrappedQuestions, type WrappedQuestion } from "@/konektum/lib/wrappedQuestions";
import { synchronizeQuotas } from "@/konektum/lib/registration-quotas";

const AVAILABLE_LANGUAGE_OPTIONS: { code: string; label: string }[] = [
  { code: "es", label: "Castellano" },
  { code: "ca", label: "Català" },
  { code: "en", label: "English" },
  { code: "pt", label: "Português" },
  { code: "fr", label: "Français" },
];

interface EventSettingsEditorProps {
  eventId: string;
  name: string;
  date: string;
  eventTime: string | null;
  eventLocation: string | null;
  rounds: number;
  tableSize: number;
  roundDuration: number;
  rotationMode: "fixed_host" | "all_rotate";
  genderParity: boolean;
  language: string;
  registrationSubtitle: string | null;
  registrationDescription: string | null;
  customAgeRanges: string[] | null;
  customGenders: string[] | null;
  customPreferences: string[] | null;
  customDatingPreferences: string[] | null;
  module?: string | null;
  professionalConfig?: any;
  groupRounds?: GroupRound[] | null;
  checkinOpensMinutesBefore?: number;
  superLikeEnabled?: boolean;
  repeatRequestEnabled?: boolean;
  crushEnabled?: boolean;
  codeSendMode?: string;
  eventStatus?: string;
  preliminaryRoundEnabled?: boolean;
  reminderMode?: string;
  reminderScheduledAt?: string | null;
  gameMode?: any;
  participantsCount?: number;
  tablesGenerationMode?: string;
  registrationRequirementsEnabled?: boolean;
  slotQuotas?: SlotQuota[] | null;
  quotaWaitlistEnabled?: boolean;
  waitlistPromotionMode?: string;
  paymentTrackingEnabled?: boolean;
  paymentRemindersEnabled?: boolean;
  paymentReminderFirstHours?: number;
  paymentReminderSecondHours?: number | null;
  paymentAmountCents?: number | null;
  paymentCurrency?: string | null;
  paymentInstructions?: string | null;
  registrationHighlights?: any;
  customTables?: CustomTableLayout | null;
  seriesId?: string | null;
  onUpdate: (updates: Record<string, any>) => void;
}

const EventSettingsEditor = ({
  eventId,
  name,
  date,
  eventTime,
  eventLocation,
  rounds,
  tableSize,
  roundDuration,
  rotationMode,
  genderParity,
  language,
  registrationSubtitle,
  registrationDescription,
  customAgeRanges,
  customGenders,
  customPreferences,
  customDatingPreferences,
  module: eventModule,
  professionalConfig,
  groupRounds: initialGroupRounds,
  checkinOpensMinutesBefore = 60,
  superLikeEnabled: initialSuperLikeEnabled = false,
  repeatRequestEnabled: initialRepeatRequestEnabled = false,
  crushEnabled: initialCrushEnabled = false,
  codeSendMode: initialCodeSendMode = "on_registration",
  eventStatus = "pending",
  preliminaryRoundEnabled: initialPreliminaryRoundEnabled = false,
  reminderMode: initialReminderMode = "manual",
  reminderScheduledAt: initialReminderScheduledAt = null,
  gameMode: initialGameMode = null,
  participantsCount = 0,
  tablesGenerationMode: initialTablesGenerationMode = "upfront",
  registrationRequirementsEnabled: initialRegRequirementsEnabled = false,
  slotQuotas: initialSlotQuotas = null,
  quotaWaitlistEnabled: initialQuotaWaitlistEnabled = true,
  waitlistPromotionMode: initialWaitlistPromotionMode = "auto",
  paymentTrackingEnabled: initialPaymentTrackingEnabled = false,
  paymentRemindersEnabled: initialPaymentRemindersEnabled = false,
  paymentReminderFirstHours: initialPaymentReminderFirstHours = 24,
  paymentReminderSecondHours: initialPaymentReminderSecondHours = null,
  paymentAmountCents: initialPaymentAmountCents = null,
  paymentCurrency: initialPaymentCurrency = "EUR",
  paymentInstructions: initialPaymentInstructions = null,
  registrationHighlights: initialHighlights = null,
  customTables: initialCustomTables = null,
  seriesId: initialSeriesId = null,
  onUpdate,
}: EventSettingsEditorProps) => {
  const { toast } = useToast();
  const { hasFeature, isSuperAdmin } = useFeatures();
  const { user } = useAuth();
  const { organizer } = useOrganizer();
  const [seriesId, setSeriesId] = useState<string | null>(initialSeriesId);
  const [settingsTab, setSettingsTab] = useState("info");
  const [isSaving, setIsSaving] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);


  const [formName, setFormName] = useState(name);
  const [formSlug, setFormSlug] = useState("");
  const [formDate, setFormDate] = useState(date);
  const [formEventTime, setFormEventTime] = useState(eventTime || "");
  const [formEventLocation, setFormEventLocation] = useState(eventLocation || "");
  const [formRounds, setFormRounds] = useState(rounds);
  const [formPaymentAmount, setFormPaymentAmount] = useState<string>(
    initialPaymentAmountCents != null ? (initialPaymentAmountCents / 100).toString() : "",
  );
  const [formPaymentCurrency, setFormPaymentCurrency] = useState<string>(initialPaymentCurrency || "EUR");
  const [formHighlights, setFormHighlights] = useState<HighlightRow[]>(normalizeHighlights(initialHighlights));
  const [formSections, setFormSections] = useState<EventSections>(readEventSections(initialHighlights));
  const [formPaymentInstructions, setFormPaymentInstructions] = useState<string>(initialPaymentInstructions || "");
  const [formTableSize, setFormTableSize] = useState(tableSize);
  const [formRoundDuration, setFormRoundDuration] = useState(roundDuration);
  const [formRotationMode, setFormRotationMode] = useState(rotationMode);
  const [formGenderParity, setFormGenderParity] = useState(genderParity);
  const [formLanguage, setFormLanguage] = useState<"es" | "en">(language as "es" | "en");
  const [formRegSubtitle, setFormRegSubtitle] = useState(registrationSubtitle || "");
  const [formRegDescription, setFormRegDescription] = useState(registrationDescription || "");
  const [formB2BRotation, setFormB2BRotation] = useState<string>(
    professionalConfig?.rotation_type || "client_fixed"
  );
  const [formGroupRoundsEnabled, setFormGroupRoundsEnabled] = useState(
    Array.isArray(initialGroupRounds) && initialGroupRounds.length > 0
  );
  const [formGroupRounds, setFormGroupRounds] = useState<GroupRound[]>(
    (initialGroupRounds as GroupRound[]) || []
  );
  const [formSuperLikeEnabled, setFormSuperLikeEnabled] = useState(initialSuperLikeEnabled);
  const [formRepeatRequestEnabled, setFormRepeatRequestEnabled] = useState(initialRepeatRequestEnabled);
  const [formCrushEnabled, setFormCrushEnabled] = useState(initialCrushEnabled);
  const [formWrappedEnabled, setFormWrappedEnabled] = useState(false);
  const [formSocialGame, setFormSocialGame] = useState<IcebreakersConfig>(normalizeIcebreakers(null));
  const [formWrappedQuestions, setFormWrappedQuestions] = useState<WrappedQuestion[]>(DEFAULT_WRAPPED_QUESTIONS);
  const [showWrappedEditor, setShowWrappedEditor] = useState(false);
  const [formLanguagesEnabled, setFormLanguagesEnabled] = useState(false);
  const [formLangChoice, setFormLangChoice] = useState(false);
  const [formAvailableLanguages, setFormAvailableLanguages] = useState<string[]>(["es", "ca", "en"]);
  const [formCheckinMinutes, setFormCheckinMinutes] = useState(checkinOpensMinutesBefore);
  const [formCodeSendMode, setFormCodeSendMode] = useState(initialCodeSendMode);
  const [formPreliminaryRoundEnabled, setFormPreliminaryRoundEnabled] = useState(initialPreliminaryRoundEnabled);
  const [formReminderMode, setFormReminderMode] = useState(initialReminderMode);
  const [formReminderScheduledAt, setFormReminderScheduledAt] = useState(initialReminderScheduledAt || "");
  const [formGameMode, setFormGameMode] = useState<GameModeConfig>(
    normalizeGameMode(initialGameMode) || { ...EMPTY_GAME_MODE }
  );
  const [formTablesGenerationMode, setFormTablesGenerationMode] = useState<string>(
    initialTablesGenerationMode || "upfront"
  );
  const canUseGameMode = hasFeature("game_mode") || isSuperAdmin;
  const [formRegRequirementsEnabled, setFormRegRequirementsEnabled] = useState(initialRegRequirementsEnabled);
  const [formSlotQuotas, setFormSlotQuotas] = useState<SlotQuota[]>(
    Array.isArray(initialSlotQuotas) ? (initialSlotQuotas as SlotQuota[]) : []
  );
  const [formQuotaWaitlistEnabled, setFormQuotaWaitlistEnabled] = useState<boolean>(
    initialQuotaWaitlistEnabled !== false
  );
  const [formWaitlistPromotionMode, setFormWaitlistPromotionMode] = useState<string>(
    initialWaitlistPromotionMode === "manual" ? "manual" : "auto"
  );
  const [formPaymentTrackingEnabled, setFormPaymentTrackingEnabled] = useState(initialPaymentTrackingEnabled);
  const [formPaymentRemindersEnabled, setFormPaymentRemindersEnabled] = useState(initialPaymentRemindersEnabled);
  const [formPaymentReminderFirstHours, setFormPaymentReminderFirstHours] = useState<number>(initialPaymentReminderFirstHours || 24);
  const [formPaymentReminderSecondEnabled, setFormPaymentReminderSecondEnabled] = useState<boolean>(
    initialPaymentReminderSecondHours != null
  );
  const [formCustomTables, setFormCustomTables] = useState<CustomTableLayout | null>(
    initialCustomTables && isCustomTablesEnabled(initialCustomTables) ? initialCustomTables : null
  );
  const [showCustomTablesDialog, setShowCustomTablesDialog] = useState(false);
  const [formPaymentReminderSecondHours, setFormPaymentReminderSecondHours] = useState<number>(
    initialPaymentReminderSecondHours ?? 48
  );
  const [formPreferences, setFormPreferences] = useState<EventPreferences>({
    ageRanges: customAgeRanges || ["18-24", "25-32", "33-40", "41-50", "50+"],
    genders: customGenders || ["Hombre", "Mujer", "No binario"],
    preferences: customPreferences || ["Sólo amistad", "Amistad y ligue"],
    datingPreferences: customDatingPreferences || [
      "Soy un hombre y busco una mujer",
      "Soy una mujer y busco un hombre",
      "Soy un hombre y busco un hombre",
      "Soy una mujer y busco una mujer",
      "Estoy abierto a todo",
    ],
  });

  // Registration form customization
  const [customFormEnabled, setCustomFormEnabled] = useState(false);
  const [customFormFields, setCustomFormFields] = useState<FormField[]>([]);

  // Table distribution by gender + secondary public link
  const [formTableGenderMode, setFormTableGenderMode] = useState<string>("mixed");
  const [formPrimaryTargetGender, setFormPrimaryTargetGender] = useState<string>("");
  const [formSecondaryLinkEnabled, setFormSecondaryLinkEnabled] = useState(false);
  const [formSecondarySlug, setFormSecondarySlug] = useState("");
  const [formSecondaryEventName, setFormSecondaryEventName] = useState("");
  const [formSecondarySubtitle, setFormSecondarySubtitle] = useState("");
  const [formSecondaryDescription, setFormSecondaryDescription] = useState("");
  const [formSecondaryTargetGender, setFormSecondaryTargetGender] = useState("");

  const isProfessional = eventModule === "professional";
  const isLocked = eventStatus !== "pending";
  const canUseCustomTables = (hasFeature("custom_table_layout") || isSuperAdmin) && !isProfessional;
  const customTablesActive = isCustomTablesEnabled(formCustomTables);

  // Sync super like prop
  useEffect(() => {
    setFormSuperLikeEnabled(initialSuperLikeEnabled);
  }, [initialSuperLikeEnabled]);

  // Sync repeat request prop
  useEffect(() => {
    setFormRepeatRequestEnabled(initialRepeatRequestEnabled);
  }, [initialRepeatRequestEnabled]);

  // Sync crush prop
  useEffect(() => {
    setFormCrushEnabled(initialCrushEnabled);
  }, [initialCrushEnabled]);

  // Load custom registration form + wrapped flag + languages from DB
  useEffect(() => {
    const loadExtras = async () => {
      const { data } = await supabase
        .from("events")
        .select("slug, custom_registration_form, wrapped_enabled, wrapped_questions, social_game, languages_enabled, available_languages, language_choice_enabled, table_gender_mode, primary_target_gender, secondary_slug, secondary_event_name, secondary_registration_subtitle, secondary_registration_description, secondary_target_gender")
        .eq("id", eventId)
        .single();

      if (data?.custom_registration_form) {
        const formConfig = data.custom_registration_form as any;
        if (formConfig.fields && formConfig.formMode === "custom") {
          setCustomFormEnabled(true);
          setCustomFormFields(formConfig.fields);
        }
      }
      if ((data as any)?.slug) setFormSlug((data as any).slug);
      setFormTableGenderMode((data as any)?.table_gender_mode || "mixed");
      setFormPrimaryTargetGender((data as any)?.primary_target_gender || "");
      setFormSecondaryLinkEnabled(!!(data as any)?.secondary_slug);
      setFormSecondarySlug((data as any)?.secondary_slug || "");
      setFormSecondaryEventName((data as any)?.secondary_event_name || "");
      setFormSecondarySubtitle((data as any)?.secondary_registration_subtitle || "");
      setFormSecondaryDescription((data as any)?.secondary_registration_description || "");
      setFormSecondaryTargetGender((data as any)?.secondary_target_gender || "");
      if ((data as any)?.wrapped_enabled) setFormWrappedEnabled(true);
      setFormSocialGame(normalizeIcebreakers((data as any)?.social_game));
      setFormWrappedQuestions(getWrappedQuestions((data as any)?.wrapped_questions));
      if ((data as any)?.languages_enabled) setFormLanguagesEnabled(true);
      setFormLangChoice((data as any)?.language_choice_enabled === true);
      if (Array.isArray((data as any)?.available_languages) && (data as any).available_languages.length > 0) {
        // Normalize legacy label values (e.g. "Castellano") to codes ("es") and dedupe
        const labelToCode: Record<string, string> = {
          castellano: "es", "español": "es", spanish: "es",
          "català": "ca", catala: "ca", catalan: "ca",
          english: "en", inglés: "en", ingles: "en",
          "português": "pt", portugues: "pt", portuguese: "pt", portugués: "pt",
          "français": "fr", francais: "fr", french: "fr", francés: "fr", frances: "fr",
        };
        const validCodes = new Set(AVAILABLE_LANGUAGE_OPTIONS.map(o => o.code));
        const normalized = Array.from(new Set(
          ((data as any).available_languages as string[])
            .map((v) => {
              const s = String(v).trim();
              if (validCodes.has(s)) return s;
              return labelToCode[s.toLowerCase()] || null;
            })
            .filter((v): v is string => !!v)
        ));
        setFormAvailableLanguages(normalized);
      }
    };
    loadExtras();
  }, [eventId]);

  // Persist the custom table layout immediately so the admin does not have to
  // scroll down to "Guardar cambios" for it to apply to new rounds.
  const persistCustomTables = async (layout: CustomTableLayout | null) => {
    setFormCustomTables(layout);
    const { error } = await supabase
      .from("events")
      .update({ custom_tables: layout })
      .eq("id", eventId);
    if (error) {
      toast({ title: "Error", description: "No se pudo guardar el tamaño de las mesas", variant: "destructive" });
      return;
    }
    toast({
      title: layout ? "Mesas guardadas" : "Mesas personalizadas eliminadas",
      description: layout
        ? `${layout.tables.length} mesas · ${layout.tables.reduce((a, t) => a + (t.capacity || 0), 0)} plazas`
        : "Se usará el tamaño de mesa uniforme.",
    });
    onUpdate?.();
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updates: Record<string, any> = {
        name: formName,
        slug: slugifyEventName(formSlug || formName) || null,
        date: formDate,
        event_time: formEventTime.trim() || null,
        event_location: formEventLocation.trim() || null,
        rounds: formRounds,
        table_size: formTableSize,
        custom_tables: canUseCustomTables && customTablesActive ? formCustomTables : null,
        round_duration: formRoundDuration,
        rotation_mode: formRotationMode,
        gender_parity: isProfessional ? false : formGenderParity,
        table_gender_mode: isProfessional ? "mixed" : formTableGenderMode,
        primary_target_gender: !isProfessional && formSecondaryLinkEnabled ? (formPrimaryTargetGender || null) : null,
        secondary_slug: !isProfessional && formSecondaryLinkEnabled
          ? (slugifyEventName(formSecondarySlug) || null)
          : null,
        secondary_event_name: !isProfessional && formSecondaryLinkEnabled
          ? (formSecondaryEventName.trim() || null)
          : null,
        secondary_registration_subtitle: !isProfessional && formSecondaryLinkEnabled
          ? (formSecondarySubtitle.trim() || null)
          : null,
        secondary_registration_description: !isProfessional && formSecondaryLinkEnabled
          ? (formSecondaryDescription.trim() || null)
          : null,
        secondary_target_gender: !isProfessional && formSecondaryLinkEnabled
          ? (formSecondaryTargetGender || null)
          : null,
        language: formLanguage,
        registration_subtitle: formRegSubtitle.trim() || null,
        registration_description: formRegDescription.trim() || null,
        custom_age_ranges: formPreferences.ageRanges,
        custom_genders: Array.from(new Set([
          ...formPreferences.genders,
          ...(!isProfessional && formSecondaryLinkEnabled
            ? [formPrimaryTargetGender, formSecondaryTargetGender].filter(Boolean)
            : []),
        ])),
        custom_preferences: formPreferences.preferences,
        custom_dating_preferences: formPreferences.datingPreferences,
        group_rounds: formGroupRoundsEnabled && formGroupRounds.length > 0 ? formGroupRounds : null,
        custom_registration_form: customFormEnabled && customFormFields.length > 0
          ? { fields: customFormFields, formMode: "custom" }
          : null,
        super_like_enabled: !isProfessional ? formSuperLikeEnabled : false,
        repeat_request_enabled: !isProfessional ? formRepeatRequestEnabled : false,
        crush_enabled: !isProfessional ? formCrushEnabled : false,
        wrapped_enabled: !isProfessional ? formWrappedEnabled : false,
        wrapped_questions: !isProfessional && formWrappedEnabled ? formWrappedQuestions : null,
        social_game: !isProfessional
          ? serializeIcebreakers({
              ...formSocialGame,
              enabled: formSocialGame.enabled,
              games: {
                ...formSocialGame.games,
                who_is_who: {
                  ...formSocialGame.games.who_is_who,
                  questions: formSocialGame.games.who_is_who.questions.filter(
                    (q) => q.label_es.trim() || q.label_en.trim()
                  ),
                },
              },
            })
          : serializeIcebreakers({ ...formSocialGame, enabled: false }),
        languages_enabled: !isProfessional ? formLanguagesEnabled : false,
        language_choice_enabled: formLangChoice,
        available_languages: !isProfessional && formLanguagesEnabled ? formAvailableLanguages : [],
        checkin_opens_minutes_before: formCheckinMinutes,
        code_send_mode: formCodeSendMode,
        reminder_mode: formReminderMode,
        reminder_scheduled_at: formReminderMode === "custom" && formReminderScheduledAt ? formReminderScheduledAt : null,
        tables_generation_mode: formTablesGenerationMode,
        registration_requirements_enabled: !isProfessional ? formRegRequirementsEnabled : false,
        slot_quotas: !isProfessional && formRegRequirementsEnabled ? synchronizeQuotas(formSlotQuotas, formPreferences.ageRanges) : null,
        quota_waitlist_enabled: !isProfessional ? formQuotaWaitlistEnabled : true,
        waitlist_promotion_mode: formWaitlistPromotionMode === "manual" ? "manual" : "auto",
        payment_tracking_enabled: formPaymentTrackingEnabled,
        payment_amount_cents: formPaymentTrackingEnabled && formPaymentAmount !== "" && !isNaN(Number(formPaymentAmount))
          ? Math.round(Number(formPaymentAmount) * 100)
          : null,
        payment_currency: formPaymentCurrency || "EUR",
        registration_highlights: mergeEventSections(formHighlights.filter((h) => h.label.trim() && h.text.trim()), formSections),
        payment_instructions: formPaymentTrackingEnabled && formPaymentInstructions.trim() ? formPaymentInstructions.trim() : null,
        payment_reminders_enabled: formPaymentTrackingEnabled && formPaymentRemindersEnabled,
        payment_reminder_first_hours: Math.max(1, Number(formPaymentReminderFirstHours) || 24),
        payment_reminder_second_hours: formPaymentReminderSecondEnabled
          ? Math.max(
              Math.max(1, Number(formPaymentReminderFirstHours) || 24) + 1,
              Number(formPaymentReminderSecondHours) || 48
            )
          : null,
      };

      // Handle preliminary round
      if (!isProfessional && formPreliminaryRoundEnabled) {
        // Never wipe an ongoing preliminary round: keep tables, start time,
        // confirmations and dismissed tables if they already exist.
        const { data: currentEventRow } = await supabase
          .from("events")
          .select("preliminary_round")
          .eq("id", eventId)
          .maybeSingle();
        const existingPrelim = (currentEventRow as any)?.preliminary_round;
        updates.preliminary_round = existingPrelim && typeof existingPrelim === "object"
          ? { ...existingPrelim, enabled: true }
          : { enabled: true, tables: [], started_at: null };
      } else if (!formPreliminaryRoundEnabled) {
        updates.preliminary_round = null;
      }

      // Handle game mode (Modo lúdico) — Enterprise + Social only
      if (!isProfessional && canUseGameMode && formGameMode.enabled && formGameMode.dynamics.length > 0) {
        // Preserve existing 'played' map so live preliminary state is not lost
        const existingPlayed =
          (initialGameMode && typeof initialGameMode === "object" && (initialGameMode as any).played) || {};
        updates.game_mode = {
          enabled: true,
          dynamics: formGameMode.dynamics,
          played: existingPlayed,
        };
      } else if (!formGameMode.enabled) {
        updates.game_mode = null;
      }

      if (isProfessional) {
        const updatedProfConfig = {
          ...(professionalConfig || {}),
          rotation_type: formB2BRotation,
        };
        updates.professional_config = updatedProfConfig;
      }

      const { error } = await supabase
        .from("events")
        .update(updates)
        .eq("id", eventId);

      if (error) throw error;

      onUpdate({
        ...updates,
        rotation_mode: formRotationMode as string,
      });

      toast({
        title: "Ajustes guardados",
        description: "La configuración del evento se ha actualizado correctamente",
      });
    } catch (error: any) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: "No se pudieron guardar los ajustes",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Determine which fields to show in the preview
  const previewFields = customFormEnabled && customFormFields.length > 0
    ? customFormFields
    : getDefaultFields(isProfessional ? "professional" : "social");

  return (
    <>
      <Card>
        <CardHeader className="sticky top-0 z-20 bg-card/95 backdrop-blur border-b rounded-t-xl">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle>Ajustes del evento</CardTitle>
              <CardDescription className="mt-1">
                {isLocked
                  ? "Algunos ajustes estructurales están bloqueados porque el evento ya ha comenzado"
                  : "Modifica la configuración del evento antes de iniciarlo"}
              </CardDescription>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button asChild variant="outline" size="sm">
                <a href={`/${slugifyEventName(formSlug)}`} target="_blank" rel="noreferrer">
                  <Eye className="w-4 h-4 mr-1" />
                  Ver inscripción
                </a>
              </Button>
              <Button size="sm" onClick={handleSave} disabled={isSaving}>
                {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Guardar cambios
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <Tabs value={settingsTab} onValueChange={setSettingsTab} className="w-full">
            <div className="overflow-x-auto -mx-1 px-1 mb-6">
              <TabsList className="w-max min-w-full justify-start">
                <TabsTrigger value="info">Información pública</TabsTrigger>
                <TabsTrigger value="inscripcion">Inscripción y plazas</TabsTrigger>
                <TabsTrigger value="pago">Pago y comunicaciones</TabsTrigger>
                <TabsTrigger value="dinamica">Dinámica</TabsTrigger>
                {!isProfessional && <TabsTrigger value="extras">Experiencia y extras</TabsTrigger>}
                <TabsTrigger value="avanzado">Avanzado</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="info" className="space-y-6 mt-0">
              <div className="rounded-lg border p-4 space-y-2">
                <p className="text-sm text-muted-foreground">¿Es una nueva edición de un evento anterior? Busca ese evento para crear una serie y vincular ambas ediciones.</p>
                <Button type="button" variant="outline" onClick={() => setSettingsTab("avanzado")}>
                  {seriesId ? "Gestionar serie en Avanzado" : "Buscar evento anterior y crear serie"}
                </Button>
              </div>
<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="event-name">Nombre del evento</Label>
              <Input
                id="event-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-slug">Enlace público</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground whitespace-nowrap">
                  {typeof window !== "undefined" ? window.location.host : "kleff.es"}/
                </span>
                <Input
                  id="event-slug"
                  value={formSlug}
                  placeholder="mi-evento"
                  onChange={(e) => setFormSlug(slugifyEventDraft(e.target.value))}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Enlaces: /{slugifyEventName(formSlug) || "mi-evento"} (registro) · /check-in · /usuario · /mesas · /seleccion
              </p>

            </div>
            <div className="space-y-2">
              <Label htmlFor="event-date">Fecha</Label>
              <Input
                id="event-date"
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-time">Hora</Label>
              <Input
                id="event-time"
                type="time"
                value={formEventTime}
                onChange={(e) => setFormEventTime(e.target.value)}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="event-location">Ubicación</Label>
              <Input
                id="event-location"
                placeholder="Ej: Restaurante El Encuentro, C/ Gran Vía 12"
                value={formEventLocation}
                onChange={(e) => setFormEventLocation(e.target.value)}
              />
            </div>
</div>
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <Label className="text-base">Idioma del evento</Label>
              <p className="text-sm text-muted-foreground">
                Idioma del formulario de inscripción y las comunicaciones con participantes
              </p>
            </div>
            <Select value={formLanguage} onValueChange={(v) => setFormLanguage(v as "es" | "en")}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="es">🇪🇸 Español</SelectItem>
                <SelectItem value="en">🇬🇧 English</SelectItem>
              </SelectContent>
            </Select>
          </div>
            <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Datos destacados del formulario</CardTitle>
              <CardDescription>Fecha, lugar y precio se muestran solos. Añade aquí otros datos (plazas, idiomas, juegos…) para destacarlos en la ficha.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {formHighlights.map((h, i) => (
                <div key={i} className="grid grid-cols-[3.5rem_1fr] sm:grid-cols-[3.5rem_9rem_1fr_auto] gap-2 items-start">
                  <Input value={h.emoji} maxLength={4} className="text-center" onChange={(e) => setFormHighlights((p) => p.map((x, j) => j === i ? { ...x, emoji: e.target.value } : x))} />
                  <Input value={h.label} placeholder="Etiqueta" onChange={(e) => setFormHighlights((p) => p.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
                  <Input value={h.text} placeholder="Texto" className="col-span-2 sm:col-span-1" onChange={(e) => setFormHighlights((p) => p.map((x, j) => j === i ? { ...x, text: e.target.value } : x))} />
                  <Button type="button" variant="ghost" size="sm" className="col-span-2 sm:col-span-1" onClick={() => setFormHighlights((p) => p.filter((_, j) => j !== i))}>Quitar</Button>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                {HIGHLIGHT_PRESETS.filter((p) => !["Lugar", "Precio", "Fecha"].includes(p.label)).map((p) => (
                  <Button key={p.label} type="button" variant="outline" size="sm" onClick={() => setFormHighlights((prev) => [...prev, { emoji: p.emoji, label: p.label, text: "" }])}>
                    {p.emoji} {p.label}
                  </Button>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => setFormHighlights((prev) => [...prev, { emoji: "✨", label: "", text: "" }])}>+ Otro</Button>
              </div>
              <p className="text-xs text-muted-foreground">Recuerda guardar los ajustes.</p>
            </CardContent>
          </Card>
            </TabsContent>
            <TabsContent value="inscripcion" className="space-y-6 mt-0">
          {/* Registration Form Customization */}
          <div className="space-y-4 p-4 border rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-base">Personalización del formulario de inscripción</Label>
                <p className="text-sm text-muted-foreground">
                  Personaliza el subtítulo, la descripción y los campos del formulario
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setShowPreviewModal(true)}>
                <Eye className="w-4 h-4 mr-1" />
                Vista previa
              </Button>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reg-subtitle">Subtítulo del formulario</Label>
              <Input
                id="reg-subtitle"
                value={formRegSubtitle}
                onChange={(e) => setFormRegSubtitle(e.target.value)}
                placeholder={formLanguage === "en" ? "e.g. Fill in your details to participate" : "Ej: Completa tus datos para participar"}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reg-description">📖 Acerca del evento</Label>
              <p className="text-xs text-muted-foreground">Presentación breve y ambiente. Fecha, lugar y precio ya salen en la ficha: no hace falta repetirlos.</p>
              <RichTextEditor
                value={formRegDescription}
                onChange={setFormRegDescription}
                placeholder={formLanguage === "en" ? "e.g. Additional event info, dress code, location details..." : "Ej: Información adicional del evento, código de vestimenta, ubicación..."}
                minHeight="120px"
              />
            </div>

            <div className="space-y-2">
              <Label>⚙️ ¿Cómo funciona?</Label>
              <p className="text-xs text-muted-foreground">Pasos o dinámica del evento. Se muestra en una tarjeta propia.</p>
              <RichTextEditor value={formSections.how} onChange={(v) => setFormSections((p) => ({ ...p, how: v }))} minHeight="120px" />
            </div>
            <div className="space-y-2">
              <Label>⚠️ Importante</Label>
              <p className="text-xs text-muted-foreground">Avisos imprescindibles (proceso de registro, requisitos…). Se muestra en una caja destacada.</p>
              <RichTextEditor value={formSections.important} onChange={(v) => setFormSections((p) => ({ ...p, important: v }))} minHeight="100px" />
            </div>

            {/* Custom Registration Form Fields */}
            <div className="border-t pt-4 mt-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-muted-foreground" />
                  <Label className="text-sm font-medium">Campos personalizados del formulario</Label>
                </div>
                <Switch
                  checked={customFormEnabled}
                  onCheckedChange={(checked) => {
                    setCustomFormEnabled(checked);
                    if (checked && customFormFields.length === 0) {
                      setCustomFormFields(getDefaultFields(isProfessional ? "professional" : "social"));
                    }
                  }}
                />
              </div>
              {customFormEnabled && (
                <RegistrationFormEditor
                  fields={customFormFields}
                  onChange={setCustomFormFields}
                  eventModule={isProfessional ? "professional" : "social"}
                />
              )}
            </div>
          </div>
          {!isProfessional && (
            <div className="p-4 border rounded-lg space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex-1 pr-4">
                  <Label className="text-base">Segundo enlace de inscripción</Label>
                  <p className="text-sm text-muted-foreground">
                    Dos direcciones distintas con su propio texto que llevan al mismo evento (por ejemplo, una para chicas y otra para chicos).
                  </p>
                </div>
                <Switch checked={formSecondaryLinkEnabled} onCheckedChange={setFormSecondaryLinkEnabled} />
              </div>

              {formSecondaryLinkEnabled && (
                <div className="space-y-4 pt-3 border-t">
                  <div className="space-y-2">
                    <Label>Enlace principal · público al que se dirige</Label>
                    <Select value={formPrimaryTargetGender || "none"} onValueChange={(v) => setFormPrimaryTargetGender(v === "none" ? "" : v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sin preselección" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sin preselección</SelectItem>
                        {Array.from(new Set(["Hombre", "Mujer", "No binario", ...formPreferences.genders])).map((g) => (
                          <SelectItem key={g} value={g}>{g}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="event-secondary-slug">Dirección del segundo enlace</Label>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground whitespace-nowrap">
                        {typeof window !== "undefined" ? window.location.host : "kleff.es"}/
                      </span>
                      <Input
                        id="event-secondary-slug"
                        value={formSecondarySlug}
                        placeholder="mi-evento-chicos"
                        onChange={(e) => setFormSecondarySlug(slugifyEventDraft(e.target.value))}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Segundo enlace · público al que se dirige</Label>
                    <Select value={formSecondaryTargetGender || "none"} onValueChange={(v) => setFormSecondaryTargetGender(v === "none" ? "" : v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Sin preselección" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sin preselección</SelectItem>
                        {Array.from(new Set(["Hombre", "Mujer", "No binario", ...formPreferences.genders])).map((g) => (
                          <SelectItem key={g} value={g}>{g}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Al guardar, el público elegido se añade automáticamente a los géneros admitidos del evento.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="event-secondary-name">Título del evento en el segundo enlace</Label>
                    <Input
                      id="event-secondary-name"
                      value={formSecondaryEventName}
                      placeholder="Ej: Slow Friending · Edición Chicos"
                      onChange={(e) => setFormSecondaryEventName(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Si lo dejas en blanco se usa el título general del evento. Se muestra en la página pública y en los correos de quienes entran por este enlace.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="event-secondary-subtitle">Subtítulo del segundo enlace</Label>
                    <Input
                      id="event-secondary-subtitle"
                      value={formSecondarySubtitle}
                      placeholder="Ej: Mesas solo para chicos"
                      onChange={(e) => setFormSecondarySubtitle(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Descripción del segundo enlace</Label>
                    <RichTextEditor
                      value={formSecondaryDescription}
                      onChange={setFormSecondaryDescription}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
          {!isProfessional && (
            <EventPreferencesEditor
              value={formPreferences}
              onChange={(preferences) => {
                setFormPreferences(preferences);
                setFormSlotQuotas(quotas => synchronizeQuotas(quotas, preferences.ageRanges));
              }}
            />
          )}

          {!isProfessional && (
            <EventQuotasEditor
              enabled={formRegRequirementsEnabled}
              onEnabledChange={setFormRegRequirementsEnabled}
              quotas={synchronizeQuotas(formSlotQuotas, formPreferences.ageRanges)}
              onQuotasChange={setFormSlotQuotas}
              availableGenders={formPreferences.genders}
              availableAgeRanges={formPreferences.ageRanges}
              waitlistEnabled={formQuotaWaitlistEnabled}
              onWaitlistEnabledChange={setFormQuotaWaitlistEnabled}
            />
          )}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lista de espera</CardTitle>
              <CardDescription>
                Decide qué ocurre cuando se libera una plaza porque alguien se da de baja.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select value={formWaitlistPromotionMode} onValueChange={setFormWaitlistPromotionMode}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Automática por orden de lista</SelectItem>
                  <SelectItem value="manual">Manual: decide el organizador</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {formWaitlistPromotionMode === "manual"
                  ? "Al producirse una baja no se inscribe a nadie automáticamente: tú eliges a quién inscribir desde la pestaña Lista de espera."
                  : "Al producirse una baja se inscribe automáticamente a la primera persona de la lista que cumpla las cuotas."}
              </p>
            </CardContent>
          </Card>
            </TabsContent>
            <TabsContent value="pago" className="space-y-6 mt-0">
<Card>
            <CardHeader>
              <CardTitle className="text-base">Seguimiento de pagos</CardTitle>
              <CardDescription>
                Activa esta opción si cobras la entrada del evento desde otra plataforma. Podrás marcar manualmente qué participantes han pagado desde la lista de participantes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="payment-tracking-toggle" className="cursor-pointer">
                  Habilitar seguimiento de pagos
                </Label>
                <Switch
                  id="payment-tracking-toggle"
                  checked={formPaymentTrackingEnabled}
                  onCheckedChange={setFormPaymentTrackingEnabled}
                />
              </div>

              {formPaymentTrackingEnabled && (
                <div className="space-y-3 pt-3 border-t">
                  <div className="space-y-3 pb-3 border-b">
                    <div className="grid grid-cols-[1fr_auto] gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="payment-amount">Precio por persona</Label>
                        <Input
                          id="payment-amount"
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder="5.00"
                          value={formPaymentAmount}
                          onChange={(e) => setFormPaymentAmount(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Moneda</Label>
                        <Select value={formPaymentCurrency} onValueChange={setFormPaymentCurrency}>
                          <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="EUR">EUR</SelectItem>
                            <SelectItem value="USD">USD</SelectItem>
                            <SelectItem value="GBP">GBP</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="payment-instructions">Instrucciones de pago</Label>
                      <Textarea
                        id="payment-instructions"
                        rows={4}
                        placeholder="Ej.: Bizum al 600 000 000 indicando tu nombre, o transferencia a ES00…"
                        value={formPaymentInstructions}
                        onChange={(e) => setFormPaymentInstructions(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        El precio y estas instrucciones se muestran destacados en el formulario público. Así puedes quitarlos de la descripción.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="payment-reminders-toggle" className="cursor-pointer">
                        Recordatorios automáticos de pago
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Envía un email a los participantes con la inscripción aún pendiente de pago. Personaliza la plantilla en "Ajustes de comunicación → Recordatorio pago".
                      </p>
                    </div>
                    <Switch
                      id="payment-reminders-toggle"
                      checked={formPaymentRemindersEnabled}
                      onCheckedChange={setFormPaymentRemindersEnabled}
                    />
                  </div>

                  {formPaymentRemindersEnabled && (
                    <div className="space-y-3 ml-1">
                      <div className="flex items-center gap-3">
                        <Label className="text-sm w-44 shrink-0">1.º recordatorio (horas)</Label>
                        <Input
                          type="number"
                          min={1}
                          max={720}
                          value={formPaymentReminderFirstHours}
                          onChange={(e) => setFormPaymentReminderFirstHours(Number(e.target.value) || 24)}
                          className="w-24"
                        />
                        <span className="text-xs text-muted-foreground">tras la inscripción</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 w-44 shrink-0">
                          <Switch
                            id="second-reminder-toggle"
                            checked={formPaymentReminderSecondEnabled}
                            onCheckedChange={setFormPaymentReminderSecondEnabled}
                          />
                          <Label htmlFor="second-reminder-toggle" className="text-sm cursor-pointer">
                            2.º recordatorio
                          </Label>
                        </div>
                        <Input
                          type="number"
                          min={formPaymentReminderFirstHours + 1}
                          max={720}
                          value={formPaymentReminderSecondHours}
                          onChange={(e) => setFormPaymentReminderSecondHours(Number(e.target.value) || 48)}
                          disabled={!formPaymentReminderSecondEnabled}
                          className="w-24"
                        />
                        <span className="text-xs text-muted-foreground">horas tras la inscripción</span>
                      </div>

                      <p className="text-xs text-muted-foreground">
                        Los recordatorios se detienen automáticamente al marcar al participante como pagado.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          {/* Code send mode */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex-1 mr-4">
              <Label className="text-base flex items-center gap-2">
                <KeyRound className="w-4 h-4" />
                Envío de códigos de acceso
              </Label>
              <p className="text-sm text-muted-foreground mt-1">
                {formCodeSendMode === "on_registration"
                  ? "El código se envía automáticamente junto con la confirmación de inscripción"
                  : formCodeSendMode === "automatic"
                    ? "El código se envía automáticamente 24h antes del evento. Si alguien se inscribe con menos de 24h, lo recibe al momento"
                    : "Tú decides cuándo enviar los códigos manualmente desde el panel de participantes"}
              </p>
            </div>
            <Select value={formCodeSendMode} onValueChange={setFormCodeSendMode}>
              <SelectTrigger className="w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="on_registration">Al registrarse</SelectItem>
                <SelectItem value="automatic">Automático (24h antes)</SelectItem>
                <SelectItem value="manual">Manual</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Reminder mode */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex-1 mr-4">
              <Label className="text-base flex items-center gap-2">
                <Bell className="w-4 h-4" />
                Recordatorio del evento
              </Label>
              <p className="text-sm text-muted-foreground mt-1">
                {formReminderMode === "manual"
                  ? "Envía recordatorios manualmente desde el panel del evento"
                  : formReminderMode === "24h"
                    ? "Se enviará solo el día anterior al evento, a las 18:00"
                    : formReminderMode === "48h"
                      ? "Se enviará solo dos días antes del evento, a las 18:00"
                      : "Se enviará solo el día configurado, a las 18:00"}
              </p>
            </div>
            <Select value={formReminderMode} onValueChange={setFormReminderMode}>
              <SelectTrigger className="w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="manual">Manual</SelectItem>
                <SelectItem value="24h">El día anterior (18:00)</SelectItem>
                <SelectItem value="48h">Dos días antes (18:00)</SelectItem>
                <SelectItem value="custom">Personalizado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {formReminderMode === "custom" && (
            <div className="ml-4 p-4 border rounded-lg bg-muted/30">
              <Label className="text-sm">Fecha y hora del recordatorio</Label>
              <Input
                type="datetime-local"
                value={formReminderScheduledAt}
                onChange={(e) => setFormReminderScheduledAt(e.target.value)}
                className="mt-2 w-64"
              />
            </div>
          )}
            </TabsContent>
            <TabsContent value="dinamica" className="space-y-6 mt-0">
<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="event-rounds">Número de rondas {isLocked && <Lock className="w-3 h-3 inline text-muted-foreground" />}</Label>
              <Input
                id="event-rounds"
                type="number"
                min={1}
                max={20}
                value={formRounds}
                onChange={(e) => setFormRounds(parseInt(e.target.value) || 1)}
                disabled={isLocked}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-table-size">Tamaño de mesa</Label>
              {customTablesActive ? (
                <div className="flex items-center gap-2">
                  <div className="flex-1 px-3 py-2 rounded-md border bg-muted/40 text-sm">
                    Personalizado · {formCustomTables!.tables.length} mesas · {formCustomTables!.tables.reduce((a, t) => a + (t.capacity || 0), 0)} plazas
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={() => setShowCustomTablesDialog(true)}>
                    Editar
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => persistCustomTables(null)}>
                    Quitar
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Input
                    id="event-table-size"
                    type="number"
                    min={2}
                    max={12}
                    value={formTableSize}
                    onChange={(e) => setFormTableSize(parseInt(e.target.value) || 2)}
                    className="flex-1"
                  />
                  {canUseCustomTables && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setShowCustomTablesDialog(true)}
                      title="Configurar mesas con capacidades individuales"
                    >
                      <Settings2 className="w-4 h-4 mr-1" />
                      Personalizar
                    </Button>
                  )}
                </div>
              )}
              {isLocked && (
                <p className="text-xs text-muted-foreground">
                  Los cambios se aplicarán al regenerar las mesas desde el panel del evento.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-duration">Duración de ronda (segundos)</Label>
              <Input
                id="event-duration"
                type="number"
                min={60}
                max={3600}
                step={30}
                value={formRoundDuration}
                onChange={(e) => setFormRoundDuration(parseInt(e.target.value) || 300)}
              />
              <p className="text-xs text-muted-foreground">
                {Math.floor(formRoundDuration / 60)} min {formRoundDuration % 60 > 0 ? `${formRoundDuration % 60} seg` : ""}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Modo de rotación {isLocked && <Lock className="w-3 h-3 inline text-muted-foreground" />}</Label>
              <Select value={formRotationMode} onValueChange={(v) => setFormRotationMode(v as "fixed_host" | "all_rotate")} disabled={isLocked}>
                <SelectTrigger disabled={isLocked}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed_host">Anfitrión fijo</SelectItem>
                  <SelectItem value="all_rotate">Todos rotan</SelectItem>
                </SelectContent>
              </Select>
            </div>
</div>
          {isProfessional && (
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <Label className="text-base">Tipo de rotación B2B</Label>
                <p className="text-sm text-muted-foreground">
                  Define quién permanece fijo en la mesa y quién rota entre mesas
                </p>
              </div>
              <Select value={formB2BRotation} onValueChange={setFormB2BRotation}>
                <SelectTrigger className="w-64">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client_fixed">Clientes fijos – Proveedores rotan</SelectItem>
                  <SelectItem value="provider_fixed">Proveedores fijos – Clientes rotan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {!isProfessional && (
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <Label className="text-base">Paridad de género</Label>
                <p className="text-sm text-muted-foreground">
                  Intentar equilibrar hombres y mujeres en cada mesa
                </p>
              </div>
              <Switch
                checked={formGenderParity}
                onCheckedChange={setFormGenderParity}
              />
            </div>
          )}

          {!isProfessional && (
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex-1 pr-4">
                <Label className="text-base">Distribución de mesas</Label>
                <p className="text-sm text-muted-foreground">
                  <strong>Mixtas:</strong> hombres y mujeres pueden compartir mesa.<br />
                  <strong>100% mismo género:</strong> mesas exclusivas de chicas y mesas exclusivas de chicos, sin mezclar.
                </p>
              </div>
              <Select value={formTableGenderMode} onValueChange={setFormTableGenderMode}>
                <SelectTrigger className="w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mixed">Mixtas (estándar)</SelectItem>
                  <SelectItem value="single_gender">100% mismo género</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          {!isProfessional && (
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex-1 pr-4">
                <Label className="text-base">Generación de rondas</Label>
                <p className="text-sm text-muted-foreground">
                  <strong>Anticipada:</strong> todas las rondas se generan al iniciar el evento.<br />
                  <strong>Justo a tiempo:</strong> cada ronda se genera al finalizar la anterior, excluyendo bajas/cancelaciones.
                </p>
              </div>
              <Select value={formTablesGenerationMode} onValueChange={setFormTablesGenerationMode}>
                <SelectTrigger className="w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="upfront">Anticipada (al iniciar)</SelectItem>
                  <SelectItem value="per_round">Justo a tiempo (por ronda)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Check-in timing */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div>
              <Label className="text-base">Apertura del check-in</Label>
              <p className="text-sm text-muted-foreground">
                Tiempo antes del evento en que los participantes pueden hacer check-in
              </p>
            </div>
            <Select value={String(formCheckinMinutes)} onValueChange={(v) => setFormCheckinMinutes(Number(v))}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Solo manualmente</SelectItem>
                <SelectItem value="30">30 minutos antes</SelectItem>
                <SelectItem value="60">1 hora antes</SelectItem>
                <SelectItem value="120">2 horas antes</SelectItem>
                <SelectItem value="180">3 horas antes</SelectItem>
                <SelectItem value="360">6 horas antes</SelectItem>
                <SelectItem value="720">12 horas antes</SelectItem>
                <SelectItem value="1440">24 horas antes</SelectItem>
                <SelectItem value="2880">48 horas antes</SelectItem>
                <SelectItem value="99999">Siempre abierto</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {/* Preliminary Round - Social only, Enterprise feature */}
          {!isProfessional && (
            <FeatureGate feature="preliminary_round">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <Label className="text-base">🎯 Ronda Preliminar</Label>
                  <p className="text-sm text-muted-foreground">
                    Crea mesas de relleno mientras los participantes llegan, sin tener en cuenta preferencias. 
                    Ideal para que nadie espere sentado antes de iniciar el evento.
                  </p>
                </div>
                <Switch
                  checked={formPreliminaryRoundEnabled}
                  onCheckedChange={setFormPreliminaryRoundEnabled}
                />
              </div>
            </FeatureGate>
          )}
          {!isProfessional && (
            <GroupRoundsEditor
              enabled={formGroupRoundsEnabled}
              onEnabledChange={setFormGroupRoundsEnabled}
              groupRounds={formGroupRounds}
              onGroupRoundsChange={setFormGroupRounds}
              totalRounds={formRounds}
              defaultTableSize={formTableSize}
            />
          )}
            </TabsContent>
            <TabsContent value="extras" className="space-y-6 mt-0">
          {!isProfessional && (
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <Label className="text-base">⭐ Super Like</Label>
                <p className="text-sm text-muted-foreground">
                  Permite a cada participante enviar 1 Super Like por evento. El destinatario recibirá un email anónimo animándole a enviar sus selecciones.
                </p>
              </div>
              <Switch
                checked={formSuperLikeEnabled}
                onCheckedChange={setFormSuperLikeEnabled}
              />
            </div>
          )}

          {!isProfessional && (
            <FeatureGate feature="repeat_request" showUpgrade={false}>
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1 pr-4">
                  <Label className="text-base">🔁 Función "Repetir"</Label>
                  <p className="text-sm text-muted-foreground">
                    Permite a cada participante solicitar una vez por evento volver a coincidir con un compañero de mesa anterior. Si el destinatario acepta, se crea una inclusión automática para la siguiente ronda generada.
                  </p>
                </div>
                <Switch
                  checked={formRepeatRequestEnabled}
                  onCheckedChange={setFormRepeatRequestEnabled}
                />
              </div>
            </FeatureGate>
          )}

          {!isProfessional && (
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex-1 pr-4">
                <Label className="text-base">💘 Función "Flechazo"</Label>
                <p className="text-sm text-muted-foreground">
                  Permite a cada participante enviar 1 Flechazo directo por evento. El destinatario recibe un email para aceptar o rechazar. Si acepta, ambos reciben los datos de contacto del otro y, si aún quedan rondas, se sentarán en la misma mesa.
                </p>
              </div>
              <Switch
                checked={formCrushEnabled}
                onCheckedChange={setFormCrushEnabled}
              />
            </div>
          )}

          {!isProfessional && (
            <div className="p-4 border rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex-1 pr-4">
                  <Label className="text-base">✨ Modo Wrapped</Label>
                  <p className="text-sm text-muted-foreground">
                    Añade un formulario de intereses en 2 pasos y calcula compatibilidad entre participantes. Los intereses se reutilizan en futuros eventos Wrapped del mismo organizador.
                  </p>
                </div>
                <Switch
                  checked={formWrappedEnabled}
                  onCheckedChange={setFormWrappedEnabled}
                />
              </div>
              {formWrappedEnabled && (
                <div className="flex items-center justify-between pt-3 border-t">
                  <p className="text-sm text-muted-foreground">
                    {formWrappedQuestions.length} preguntas de intereses configuradas
                  </p>
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowWrappedEditor(true)}>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Personalizar preguntas
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex-1 pr-4">
                  <Label className="text-base flex items-center gap-2">
                    <Languages className="w-4 h-4" /> Permitir a los participantes elegir idioma (ES / EN)
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Muestra un selector ES | EN en el formulario, el panel de usuario, la selección y las mesas. Los textos que has escrito tú se muestran tal cual.
                  </p>
                </div>
                <Switch checked={formLangChoice} onCheckedChange={setFormLangChoice} />
              </div>
            </div>

          {!isProfessional && <EventGamesCatalogEditor eventId={eventId} />}

          {!isProfessional && (
            <div className="p-4 border rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex-1 pr-4">
                  <Label className="text-base flex items-center gap-2">
                    <Languages className="w-4 h-4" /> Idiomas que hablan los asistentes
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Muestra un selector de idiomas en el formulario de inscripción. Se tiene en cuenta al generar las mesas para agrupar personas con idiomas en común.
                  </p>
                </div>
                <Switch
                  checked={formLanguagesEnabled}
                  onCheckedChange={setFormLanguagesEnabled}
                />
              </div>
              {formLanguagesEnabled && (
                <div className="pt-3 border-t space-y-2">
                  <p className="text-xs text-muted-foreground">Idiomas disponibles en el formulario:</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {AVAILABLE_LANGUAGE_OPTIONS.map((opt) => {
                      const checked = formAvailableLanguages.includes(opt.code);
                      return (
                        <label key={opt.code} className="flex items-center gap-2 p-2 rounded-md border cursor-pointer hover:bg-muted/50">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(v) => {
                              setFormAvailableLanguages((prev) =>
                                v ? Array.from(new Set([...prev, opt.code])) : prev.filter((c) => c !== opt.code)
                              );
                            }}
                          />
                          <span className="text-sm">{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
          {/* Social game «¿Quién es quién?» — Social only */}
          {!isProfessional && (
            <IcebreakersEditor value={formSocialGame} onChange={setFormSocialGame} wrappedEnabled={formWrappedEnabled} />
          )}

          {/* Game Mode (Modo lúdico) — Enterprise + Social only */}
          {!isProfessional && canUseGameMode && (
            <GameModeEditor
              value={formGameMode}
              onChange={setFormGameMode}
              estimatedTables={Math.max(1, Math.ceil(Math.max(participantsCount || 0, formTableSize) / Math.max(formTableSize, 1)))}
              totalRounds={formRounds}
              participantsCount={participantsCount || 0}
            />
          )}
            </TabsContent>
            <TabsContent value="avanzado" className="space-y-6 mt-0">
{user ? (
          <EventSeriesManager
            organizerUserId={user.id}
            organizerSlug={organizer?.slug}
            seriesId={seriesId}
            eventId={eventId}
            onSeriesChange={async (value, alreadySaved = false) => {
              if (!alreadySaved) {
                let request = supabase.from("events").update({ series_id: value } as never).eq("id", eventId);
                request = seriesId ? request.eq("series_id", seriesId) : request.is("series_id", null);
                const { data, error } = await request.select("id").single();
                if (error) throw error;
                if (!data) throw { code: "P0001", message: "La serie ha cambiado. Recarga la página antes de continuar" };
              }
              setSeriesId(value);
              onUpdate({ series_id: value });
            }}
          />
) : null}
            </TabsContent>
          </Tabs>
          <div className="flex justify-end mt-6 pt-4 border-t">
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Guardar cambios
            </Button>
          </div>
        </CardContent>
      </Card>



      {/* Registration Form Preview Modal */}
      <RegistrationFormPreviewModal
        open={showPreviewModal}
        onOpenChange={setShowPreviewModal}
        fields={previewFields}
        eventName={formName}
        eventDate={formDate}
        eventTime={formEventTime || null}
        eventLocation={formEventLocation || null}
        registrationSubtitle={formRegSubtitle || null}
        registrationDescription={formRegDescription || null}
        eventLang={formLanguage}
        ageRanges={formPreferences.ageRanges}
        highlights={mergeEventSections(formHighlights, formSections)}
        paymentInfo={{
          enabled: formPaymentTrackingEnabled,
          amountCents: formPaymentAmount !== "" && !isNaN(Number(formPaymentAmount)) ? Math.round(Number(formPaymentAmount) * 100) : null,
          currency: formPaymentCurrency || "EUR",
          instructions: formPaymentInstructions.trim() || null,
        }}
      />

      <CustomTableLayoutDialog
        open={showCustomTablesDialog}
        onOpenChange={setShowCustomTablesDialog}
        defaultCapacity={formTableSize}
        initialLayout={formCustomTables}
        onSave={(layout) => persistCustomTables(layout)}
      />

      <WrappedQuestionsEditor
        open={showWrappedEditor}
        onOpenChange={setShowWrappedEditor}
        value={formWrappedQuestions}
        onSave={(qs) => setFormWrappedQuestions(qs)}
      />
    </>
  );
};

export default EventSettingsEditor;
