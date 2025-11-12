"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { useAuthStore } from "@/store/authStore";
import { apiRequest } from "@/lib/api";
import { AlertCircle, CalendarClock, LinkIcon, RefreshCcw, Search } from "lucide-react";
import { motion } from "framer-motion";

interface QueryRecord {
  id: string;
  enquiryType: string;
  enquiryTopics: string[];
  message?: string;
  priority: "normal" | "high" | "urgent";
  status: "new" | "in_progress" | "awaiting_customer" | "resolved" | "closed";
  meetingLink?: string | null;
  createdAt: string;
  updatedAt: string;
  assignedTo?: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  customer: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    fullName?: string;
  };
  unreadForCurrentUser?: boolean;
}

interface PartnerOption {
  id: string;
  name: string;
  email: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

function formatStatus(status: QueryRecord["status"]) {
  switch (status) {
    case "new":
      return "New";
    case "in_progress":
      return "In Progress";
    case "awaiting_customer":
      return "Awaiting Customer";
    case "resolved":
      return "Resolved";
    case "closed":
      return "Closed";
    default:
      return status;
  }
}

function statusBadgeClass(status: QueryRecord["status"]) {
  switch (status) {
    case "new":
      return "bg-blue-100 text-blue-800";
    case "in_progress":
      return "bg-purple-100 text-purple-800";
    case "awaiting_customer":
      return "bg-amber-100 text-amber-800";
    case "resolved":
      return "bg-green-100 text-green-800";
    case "closed":
      return "bg-gray-100 text-gray-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}

function formatDate(dateString: string) {
  try {
    return new Date(dateString).toLocaleString();
  } catch {
    return dateString;
  }
}

export default function QueryTrackerPage() {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const pathname = usePathname();

  const [queries, setQueries] = useState<QueryRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState(0);

  const [partners, setPartners] = useState<PartnerOption[]>([]);
  const [partnerSearch, setPartnerSearch] = useState("");
  const [assigningQueryId, setAssigningQueryId] = useState<string | null>(null);
  const [assigningPartnerId, setAssigningPartnerId] = useState("");
  const [assignLoading, setAssignLoading] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  const isSuperAdmin = user?.role === "superadmin";
  const markInFlight = useRef(false);

  const markQueriesAsRead = useCallback(
    async (ids: string[]) => {
      if (!token || ids.length === 0 || markInFlight.current) return;
      markInFlight.current = true;
      try {
        await Promise.allSettled(
          ids.map((id) =>
            apiRequest(`/queries/${id}/mark-read`, {
              method: "PATCH",
              token,
            })
          )
        );
      } finally {
        markInFlight.current = false;
      }
    },
    [token]
  );

  const loadQueries = useCallback(
    async (markAsRead: boolean) => {
      if (!token) return;

      const controller = new AbortController();
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(`${API_BASE_URL}/queries`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.message || "Failed to fetch queries");
        }

        const payload = await response.json();
        const fetched: QueryRecord[] = payload.data || [];

        const unreadIds = fetched
          .filter((query) => query.unreadForCurrentUser)
          .map((query) => query.id);

        if (markAsRead && unreadIds.length) {
          await markQueriesAsRead(unreadIds);
          setQueries(
            fetched.map((query) =>
              unreadIds.includes(query.id)
                ? { ...query, unreadForCurrentUser: false }
                : query
            )
          );
          window.dispatchEvent(
            new CustomEvent("queriesUpdated", { detail: { unreadCount: 0 } })
          );
        } else {
          setQueries(fetched);
          window.dispatchEvent(
            new CustomEvent("queriesUpdated", { detail: { unreadCount: unreadIds.length } })
          );
        }
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          setError(err instanceof Error ? err.message : "Failed to load queries");
        }
      } finally {
        setLoading(false);
      }

      return () => controller.abort();
    },
    [token, markQueriesAsRead]
  );

  useEffect(() => {
    const markAsRead = pathname === "/queries";
    const cleanup = loadQueries(markAsRead);
    return () => {
      if (typeof cleanup === "function") {
        cleanup();
      }
    };
  }, [loadQueries, pathname, refreshCounter]);

