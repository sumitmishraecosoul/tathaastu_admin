"use client";

import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { apiRequest } from "@/lib/api";

interface FormState {
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
  registrationCode: string;
  role: "superadmin" | "admin";
}

const INITIAL_FORM: FormState = {
  firstName: "",
  lastName: "",
  displayName: "",
  email: "",
  password: "",
  confirmPassword: "",
  registrationCode: "",
  role: "admin",
};

export default function SignupContent() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = useMemo(() => {
    if (!form.email || !form.password || !form.confirmPassword) {
      return false;
    }
    if (form.password.length < 6) {
      return false;
    }
    if (form.password !== form.confirmPassword) {
      return false;
    }
    return true;
  }, [form]);

  const handleChange =
    (field: keyof FormState) =>
    (event: ChangeEvent<HTMLInputElement>) => {
    const target = event.currentTarget;
    setForm((prev) => ({
      ...prev,
        [field]:
          field === "role"
            ? (target.value as FormState["role"])
            : target.value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      await apiRequest("/auth/register", {
        method: "POST",
        data: {
          firstName: form.firstName || undefined,
          lastName: form.lastName || undefined,
          displayName: form.displayName || undefined,
          email: form.email,
          password: form.password,
          registrationCode: form.registrationCode || undefined,
          role: form.role,
        },
      });

      setSuccessMessage("Account created successfully. Redirecting you to the dashboard...");

      await login(form.email, form.password);
      router.push("/dashboard");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to create account";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-spiritual-purple via-spiritual-darkPurple to-spiritual-gold p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-2xl"
      >
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-spiritual-darkPurple mb-2">Tathasstu</h1>
          <p className="text-gray-600">Developer Signup (non-production only)</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
              <input
                type="text"
                value={form.firstName}
                onChange={handleChange("firstName")}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                placeholder="John"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
              <input
                type="text"
                value={form.lastName}
                onChange={handleChange("lastName")}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                placeholder="Doe"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Display Name</label>
            <input
              type="text"
              value={form.displayName}
              onChange={handleChange("displayName")}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
              placeholder="Admin Maestro"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={handleChange("email")}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
              placeholder="admin@tathasstu.com"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
              <input
                type="password"
                value={form.password}
                onChange={handleChange("password")}
                required
                minLength={6}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                placeholder="At least 6 characters"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={handleChange("confirmPassword")}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
                placeholder="Re-enter password"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Registration Code (if configured)</label>
            <input
              type="text"
              value={form.registrationCode}
              onChange={handleChange("registrationCode")}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none transition"
              placeholder="Enter admin registration code"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-gray-700 mb-2">Role</span>
            <p className="text-xs text-gray-500 mb-3">
              Super admins can see every partner and course. Admin partners are restricted to their own portfolio.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex items-start gap-3 border border-gray-200 rounded-lg px-4 py-3 cursor-pointer hover:border-spiritual-purple transition">
                <input
                  type="radio"
                  name="role"
                  value="superadmin"
                  checked={form.role === "superadmin"}
                  onChange={handleChange("role")}
                  className="mt-1"
                />
                <div>
                  <p className="font-semibold text-gray-800">Super Admin</p>
                  <p className="text-xs text-gray-500">
                    Full system access. Manage partners, courses, payments, and analytics.
                  </p>
                </div>
              </label>
              <label className="flex items-start gap-3 border border-gray-200 rounded-lg px-4 py-3 cursor-pointer hover:border-spiritual-purple transition">
                <input
                  type="radio"
                  name="role"
                  value="admin"
                  checked={form.role === "admin"}
                  onChange={handleChange("role")}
                  className="mt-1"
                />
                <div>
                  <p className="font-semibold text-gray-800">Partner Admin</p>
                  <p className="text-xs text-gray-500">
                    Access limited to own courses, orders, and enrolled students.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {!canSubmit ? (
            <div className="rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-sm text-yellow-800">
              Password must be at least 6 characters and match the confirmation field.
            </div>
          ) : null}

          {error ? (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
          ) : null}

          {successMessage ? (
            <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
              {successMessage}
            </div>
          ) : null}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={!canSubmit || isSubmitting}
            className="w-full bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white py-3 rounded-lg font-semibold hover:shadow-lg transition-shadow disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Creating account..." : "Create Admin Account"}
          </motion.button>
        </form>

        <p className="mt-6 text-xs text-center text-gray-500">
          Already have access?{" "}
          <Link href="/login" className="text-spiritual-purple font-medium">
            Return to login
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

