"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  MapPin,
  ArrowRight,
  RefreshCw,
  Printer,
  UserPlus,
} from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { NordicSwanLogo } from "@/components/NordicSwanLogo";

interface WorkingGroup {
  id: string;
  name: string;
  description: string;
  room: string;
  max_participants: number;
  registered_count: number;
  remaining_slots: number;
  is_full: boolean;
}

interface RegistrationResult {
  id: string;
  name: string;
  organization: string;
  group_id: string;
  group_name: string;
  room: string;
  registered_at: string;
}

export default function RegistrationPage() {
  const [groups, setGroups] = useState<WorkingGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  const [confirmedRegistration, setConfirmedRegistration] =
    useState<RegistrationResult | null>(null);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/groups", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setGroups(data.groups);
      }
    } catch (err) {
      console.error("Failed to load groups:", err);
      setErrorMessage("Could not load working groups. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/groups", { cache: "no-store" });
        const data = await res.json();
        if (active && data.success) {
          setGroups(data.groups);
        }
      } catch (err) {
        console.error("Failed to load groups:", err);
        if (active) {
          setErrorMessage(
            "Could not load working groups. Please refresh the page."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!selectedGroupId) {
      setErrorMessage("Please select a working group.");
      return;
    }

    const chosenGroup = groups.find((g) => g.id === selectedGroupId);
    if (chosenGroup?.is_full) {
      setErrorMessage("The selected group is full. Please choose another group.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          organization: organization.trim(),
          group_id: selectedGroupId,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "An error occurred during registration.");
        fetchGroups();
      } else {
        setConfirmedRegistration(data.registration);
        fetchGroups();
      }
    } catch (err) {
      console.error("Registration error:", err);
      setErrorMessage(
        "Network error. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setName("");
    setOrganization("");
    setSelectedGroupId(null);
    setConfirmedRegistration(null);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#f7f9fb] text-[#454547]">
      <TopBar
        subtitle="Nordic Youth Council · Working Groups"
        maxWidthClass="max-w-4xl"
        actions={
          <>
            <button
              type="button"
              onClick={fetchGroups}
              title="Refresh available spots"
              aria-label="Refresh available spots"
              className="p-2 text-[#596573] hover:text-[#006eb6] hover:bg-[#eef5fb] rounded-md transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006eb6]"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                strokeWidth={1.75}
              />
            </button>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3.5 py-1.5 rounded-md border border-[#cfd9e3] text-[#1a222c] bg-white hover:border-[#006eb6] hover:text-[#006eb6] transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006eb6]"
            >
              Organizer Portal
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </Link>
          </>
        }
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        {confirmedRegistration ? (
          <div className="bg-white border border-[#dce4ec] rounded-lg p-6 sm:p-10">
            <div className="max-w-lg">
              <div className="w-11 h-11 bg-[#eef5fb] text-[#006eb6] rounded-lg flex items-center justify-center mb-5">
                <CheckCircle2 className="w-6 h-6" strokeWidth={1.75} />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1a222c]">
                Registration confirmed
              </h1>
              <p className="text-[#596573] mt-2 text-sm sm:text-[15px] leading-relaxed">
                Your seat has been reserved for the UNR Yearly Session working
                groups.
              </p>
            </div>

            <div className="mt-8 bg-[#f7f9fb] border border-[#dce4ec] rounded-lg p-5 sm:p-6 space-y-4">
              <h2 className="text-xs uppercase tracking-[0.08em] font-semibold text-[#596573]">
                Registration Summary
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                <div>
                  <span className="block text-[#596573] text-xs mb-0.5">
                    Participant
                  </span>
                  <span className="font-semibold text-[#1a222c] text-base">
                    {confirmedRegistration.name}
                  </span>
                </div>
                {confirmedRegistration.organization && (
                  <div>
                    <span className="block text-[#596573] text-xs mb-0.5">
                      Organization
                    </span>
                    <span className="font-medium text-[#1a222c]">
                      {confirmedRegistration.organization}
                    </span>
                  </div>
                )}
                <div className="sm:col-span-2 pt-2 border-t border-[#e5ecf3]">
                  <span className="block text-[#596573] text-xs mb-0.5">
                    Assigned Working Group
                  </span>
                  <span className="font-display font-bold text-[#006eb6] text-base">
                    {confirmedRegistration.group_name}
                  </span>
                  {confirmedRegistration.room && (
                    <div className="flex items-center gap-1.5 text-[#596573] text-xs mt-1.5">
                      <MapPin
                        className="w-3.5 h-3.5 text-[#7a8694]"
                        strokeWidth={1.75}
                      />
                      {confirmedRegistration.room}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md border border-[#cfd9e3] bg-white text-[#1a222c] hover:border-[#006eb6] hover:text-[#006eb6] font-semibold text-sm transition cursor-pointer"
              >
                <Printer className="w-4 h-4" strokeWidth={1.75} />
                Print confirmation
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-[#006eb6] hover:bg-[#005894] active:scale-[0.99] text-white font-semibold text-sm transition cursor-pointer"
              >
                <UserPlus className="w-4 h-4" strokeWidth={1.75} />
                Register another participant
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.09em] text-[#006eb6]">
                Nordic Youth Council
              </p>
              <h1 className="font-display text-3xl sm:text-[2.25rem] font-bold tracking-tight text-[#1a222c] leading-[1.15] text-balance">
                Working group registration
              </h1>
              <p className="text-[#596573] text-[15px] leading-relaxed max-w-[58ch]">
                Select one working group to attend during the session. Each
                group enforces a strict seat limit and locks automatically once
                full.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] px-4 py-3 rounded-lg flex items-start gap-3 text-sm"
              >
                <AlertCircle
                  className="w-4 h-4 text-[#b91c1c] shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
                <div className="flex-1 font-medium">{errorMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Participant Details */}
              <section className="bg-white border border-[#dce4ec] rounded-lg p-6 sm:p-7 space-y-5">
                <div className="border-b border-[#eef2f6] pb-3.5">
                  <h2 className="font-display text-base font-bold text-[#1a222c]">
                    Participant details
                  </h2>
                  <p className="text-xs text-[#596573] mt-0.5">
                    Enter your full name and optional organization or
                    delegation.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="participant-name"
                      className="block text-xs font-semibold text-[#2c3744]"
                    >
                      Full name <span className="text-[#b91c1c]">*</span>
                    </label>
                    <input
                      id="participant-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Astrid Lindholm"
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#cfd9e3] text-sm text-[#1a222c] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="participant-org"
                      className="block text-xs font-semibold text-[#2c3744]"
                    >
                      Organization / Delegation
                    </label>
                    <input
                      id="participant-org"
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="e.g. Youth Council, Observer"
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#cfd9e3] text-sm text-[#1a222c] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 transition"
                    />
                  </div>
                </div>
              </section>

              {/* Working Group Selection */}
              <section className="bg-white border border-[#dce4ec] rounded-lg p-6 sm:p-7 space-y-5">
                <div className="flex items-start sm:items-center justify-between gap-4 border-b border-[#eef2f6] pb-3.5">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#1a222c]">
                      Available working groups
                    </h2>
                    <p className="text-xs text-[#596573] mt-0.5">
                      Choose one group. Full groups are locked.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={fetchGroups}
                    className="text-xs text-[#006eb6] hover:text-[#005894] inline-flex items-center gap-1.5 font-semibold shrink-0 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
                      strokeWidth={1.75}
                    />
                    Refresh
                  </button>
                </div>

                {loading ? (
                  <div className="space-y-3" aria-label="Loading working groups">
                    {[0, 1, 2].map((item) => (
                      <div
                        key={item}
                        className="p-5 rounded-lg border border-[#e5ecf3] bg-[#fafcfe] animate-pulse space-y-3"
                      >
                        <div className="flex justify-between gap-4">
                          <div className="h-4 bg-[#e2e8f0] rounded w-1/2" />
                          <div className="h-5 bg-[#e2e8f0] rounded w-20" />
                        </div>
                        <div className="h-3 bg-[#edf2f7] rounded w-3/4" />
                      </div>
                    ))}
                  </div>
                ) : groups.length === 0 ? (
                  <div className="py-10 px-4 text-center border border-dashed border-[#dce4ec] rounded-lg text-[#596573] text-sm">
                    No working groups have been published yet. Please check back
                    shortly.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {groups.map((group) => {
                      const isSelected = selectedGroupId === group.id;
                      const isFull = group.is_full;
                      const percentFilled = Math.min(
                        100,
                        Math.round(
                          (group.registered_count / group.max_participants) * 100
                        )
                      );

                      return (
                        <label
                          key={group.id}
                          className={`relative block p-5 rounded-lg border transition-colors duration-150 ${
                            isFull
                              ? "bg-[#f8fafc] border-[#e5ecf3] opacity-65 cursor-not-allowed"
                              : isSelected
                              ? "bg-[#f2f7fc] border-[#006eb6] ring-1 ring-[#006eb6] cursor-pointer"
                              : "bg-white border-[#dce4ec] hover:border-[#9fb8cf] hover:bg-[#fafcfe] cursor-pointer"
                          }`}
                        >
                          <input
                            type="radio"
                            name="working_group"
                            value={group.id}
                            disabled={isFull}
                            checked={isSelected}
                            onChange={() =>
                              !isFull && setSelectedGroupId(group.id)
                            }
                            className="sr-only"
                          />

                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                    isSelected
                                      ? "border-[#006eb6] bg-[#006eb6]"
                                      : isFull
                                      ? "border-[#cbd5e1] bg-[#e2e8f0]"
                                      : "border-[#94a3b8] bg-white"
                                  }`}
                                >
                                  {isSelected && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                  )}
                                </span>
                                <h3
                                  className={`font-display font-semibold text-[15px] sm:text-base leading-snug ${
                                    isFull ? "text-[#64748b]" : "text-[#1a222c]"
                                  }`}
                                >
                                  {group.name}
                                </h3>
                              </div>

                              {group.description && (
                                <p className="text-xs sm:text-sm text-[#596573] pl-6.5 leading-relaxed max-w-[65ch]">
                                  {group.description}
                                </p>
                              )}

                              {group.room && (
                                <div className="flex items-center gap-1.5 text-xs text-[#596573] pl-6.5 pt-0.5">
                                  <MapPin
                                    className="w-3.5 h-3.5 text-[#7a8694] shrink-0"
                                    strokeWidth={1.75}
                                  />
                                  <span>
                                    Location:{" "}
                                    <span className="font-medium text-[#2c3744]">
                                      {group.room}
                                    </span>
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="sm:text-right shrink-0 pl-6.5 sm:pl-0 flex flex-col sm:items-end justify-between gap-2.5">
                              {isFull ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#fef2f2] text-[#991b1b] border border-[#fecaca] tabular-nums">
                                  Full ({group.registered_count}/
                                  {group.max_participants})
                                </span>
                              ) : group.remaining_slots <= 3 ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#fffbeb] text-[#92400e] border border-[#fde68a] tabular-nums">
                                  {group.remaining_slots}{" "}
                                  {group.remaining_slots === 1
                                    ? "spot"
                                    : "spots"}{" "}
                                  left
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-[#eef5fb] text-[#005894] border border-[#cce0f2] tabular-nums">
                                  {group.remaining_slots} open
                                </span>
                              )}

                              <div className="w-full sm:w-36 space-y-1">
                                <div className="h-1 w-full bg-[#e5ecf3] rounded-full overflow-hidden">
                                  <div
                                    className={`h-full transition-all duration-300 ${
                                      isFull
                                        ? "bg-[#dc2626]"
                                        : percentFilled > 75
                                        ? "bg-[#d97706]"
                                        : "bg-[#006eb6]"
                                    }`}
                                    style={{ width: `${percentFilled}%` }}
                                  />
                                </div>
                                <span className="text-[11px] text-[#64748b] block sm:text-right tabular-nums">
                                  {group.registered_count} of{" "}
                                  {group.max_participants} registered
                                </span>
                              </div>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </section>

              <div className="pt-1 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs text-[#596573] text-center sm:text-left">
                  Your seat is reserved immediately upon submission.
                </p>

                <button
                  type="submit"
                  disabled={submitting || !selectedGroupId}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-md bg-[#006eb6] hover:bg-[#005894] active:scale-[0.99] disabled:bg-[#cbd5e1] disabled:cursor-not-allowed text-white font-semibold text-sm transition cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006eb6] focus-visible:ring-offset-2"
                >
                  {submitting ? (
                    <>
                      <RefreshCw
                        className="w-4 h-4 animate-spin"
                        strokeWidth={1.75}
                      />
                      Submitting...
                    </>
                  ) : (
                    <>
                      Confirm registration
                      <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      <footer className="border-t border-[#dce4ec] bg-white py-6 text-xs text-[#596573]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <NordicSwanLogo className="w-5 h-5 text-[#006eb6]" />
            <span>
              UNR Yearly Session · Working Groups Registration
            </span>
          </div>
          <Link
            href="/admin"
            className="text-[#006eb6] font-semibold hover:text-[#005894] hover:underline"
          >
            Organizer Portal
          </Link>
        </div>
      </footer>
    </div>
  );
}
