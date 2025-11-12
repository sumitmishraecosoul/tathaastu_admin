"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAuthStore } from "@/store/authStore";
import { apiRequest } from "@/lib/api";
import { motion } from "framer-motion";
import {
  RefreshCw,
  UserPlus,
  Users as UsersIcon,
  Mail,
  Phone,
  Building2,
  ShieldCheck,
  Pencil,
  Trash2,
  UserX,
  UserCheck,
} from "lucide-react";

interface Partner {
  id: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  name: string;
  email: string;
  phone?: string;
  status: "active" | "invited" | "suspended";
  role: string;
  partnerProfile?: {
    honorific?: string;
    businessName?: string;
    tagline?: string;
    specialization?: string;
    skills?: string[];
    languages?: string[];
    serviceChannels?: string[];
    experienceYears?: number;
    baseRate?: {
      amount?: number;
      currency?: string;
      unit?: "minute" | "session" | "hour";
    };
    packages?: Array<{
      name?: string;
      category?: string;
      durationMinutes?: number;
      price?: number;
      currency?: string;
      description?: string;
    }>;
    availabilityNotes?: string;
    bio?: string;
    website?: string;
    preferences?: {
      welcomeMessage?: string;
      followUpTemplate?: string;
      notificationChannels?: {
        email?: boolean;
        sms?: boolean;
        inApp?: boolean;
      };
    };
    visibility?: {
      featured?: boolean;
      showOnWebsite?: boolean;
      showInApp?: boolean;
    };
    payout?: {
      beneficiaryName?: string;
      accountNumber?: string;
      ifsc?: string;
      upi?: string;
      payoutFrequency?: "weekly" | "biweekly" | "monthly";
    };
  };
  createdAt: string;
  lastLoginAt?: string;
}

interface PartnerFormState {
  firstName: string;
  lastName: string;
  displayName: string;
  honorific: string;
  email: string;
  phone: string;
  password: string;
  businessName: string;
  tagline: string;
  specialization: string;
  skills: string;
  languages: string;
  serviceChannels: string;
  experienceYears: string;
  bio: string;
  website: string;
  baseRateAmount: string;
  baseRateCurrency: string;
  baseRateUnit: "minute" | "session" | "hour";
  availabilityNotes: string;
  welcomeMessage: string;
  followUpTemplate: string;
  notificationEmail: boolean;
  notificationSms: boolean;
  notificationInApp: boolean;
  featured: boolean;
  showOnWebsite: boolean;
  showInApp: boolean;
  payoutBeneficiary: string;
  payoutAccountNumber: string;
  payoutIfsc: string;
  payoutUpi: string;
  payoutFrequency: "weekly" | "biweekly" | "monthly";
}

const INITIAL_FORM_STATE: PartnerFormState = {
  firstName: "",
  lastName: "",
  displayName: "",
  honorific: "",
  email: "",
  phone: "",
  password: "",
  businessName: "",
  tagline: "",
  specialization: "",
  skills: "",
  languages: "",
  serviceChannels: "",
  experienceYears: "",
  bio: "",
  website: "",
  baseRateAmount: "",
  baseRateCurrency: "INR",
  baseRateUnit: "minute",
  availabilityNotes: "",
  welcomeMessage: "",
  followUpTemplate: "",
  notificationEmail: true,
  notificationSms: false,
  notificationInApp: true,
  featured: false,
  showOnWebsite: true,
  showInApp: true,
  payoutBeneficiary: "",
  payoutAccountNumber: "",
  payoutIfsc: "",
  payoutUpi: "",
  payoutFrequency: "monthly",
};