  useEffect(() => {
    if (!token || !isSuperAdmin) return;

    let cancelled = false;

    (async () => {
      try {
        const response = await apiRequest<{ success: boolean; data: any[] }>("/partners", {
          method: "GET",
          token,
        });
        if (cancelled) return;
        const options: PartnerOption[] = (response.data || []).map((partner) => ({
          id: partner.id,
          name: partner.displayName || partner.name || partner.email || "Partner",
          email: partner.email,
        }));
        setPartners(options);
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load partners:", err);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, isSuperAdmin]);

  const filteredQueries = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return queries;

    return queries.filter((query) => {
      const topics = (query.enquiryTopics || []).join(" ").toLowerCase();
      return (
        query.customer?.fullName?.toLowerCase().includes(term) ||
        query.customer?.email?.toLowerCase().includes(term) ||
        query.enquiryType.toLowerCase().includes(term) ||
        topics.includes(term)
      );
    });
  }, [queries, searchTerm]);

  const unreadCount = useMemo(
    () => filteredQueries.filter((query) => query.unreadForCurrentUser).length,
    [filteredQueries]
  );

  const filteredPartners = useMemo(() => {
    const term = partnerSearch.trim().toLowerCase();
    if (!term) return partners;
    return partners.filter(
      (partner) =>
        partner.name.toLowerCase().includes(term) || partner.email.toLowerCase().includes(term)
    );
  }, [partners, partnerSearch]);

  const handleRefresh = () => setRefreshCounter((count) => count + 1);

  const handleStartAssign = (query: QueryRecord) => {
    setAssignError(null);
    setAssigningQueryId(query.id);
    setAssigningPartnerId(query.assignedTo?.id || "");
  };

  const handleAssign = async () => {
    if (!assigningQueryId || !assigningPartnerId) {
      setAssignError("Please select an astrologer/partner.");
      return;
    }
    if (!token) return;

    setAssignLoading(true);
    setAssignError(null);

    try {
      const response = await apiRequest<{ success: boolean; data: QueryRecord }>(
        `/queries/${assigningQueryId}/assign`,
        {
          method: "PATCH",
          token,
          data: { assigneeId: assigningPartnerId },
        }
      );

      setQueries((prev) =>
        prev.map((query) => (query.id === assigningQueryId ? response.data : query))
      );
      setAssigningQueryId(null);
      setAssigningPartnerId("");
      window.dispatchEvent(
        new CustomEvent("queriesUpdated", {
          detail: { unreadCount: pathname === "/queries" ? 0 : undefined },
        })
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to assign astrologer. Please try again.";
      setAssignError(message);
    } finally {
      setAssignLoading(false);
    }
  };

  const handleCancelAssign = () => {
    setAssigningQueryId(null);
    setAssigningPartnerId("");
    setAssignError(null);
  };

  if (!token) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <div className="bg-amber-50 border border-amber-200 text-amber-700 rounded-lg px-4 py-3">
            Please log in to view queries.
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold text-gray-800">Query Tracker</h1>
              {unreadCount > 0 ? (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                  +{unreadCount}
                </span>
              ) : null}
            </div>
            <p className="text-gray-600">
              Manage enquiries coming from the Tathasstu website and keep assignments up to date.
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm"
          >
            <RefreshCcw className="w-4 h-4" />
            Refresh
          </motion.button>
        </div>

        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="bg-white rounded-xl p-4 shadow-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search by customer name, email, or topic"
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">Customer & Contact</th>
                  <th className="px-6 py-4 text-left font-semibold">Enquiry & Message</th>
                  <th className="px-6 py-4 text-left font-semibold">Submitted</th>
                  <th className="px-6 py-4 text-left font-semibold">Status</th>
                  <th className="px-6 py-4 text-left font-semibold">Priority</th>
                  <th className="px-6 py-4 text-left font-semibold">Assigned To</th>
                  <th className="px-6 py-4 text-left font-semibold">Meeting Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading && queries.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                      Loading queries
                    </td>
                  </tr>
                ) : null}

                {!loading && filteredQueries.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center">
                      <div className="max-w-md mx-auto text-gray-500">
                        <h3 className="text-lg font-semibold text-gray-700">No queries found</h3>
                        <p className="mt-2 text-sm text-gray-500">
                          New enquiries will appear here as soon as they are submitted from the website.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : null}

                {filteredQueries.map((query) => (
                  <tr
                    key={query.id}
                    className={`hover:bg-spiritual-lightGold transition-colors ${
                      query.unreadForCurrentUser ? "bg-yellow-50" : ""
                    }`}
                  >
                    <td className="px-6 py-4 text-gray-800 align-top">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium">
                          {query.customer?.fullName || query.customer?.email || "Unknown"}
                        </span>
                        <span className="text-sm text-gray-500">
                          {query.customer?.email || ""}
                        </span>
                        {query.customer?.phone ? (
                          <span className="text-sm text-gray-500">{query.customer.phone}</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-700 align-top">
                      <div className="flex flex-col gap-2">
                        <div>
                          <span className="font-medium">{query.enquiryType}</span>
                          {query.enquiryTopics?.length ? (
                            <span className="ml-2 text-xs text-gray-500">
                              {query.enquiryTopics.join(", ")}
                            </span>
                          ) : null}
                        </div>
                        {query.message ? (
                          <div className="text-sm text-gray-600 whitespace-pre-line break-words">
                            {query.message}
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">No additional message</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-700 whitespace-nowrap align-top">
                      <div className="flex items-center gap-2">
                        <CalendarClock className="w-4 h-4 text-gray-400" />
                        <span>{formatDate(query.createdAt)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 align-top">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${statusBadgeClass(
                          query.status
                        )}`}
                      >
                        {formatStatus(query.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-700 capitalize align-top">
                      {query.priority}
                    </td>
                    <td className="px-6 py-4 text-gray-700 align-top">
                      {query.assignedTo ? (
                        <div className="flex flex-col">
                          <span className="font-medium text-gray-800">{query.assignedTo.name}</span>
                          <span className="text-xs text-gray-500">{query.assignedTo.email}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Unassigned</span>
                      )}
                      {isSuperAdmin ? (
                        <div className="mt-2">
                          <button
                            onClick={() => handleStartAssign(query)}
                            className="text-xs text-spiritual-purple hover:underline"
                          >
                            Assign
                          </button>
                        </div>
                      ) : null}
                    </td>
                    <td className="px-6 py-4 text-gray-700 align-top">
                      {query.meetingLink ? (
                        <a
                          href={query.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-spiritual-purple hover:underline text-sm break-all"
                        >
                          <LinkIcon className="w-4 h-4" />
                          Join
                        </a>
                      ) : (
                        <span className="text-sm text-gray-400"></span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="text-xs text-gray-400">
          {isSuperAdmin
            ? "Super admins can assign queries and update statuses. Partners see only their assigned conversations."
            : "You are viewing the enquiries that have been assigned to you by a super admin."}
        </p>
      </div>

      {isSuperAdmin && assigningQueryId ? (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-lg p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-800">Assign Astrologer</h2>
              <button
                onClick={handleCancelAssign}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Close
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Search Astrologer / Partner
              </label>
              <input
                type="text"
                value={partnerSearch}
                onChange={(event) => setPartnerSearch(event.target.value)}
                placeholder="Start typing a name or email"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-spiritual-purple focus:border-transparent outline-none"
              />
            </div>

            <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg divide-y">
              {filteredPartners.length === 0 ? (
                <div className="p-4 text-sm text-gray-500">
                  No partners found. Make sure the astrologer account exists.
                </div>
              ) : (
                filteredPartners.map((partner) => (
                  <label
                    key={partner.id}
                    className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 cursor-pointer"
                  >
                    <div>
                      <p className="font-medium text-gray-800">{partner.name}</p>
                      <p className="text-xs text-gray-500">{partner.email}</p>
                    </div>
                    <input
                      type="radio"
                      name="selected-partner"
                      value={partner.id}
                      checked={assigningPartnerId === partner.id}
                      onChange={() => setAssigningPartnerId(partner.id)}
                      className="text-spiritual-purple focus:ring-spiritual-purple"
                    />
                  </label>
                ))
              )}
            </div>

            {assignError ? (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2 text-sm">
                {assignError}
              </div>
            ) : null}

            <div className="flex justify-end gap-3">
              <button
                onClick={handleCancelAssign}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAssign}
                disabled={assignLoading}
                className="px-4 py-2 bg-gradient-to-r from-spiritual-purple to-spiritual-darkPurple text-white rounded-lg font-semibold hover:shadow disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {assignLoading ? "Assigning" : "Assign"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </DashboardLayout>
  );
}