export default function PartnersPage() {
  const token = useAuthStore((state) => state.token);
  const currentUser = useAuthStore((state) => state.user);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const router = useRouter();

  const [partners, setPartners] = useState<Partner[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [formState, setFormState] = useState<PartnerFormState>(INITIAL_FORM_STATE);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null);
  const [packages, setPackages] = useState<
    Array<{
      id: string;
      name: string;
      category: string;
      durationMinutes: string;
      price: string;
      currency: string;
      description: string;
    }>
  >([]);
  const [packageDraft, setPackageDraft] = useState({
    name: "",
    category: "personal",
    durationMinutes: "",
    price: "",
    currency: "INR",
    description: "",
  });
  const [isFormExpanded, setIsFormExpanded] = useState(false);

  const canManagePartners = currentUser?.role === "superadmin";

  useEffect(() => {
    if (hasHydrated && !canManagePartners) {
      router.replace("/dashboard");
    }
  }, [hasHydrated, canManagePartners, router]);

  const loadPartners = async (showSpinner = true) => {
    if (!token) return;

    setError(null);
    if (showSpinner) {
      setIsLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const response = await apiRequest<{ success: boolean; data: Partner[] }>("/partners", {
        method: "GET",
        token,
        cache: "no-store",
      });

      if (!response.success) {
        throw new Error("Failed to load partners");
      }

      setPartners(response.data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to fetch partners";
      setError(message);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadPartners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleRefresh = () => {
    loadPartners(false);
  };

  const handleInputChange =
    (field: keyof PartnerFormState) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = event.currentTarget.value;
    setFormState((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const isFormValid = useMemo(() => {
    if (!formState.email) {
      return false;
    }

    if (!editingPartnerId && (!formState.password || formState.password.length < 6)) {
      return false;
    }

    if (editingPartnerId && formState.password && formState.password.length < 6) {
      return false;
    }

    if (!formState.displayName && !(formState.firstName && formState.lastName)) {
      return false;
    }
    return true;
  }, [formState, editingPartnerId]);
  const normalizeList = (value: string) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

  const toNumber = (value: string) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };


  const handleCreatePartner = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || !isFormValid) return;

    setFormError(null);
    setFormSuccess(null);
    setIsSubmitting(true);

    try {
      const payload: Record<string, unknown> = {
        firstName: formState.firstName || undefined,
        lastName: formState.lastName || undefined,
        displayName: formState.displayName || undefined,
        email: formState.email,
        phone: formState.phone || undefined,
        partnerProfile: {
          honorific: formState.honorific || undefined,
          businessName: formState.businessName || undefined,
          tagline: formState.tagline || undefined,
          specialization: formState.specialization || undefined,
          skills: normalizeList(formState.skills),
          languages: normalizeList(formState.languages),
          serviceChannels: normalizeList(formState.serviceChannels),
          experienceYears: toNumber(formState.experienceYears),
          bio: formState.bio || undefined,
          website: formState.website || undefined,
          availabilityNotes: formState.availabilityNotes || undefined,
          baseRate: {
            amount: toNumber(formState.baseRateAmount) ?? 0,
            currency: formState.baseRateCurrency || "INR",
            unit: formState.baseRateUnit,
          },
          packages: packages.map((pkg) => ({
            name: pkg.name,
            category: pkg.category,
            durationMinutes: toNumber(pkg.durationMinutes),
            price: toNumber(pkg.price),
            currency: pkg.currency,
            description: pkg.description || undefined,
          })),
          preferences: {
            welcomeMessage: formState.welcomeMessage || undefined,
            followUpTemplate: formState.followUpTemplate || undefined,
            notificationChannels: {
              email: formState.notificationEmail,
              sms: formState.notificationSms,
              inApp: formState.notificationInApp,
            },
          },
          visibility: {
            featured: formState.featured,
            showOnWebsite: formState.showOnWebsite,
            showInApp: formState.showInApp,
          },
          payout: {
            beneficiaryName: formState.payoutBeneficiary || undefined,
            accountNumber: formState.payoutAccountNumber || undefined,
            ifsc: formState.payoutIfsc || undefined,
            upi: formState.payoutUpi || undefined,
            payoutFrequency: formState.payoutFrequency,
          },
        },
      };

      if (!editingPartnerId || formState.password) {
        payload.password = formState.password;
      }

      const response = await apiRequest<{ success: boolean; data: Partner }>(
        editingPartnerId ? `/partners/${editingPartnerId}` : "/partners",
        {
          method: editingPartnerId ? "PUT" : "POST",
          token,
          data: payload,
        }
      );

      if (!response.success) {
        throw new Error("Failed to create partner");
      }

      setFormSuccess(editingPartnerId ? "Partner updated successfully." : "Partner account created successfully.");
      setPartners((prev) => {
        if (editingPartnerId) {
          return prev.map((partner) => (partner.id === editingPartnerId ? response.data : partner));
        }
        return [response.data, ...prev];
      });
      setFormState(INITIAL_FORM_STATE);
      setEditingPartnerId(null);
      setPackages([]);
      setPackageDraft({
        name: "",
        category: "personal",
        durationMinutes: "",
        price: "",
        currency: "INR",
        description: "",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to create partner";
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditPartner = (partner: Partner) => {
    setEditingPartnerId(partner.id);
    setFormError(null);
    setFormSuccess(null);
    setIsFormExpanded(true);
    setFormState({
      firstName: partner.firstName ?? "",
      lastName: partner.lastName ?? "",
      displayName: partner.displayName ?? "",
      honorific: partner.partnerProfile?.honorific ?? "",
      email: partner.email ?? "",
      phone: partner.phone ?? "",
      password: "",
      businessName: partner.partnerProfile?.businessName ?? "",
      tagline: partner.partnerProfile?.tagline ?? "",
      specialization: partner.partnerProfile?.specialization ?? "",
      skills: (partner.partnerProfile?.skills ?? []).join(", "),
      languages: (partner.partnerProfile?.languages ?? []).join(", "),
      serviceChannels: (partner.partnerProfile?.serviceChannels ?? []).join(", "),
      experienceYears: partner.partnerProfile?.experienceYears?.toString() ?? "",
      bio: partner.partnerProfile?.bio ?? "",
      website: partner.partnerProfile?.website ?? "",
      baseRateAmount: partner.partnerProfile?.baseRate?.amount?.toString() ?? "",
      baseRateCurrency: partner.partnerProfile?.baseRate?.currency ?? "INR",
      baseRateUnit: partner.partnerProfile?.baseRate?.unit ?? "minute",
      availabilityNotes: partner.partnerProfile?.availabilityNotes ?? "",
      welcomeMessage: partner.partnerProfile?.preferences?.welcomeMessage ?? "",
      followUpTemplate: partner.partnerProfile?.preferences?.followUpTemplate ?? "",
      notificationEmail: partner.partnerProfile?.preferences?.notificationChannels?.email ?? true,
      notificationSms: partner.partnerProfile?.preferences?.notificationChannels?.sms ?? false,
      notificationInApp: partner.partnerProfile?.preferences?.notificationChannels?.inApp ?? true,
      featured: partner.partnerProfile?.visibility?.featured ?? false,
      showOnWebsite: partner.partnerProfile?.visibility?.showOnWebsite ?? true,
      showInApp: partner.partnerProfile?.visibility?.showInApp ?? true,
      payoutBeneficiary: partner.partnerProfile?.payout?.beneficiaryName ?? "",
      payoutAccountNumber: partner.partnerProfile?.payout?.accountNumber ?? "",
      payoutIfsc: partner.partnerProfile?.payout?.ifsc ?? "",
      payoutUpi: partner.partnerProfile?.payout?.upi ?? "",
      payoutFrequency: partner.partnerProfile?.payout?.payoutFrequency ?? "monthly",
    });
    setPackages(
      (partner.partnerProfile?.packages ?? []).map((pkg) => ({
        id: `${pkg.name}-${Math.random().toString(36).slice(2)}`,
        name: pkg.name ?? "",
        category: pkg.category ?? "personal",
        durationMinutes: pkg.durationMinutes?.toString() ?? "",
        price: pkg.price?.toString() ?? "",
        currency: pkg.currency ?? "INR",
        description: pkg.description ?? "",
      }))
    );
  };

  const handleCancelEdit = () => {
    setEditingPartnerId(null);
    setFormState(INITIAL_FORM_STATE);
    setFormError(null);
    setFormSuccess(null);
    setPackages([]);
    setPackageDraft({
      name: "",
      category: "personal",
      durationMinutes: "",
      price: "",
      currency: "INR",
      description: "",
    });
    setIsFormExpanded(false);
  };

  const handleChangeStatus = async (partner: Partner, nextStatus: "active" | "suspended") => {
    if (!token) return;

    try {
      const response = await apiRequest<{ success: boolean; data: Partner }>(`/partners/${partner.id}`, {
        method: "PUT",
        token,
        data: {
          status: nextStatus,
        },
      });

      if (!response.success) {
        throw new Error("Unable to update status");
      }

      setPartners((prev) => prev.map((item) => (item.id === partner.id ? response.data : item)));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to update status";
      setError(message);
    }
  };

  const handleDeletePartner = async (partner: Partner) => {
    if (!token) return;
    const confirmed = window.confirm(
      `Are you sure you want to delete ${partner.name || partner.email}? This action cannot be undone.`
    );
    if (!confirmed) {
      return;
    }

    try {
      const response = await apiRequest<{ success: boolean; message: string }>(`/partners/${partner.id}`, {
        method: "DELETE",
        token,
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to delete partner");
      }

      setPartners((prev) => prev.filter((item) => item.id !== partner.id));

      if (editingPartnerId === partner.id) {
        handleCancelEdit();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to delete partner";
      setError(message);
    }
  };

  const handlePackageDraftChange = (field: keyof typeof packageDraft) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = event.currentTarget.value;
    setPackageDraft((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleAddPackage = () => {
    if (!packageDraft.name || !packageDraft.durationMinutes || !packageDraft.price) {
      setFormError("Please fill in package name, duration, and price before adding.");
      return;
    }
    setFormError(null);
    setPackages((prev) => [
      ...prev,
      {
        id: `${packageDraft.name}-${Date.now()}`,
        name: packageDraft.name,
        category: packageDraft.category,
        durationMinutes: packageDraft.durationMinutes,
        price: packageDraft.price,
        currency: packageDraft.currency,
        description: packageDraft.description,
      },
    ]);
    setPackageDraft({
      name: "",
      category: "personal",
      durationMinutes: "",
      price: "",
      currency: packageDraft.currency,
      description: "",
    });
  };

  const handleRemovePackage = (id: string) => {
    setPackages((prev) => prev.filter((pkg) => pkg.id !== id));
  };

  const activePartners = partners.filter((partner) => partner.status === "active");
  const invitedPartners = partners.filter((partner) => partner.status === "invited");
  const suspendedPartners = partners.filter((partner) => partner.status === "suspended");

  if (!hasHydrated) {
    return null;
  }

  if (!canManagePartners) {
    return null;
  }

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Partner & Astrologer Access</h1>
            <p className="text-gray-600">
              Manage partner admin accounts. Super admins see every partner; partners see their own profile only.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsFormExpanded((prev) => !prev)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
            >
              {isFormExpanded ? "Hide" : editingPartnerId ? "Edit Partner Card" : "Add Partner"}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </motion.button>
            <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-2 rounded-lg text-sm font-medium">
              <ShieldCheck className="w-4 h-4" />
              Super Admin mode
            </div>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Partners</p>
                <p className="text-2xl font-semibold text-gray-800">{activePartners.length}</p>
              </div>
              <div className="bg-emerald-100 text-emerald-600 p-3 rounded-full">
                <UsersIcon className="w-5 h-5" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Invited</p>
                <p className="text-2xl font-semibold text-gray-800">{invitedPartners.length}</p>
              </div>
              <div className="bg-blue-100 text-blue-600 p-3 rounded-full">
                <Mail className="w-5 h-5" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-md p-5 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Suspended</p>
                <p className="text-2xl font-semibold text-gray-800">{suspendedPartners.length}</p>
              </div>
              <div className="bg-amber-100 text-amber-600 p-3 rounded-full">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>

        {canManagePartners ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-md border border-gray-100"
          >
            <button
              type="button"
              onClick={() => setIsFormExpanded((prev) => !prev)}
              className="w-full flex items-center justify-between px-6 py-4"
            >
              <div className="flex items-start gap-3 text-left">
                <div className="bg-spiritual-lightGold text-spiritual-darkPurple p-3 rounded-full">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-2xl font-semibold text-gray-800">
                    {editingPartnerId ? "Edit Partner / Astrologer" : "Add New Partner / Astrologer"}
                  </h2>
                  <p className="text-sm text-gray-500">
                    {editingPartnerId
                      ? "Update partner profile details, expertise, or status."
                      : "Create admin credentials for a partner. They will only see their courses, orders, and clients."}
                  </p>
                </div>
              </div>
              <span className="text-sm font-medium text-spiritual-purple">
                {isFormExpanded ? "Collapse" : "Expand"}
              </span>
            </button>

            {isFormExpanded ? (
              <form onSubmit={handleCreatePartner} className="space-y-5 px-6 pb-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Honorific / Title</label>
                  <input
                    type="text"
                    value={formState.honorific}
                    onChange={handleInputChange("honorific")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="Dr., Guru, Acharya..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                  <input
                    type="text"
                    value={formState.firstName}
                    onChange={handleInputChange("firstName")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                  <input
                    type="text"
                    value={formState.lastName}
                    onChange={handleInputChange("lastName")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Display Name</label>
                  <input
                    type="text"
                    value={formState.displayName}
                    onChange={handleInputChange("displayName")}
                    placeholder="e.g., Astro Guru Priya"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tagline</label>
                  <input
                    type="text"
                    value={formState.tagline}
                    onChange={handleInputChange("tagline")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="Short public introduction"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Years of Experience</label>
                  <input
                    type="number"
                    min={0}
                    value={formState.experienceYears}
                    onChange={handleInputChange("experienceYears")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="17"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    required
                    value={formState.email}
                    onChange={handleInputChange("email")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="partner@tathasstu.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                  <input
                    type="tel"
                    value={formState.phone}
                    onChange={handleInputChange("phone")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="+91 9876543210"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {editingPartnerId ? "Reset Password (optional)" : "Temporary Password"}
                  </label>
                  <input
                    type="password"
                    required={!editingPartnerId}
                    minLength={editingPartnerId ? 0 : 6}
                    value={formState.password}
                    onChange={handleInputChange("password")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder={editingPartnerId ? "Leave blank to keep current password" : "Min 6 characters"}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Partner / Brand Name</label>
                  <input
                    type="text"
                    value={formState.businessName}
                    onChange={handleInputChange("businessName")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="Tathasstu Astro Services"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Primary Expertise</label>
                  <input
                    type="text"
                    value={formState.specialization}
                    onChange={handleInputChange("specialization")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="Vedic Astrology, Tarot, Numerology..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Skills / Modalities</label>
                  <input
                    type="text"
                    value={formState.skills}
                    onChange={handleInputChange("skills")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="Vedic, Prashna, Vastushastra"
                  />
                  <p className="text-xs text-gray-500 mt-1">Separate multiple items with commas.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Languages</label>
                  <input
                    type="text"
                    value={formState.languages}
                    onChange={handleInputChange("languages")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="English, Hindi, Kannada"
                  />
                  <p className="text-xs text-gray-500 mt-1">Separate multiple languages with commas.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Service Channels</label>
                  <input
                    type="text"
                    value={formState.serviceChannels}
                    onChange={handleInputChange("serviceChannels")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="Call, Chat, Video"
                  />
                  <p className="text-xs text-gray-500 mt-1">Separate multiple channels with commas.</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">About Partner</label>
                <textarea
                  value={formState.bio}
                  onChange={handleInputChange("bio")}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                  rows={3}
                  placeholder="Short biography, highlights, or experience details..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Website / Portfolio URL</label>
                <input
                  type="url"
                  value={formState.website}
                  onChange={handleInputChange("website")}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                  placeholder="https://"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Base Rate Amount</label>
                  <input
                    type="number"
                    min={0}
                    value={formState.baseRateAmount}
                    onChange={handleInputChange("baseRateAmount")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Currency</label>
                  <input
                    type="text"
                    value={formState.baseRateCurrency}
                    onChange={handleInputChange("baseRateCurrency")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    placeholder="INR"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Unit</label>
                  <select
                    value={formState.baseRateUnit}
                    onChange={handleInputChange("baseRateUnit")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition bg-white"
                  >
                    <option value="minute">Per Minute</option>
                    <option value="session">Per Session</option>
                    <option value="hour">Per Hour</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-800">Call & Consultation Packages</h3>
                  <button
                    type="button"
                    onClick={handleAddPackage}
                    className="text-sm bg-spiritual-purple text-white px-3 py-2 rounded-lg hover:bg-spiritual-darkPurple transition"
                  >
                    Add Package
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-gray-50 border border-dashed border-gray-300 rounded-xl p-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Package Name</label>
                    <input
                      type="text"
                      value={packageDraft.name}
                      onChange={handlePackageDraftChange("name")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                      placeholder="AB - Personal"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Category</label>
                    <select
                      value={packageDraft.category}
                      onChange={handlePackageDraftChange("category")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition bg-white"
                    >
                      <option value="personal">Personal</option>
                      <option value="couple">Couple</option>
                      <option value="silver">Silver</option>
                      <option value="gold">Gold</option>
                      <option value="platinum">Platinum</option>
                      <option value="family">Family</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Duration (minutes)</label>
                    <input
                      type="number"
                      min={0}
                      value={packageDraft.durationMinutes}
                      onChange={handlePackageDraftChange("durationMinutes")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                      placeholder="10"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Price</label>
                    <input
                      type="number"
                      min={0}
                      value={packageDraft.price}
                      onChange={handlePackageDraftChange("price")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                      placeholder="100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Currency</label>
                    <input
                      type="text"
                      value={packageDraft.currency}
                      onChange={handlePackageDraftChange("currency")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                      placeholder="INR"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                    <textarea
                      value={packageDraft.description}
                      onChange={handlePackageDraftChange("description")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                      placeholder="Outline benefits or inclusions"
                      rows={2}
                    />
                  </div>
                </div>

                {packages.length > 0 ? (
                  <ul className="mt-4 space-y-2">
                    {packages.map((pkg) => (
                      <li
                        key={pkg.id}
                        className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 bg-white border border-gray-200 rounded-lg px-4 py-3"
                      >
                        <div>
                          <p className="font-semibold text-gray-800">
                            {pkg.name} • {pkg.durationMinutes} min • {pkg.currency} {pkg.price}
                          </p>
                          <p className="text-xs text-gray-500 capitalize">Category: {pkg.category}</p>
                          {pkg.description ? (
                            <p className="text-xs text-gray-500 mt-1">{pkg.description}</p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemovePackage(pkg.id)}
                          className="self-start md:self-center text-red-600 hover:text-red-700 text-sm"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-gray-500 mt-3">Added packages will appear here.</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Availability Notes</label>
                <textarea
                  value={formState.availabilityNotes}
                  onChange={handleInputChange("availabilityNotes")}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                  rows={2}
                  placeholder="Example: Available Mon-Sat 9am-6pm IST. Sundays on request only."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Welcome Message</label>
                  <textarea
                    value={formState.welcomeMessage}
                    onChange={handleInputChange("welcomeMessage")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    rows={2}
                    placeholder="Message sent to clients when booking confirmed."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Follow-up Template</label>
                  <textarea
                    value={formState.followUpTemplate}
                    onChange={handleInputChange("followUpTemplate")}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    rows={2}
                    placeholder="Suggested follow up note after session."
                  />
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-gray-700">Notification Channels</h3>
                <div className="flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={formState.notificationEmail}
                      onChange={(event) =>
                        setFormState({
                          ...formState,
                          notificationEmail: event.currentTarget.checked,
                        })
                      }
                      className="rounded border-gray-300 text-spiritual-purple focus:ring-spiritual-purple"
                    />
                    Email
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={formState.notificationSms}
                      onChange={(event) =>
                        setFormState({
                          ...formState,
                          notificationSms: event.currentTarget.checked,
                        })
                      }
                      className="rounded border-gray-300 text-spiritual-purple focus:ring-spiritual-purple"
                    />
                    SMS / WhatsApp
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={formState.notificationInApp}
                      onChange={(event) =>
                        setFormState({
                          ...formState,
                          notificationInApp: event.currentTarget.checked,
                        })
                      }
                      className="rounded border-gray-300 text-spiritual-purple focus:ring-spiritual-purple"
                    />
                    In-app notifications
                  </label>
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-gray-700">Visibility Controls</h3>
                <div className="flex flex-wrap gap-4">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={formState.featured}
                      onChange={(event) =>
                        setFormState({
                          ...formState,
                          featured: event.currentTarget.checked,
                        })
                      }
                      className="rounded border-gray-300 text-spiritual-purple focus:ring-spiritual-purple"
                    />
                    Mark as featured astrologer
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={formState.showOnWebsite}
                      onChange={(event) =>
                        setFormState({
                          ...formState,
                          showOnWebsite: event.currentTarget.checked,
                        })
                      }
                      className="rounded border-gray-300 text-spiritual-purple focus:ring-spiritual-purple"
                    />
                    Show on website
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={formState.showInApp}
                      onChange={(event) =>
                        setFormState({
                          ...formState,
                          showInApp: event.currentTarget.checked,
                        })
                      }
                      className="rounded border-gray-300 text-spiritual-purple focus:ring-spiritual-purple"
                    />
                    Show in client app
                  </label>
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-gray-700">Payout & Settlement Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Beneficiary Name</label>
                    <input
                      type="text"
                      value={formState.payoutBeneficiary}
                      onChange={handleInputChange("payoutBeneficiary")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Account Number</label>
                    <input
                      type="text"
                      value={formState.payoutAccountNumber}
                      onChange={handleInputChange("payoutAccountNumber")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">IFSC</label>
                    <input
                      type="text"
                      value={formState.payoutIfsc}
                      onChange={handleInputChange("payoutIfsc")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">UPI ID</label>
                    <input
                      type="text"
                      value={formState.payoutUpi}
                      onChange={handleInputChange("payoutUpi")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Payout Frequency</label>
                    <select
                      value={formState.payoutFrequency}
                      onChange={handleInputChange("payoutFrequency")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-1 focus:ring-spiritual-purple focus:border-transparent outline-none transition bg-white"
                    >
                      <option value="weekly">Weekly</option>
                      <option value="biweekly">Biweekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>
              </div>

              {formError ? (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {formError}
                </div>
              ) : null}

              {formSuccess ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {formSuccess}
                </div>
              ) : null}

              <div className="flex items-center gap-3">
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  type="submit"
                  disabled={!isFormValid || isSubmitting}
                  className="bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white px-6 py-3 rounded-lg font-semibold shadow-md hover:shadow-lg transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting
                    ? editingPartnerId
                      ? "Saving changes..."
                      : "Creating partner..."
                    : editingPartnerId
                    ? "Save Changes"
                    : "Create Partner Account"}
                </motion.button>

                {editingPartnerId ? (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-4 py-3 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
              </form>
            ) : null}
          </motion.div>
        ) : null}

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100"
        >
          <div className="px-6 py-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-gray-800">Partners</h2>
              <p className="text-sm text-gray-500">
                {isLoading ? "Loading partners..." : `${partners.length} partner ${partners.length === 1 ? "account" : "accounts"} found`}
              </p>
            </div>
          </div>

          {error ? (
            <div className="px-6 py-8">
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            </div>
          ) : null}

          {!isLoading && partners.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-500">
              No partner accounts yet. {canManagePartners ? "Create your first partner using the form above." : "Please contact a super admin to request access."}
            </div>
          ) : null}

          {partners.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold">Partner / Astrologer</th>
                    <th className="px-6 py-4 text-left font-semibold">Contact</th>
                    <th className="px-6 py-4 text-left font-semibold">Expertise & Services</th>
                    <th className="px-6 py-4 text-left font-semibold">Base Rate</th>
                    <th className="px-6 py-4 text-left font-semibold">Status</th>
                    <th className="px-6 py-4 text-left font-semibold">Last Login</th>
                    <th className="px-6 py-4 text-left font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {partners.map((partner) => (
                    <tr key={partner.id} className="hover:bg-spiritual-lightGold/60 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-800">{partner.name}</div>
                        {partner.partnerProfile?.businessName ? (
                          <div className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                            <Building2 className="w-3.5 h-3.5" />
                            {partner.partnerProfile.businessName}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-6 py-4 text-gray-700">
                        <div className="flex flex-col gap-1">
                          <span className="flex items-center gap-2">
                            <Mail className="w-4 h-4 text-gray-400" />
                            {partner.email}
                          </span>
                          {partner.phone ? (
                            <span className="flex items-center gap-2">
                              <Phone className="w-4 h-4 text-gray-400" />
                              {partner.phone}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-700">
                        <div className="space-y-1">
                          {partner.partnerProfile?.tagline ? (
                            <p className="text-sm text-gray-800 italic">“{partner.partnerProfile.tagline}”</p>
                          ) : null}
                          {partner.partnerProfile?.specialization ? (
                            <p className="text-sm text-gray-700">
                              <span className="font-semibold">Expertise:</span> {partner.partnerProfile.specialization}
                            </p>
                          ) : null}
                          {partner.partnerProfile?.skills?.length ? (
                            <p className="text-xs text-gray-500">
                              Skills: {partner.partnerProfile.skills.join(", ")}
                            </p>
                          ) : null}
                          {partner.partnerProfile?.languages?.length ? (
                            <p className="text-xs text-gray-500">
                              Languages: {partner.partnerProfile.languages.join(", ")}
                            </p>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-700 text-sm">
                        {partner.partnerProfile?.baseRate?.amount ? (
                          <div>
                            {partner.partnerProfile.baseRate.currency} {partner.partnerProfile.baseRate.amount} /
                            {partner.partnerProfile.baseRate.unit}
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs">Not set</span>
                        )}
                        {partner.partnerProfile?.packages?.length ? (
                          <p className="text-xs text-gray-500 mt-1">
                            {partner.partnerProfile.packages.length} packages configured
                          </p>
                        ) : null}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 text-xs font-medium rounded-full ${
                            partner.status === "active"
                              ? "bg-emerald-100 text-emerald-700"
                              : partner.status === "invited"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {partner.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-700 text-sm">
                        {partner.lastLoginAt
                          ? new Date(partner.lastLoginAt).toLocaleString()
                          : "Never"}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditPartner(partner)}
                            className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 transition"
                            title="Edit Partner"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              handleChangeStatus(partner, partner.status === "suspended" ? "active" : "suspended")
                            }
                            className={`p-2 rounded-lg transition ${
                              partner.status === "suspended"
                                ? "text-emerald-600 hover:bg-emerald-50"
                                : "text-amber-600 hover:bg-amber-50"
                            }`}
                            title={partner.status === "suspended" ? "Activate Partner" : "Suspend Partner"}
                          >
                            {partner.status === "suspended" ? (
                              <UserCheck className="w-4 h-4" />
                            ) : (
                              <UserX className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() => handleDeletePartner(partner)}
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition"
                            title="Delete Partner"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </motion.div>
      </div>
    </DashboardLayout>
  );
}

