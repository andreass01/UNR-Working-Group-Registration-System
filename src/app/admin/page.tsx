"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Plus,
  Trash2,
  Edit2,
  Download,
  Search,
  Filter,
  LogOut,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  MapPin,
  ExternalLink,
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
  created_at: string;
}

interface Participant {
  id: string;
  name: string;
  email: string;
  organization: string;
  notes: string;
  group_id: string;
  group_name: string;
  group_room: string;
  created_at: string;
}

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [groups, setGroups] = useState<WorkingGroup[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<"groups" | "participants">(
    "groups"
  );

  // Create Group Modal
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDesc, setNewGroupDesc] = useState("");
  const [newGroupRoom, setNewGroupRoom] = useState("");
  const [newGroupMax, setNewGroupMax] = useState("15");

  // Edit Group Modal
  const [editingGroup, setEditingGroup] = useState<WorkingGroup | null>(null);
  const [editMax, setEditMax] = useState<number>(15);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editRoom, setEditRoom] = useState("");

  // Move participant modal
  const [movingParticipant, setMovingParticipant] =
    useState<Participant | null>(null);
  const [targetGroupId, setTargetGroupId] = useState<string>("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const gRes = await fetch("/api/groups", { cache: "no-store" });
      const gData = await gRes.json();
      if (gData.success) {
        setGroups(gData.groups);
      }

      const pRes = await fetch(
        `/api/admin/participants?groupId=${selectedGroupFilter}&search=${encodeURIComponent(
          searchQuery
        )}`,
        { cache: "no-store" }
      );
      const pData = await pRes.json();
      if (pData.success) {
        setParticipants(pData.participants);
      }
    } catch (err) {
      console.error(err);
      setActionMessage({ type: "error", text: "Could not refresh data." });
    } finally {
      setLoading(false);
    }
  }, [selectedGroupFilter, searchQuery]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/login");
        const data = await res.json();
        if (!active) return;
        setIsAuthenticated(data.authenticated);
        if (data.authenticated) {
          const [gRes, pRes] = await Promise.all([
            fetch("/api/groups", { cache: "no-store" }),
            fetch("/api/admin/participants?groupId=all&search=", {
              cache: "no-store",
            }),
          ]);
          const [gData, pData] = await Promise.all([gRes.json(), pRes.json()]);
          if (!active) return;
          if (gData.success) setGroups(gData.groups);
          if (pData.success) setParticipants(pData.participants);
        }
      } catch {
        if (active) setIsAuthenticated(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAuthenticated(true);
        loadData();
      } else {
        setLoginError(data.error || "Incorrect password.");
      }
    } catch {
      setLoginError("Network error during login.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    setIsAuthenticated(false);
    setPasswordInput("");
  };

  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchParticipantsOnly = async () => {
      try {
        const pRes = await fetch(
          `/api/admin/participants?groupId=${selectedGroupFilter}&search=${encodeURIComponent(
            searchQuery
          )}`,
          { cache: "no-store" }
        );
        const pData = await pRes.json();
        if (pData.success) {
          setParticipants(pData.participants);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchParticipantsOnly();
  }, [isAuthenticated, selectedGroupFilter, searchQuery]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newGroupName.trim(),
          description: newGroupDesc.trim(),
          room: newGroupRoom.trim(),
          max_participants: parseInt(newGroupMax, 10) || 15,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage({
          type: "success",
          text: `Working group "${newGroupName}" created.`,
        });
        setIsCreatingGroup(false);
        setNewGroupName("");
        setNewGroupDesc("");
        setNewGroupRoom("");
        setNewGroupMax("15");
        loadData();
      } else {
        setActionMessage({
          type: "error",
          text: data.error || "Could not create group.",
        });
      }
    } catch {
      setActionMessage({ type: "error", text: "Error creating group." });
    }
  };

  const handleSaveEditGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup) return;

    try {
      const res = await fetch(`/api/groups/${editingGroup.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          description: editDesc.trim(),
          room: editRoom.trim(),
          max_participants: editMax,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage({
          type: "success",
          text: "Working group updated.",
        });
        setEditingGroup(null);
        loadData();
      } else {
        setActionMessage({
          type: "error",
          text: data.error || "Could not update group.",
        });
      }
    } catch {
      setActionMessage({ type: "error", text: "Error updating group." });
    }
  };

  const handleDeleteGroup = async (groupId: string, groupName: string) => {
    if (
      !confirm(
        `Delete "${groupName}"? All participant registrations in this group will also be removed.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/groups/${groupId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setActionMessage({
          type: "success",
          text: `"${groupName}" deleted.`,
        });
        loadData();
      } else {
        setActionMessage({
          type: "error",
          text: data.error || "Could not delete group.",
        });
      }
    } catch {
      setActionMessage({ type: "error", text: "Error deleting group." });
    }
  };

  const handleDeleteParticipant = async (
    participantId: string,
    participantName: string
  ) => {
    if (!confirm(`Remove the registration for ${participantName}?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/participants?id=${participantId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage({
          type: "success",
          text: `${participantName} removed.`,
        });
        loadData();
      } else {
        setActionMessage({
          type: "error",
          text: data.error || "Could not remove participant.",
        });
      }
    } catch {
      setActionMessage({
        type: "error",
        text: "Error removing participant.",
      });
    }
  };

  const handleMoveParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movingParticipant || !targetGroupId) return;

    try {
      const res = await fetch("/api/admin/participants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: movingParticipant.id,
          group_id: targetGroupId,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage({
          type: "success",
          text: `${movingParticipant.name} reassigned.`,
        });
        setMovingParticipant(null);
        loadData();
      } else {
        setActionMessage({
          type: "error",
          text: data.error || "Could not reassign participant.",
        });
      }
    } catch {
      setActionMessage({
        type: "error",
        text: "Error reassigning participant.",
      });
    }
  };

  const totalMaxSlots = groups.reduce((acc, g) => acc + g.max_participants, 0);
  const totalSignups = groups.reduce((acc, g) => acc + g.registered_count, 0);
  const fullGroupsCount = groups.filter((g) => g.is_full).length;

  if (isAuthenticated === null) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#f7f9fb] text-[#596573]">
        <RefreshCw className="w-6 h-6 animate-spin text-[#006eb6]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[100dvh] bg-[#f7f9fb] border-t-[3px] border-t-[#006eb6] flex flex-col justify-center items-center px-4">
        <div className="max-w-md w-full bg-white border border-[#dce4ec] rounded-lg p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3 mb-4">
              <NordicSwanLogo className="w-9 h-9 text-[#006eb6]" />
              <div className="leading-tight">
                <span className="font-display font-bold text-[#1a222c] text-base block">
                  UNR Yearly Session
                </span>
                <span className="text-xs text-[#596573] block">
                  Organizer Portal
                </span>
              </div>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#1a222c]">
              Sign in
            </h1>
            <p className="text-xs text-[#596573]">
              Enter the organizer password to manage working groups and
              registrations.
            </p>
          </div>

          {loginError && (
            <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-xs p-3 rounded-md flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-[#2c3744] mb-1.5"
              >
                Admin password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password"
                className="w-full px-3.5 py-2.5 rounded-md border border-[#cfd9e3] text-sm text-[#1a222c] focus:outline-none focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 rounded-md bg-[#006eb6] hover:bg-[#005894] text-white font-semibold text-sm transition cursor-pointer"
            >
              {loggingIn ? "Verifying..." : "Sign in"}
            </button>
          </form>

          <div className="pt-2 border-t border-[#eef2f6]">
            <Link
              href="/"
              className="text-xs text-[#596573] hover:text-[#006eb6] inline-flex items-center gap-1.5 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
              Return to public registration
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#f7f9fb] text-[#454547]">
      <TopBar
        subtitle="Organizer Portal · Session Secretariat"
        maxWidthClass="max-w-6xl"
        actions={
          <>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md border border-[#cfd9e3] text-[#1a222c] bg-white hover:border-[#006eb6] hover:text-[#006eb6] transition whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
              Public Form
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md border border-[#fecaca] text-[#991b1b] bg-white hover:bg-[#fef2f2] transition cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
              Log out
            </button>
          </>
        }
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {actionMessage && (
          <div
            className={`p-3.5 rounded-lg flex items-center justify-between text-sm ${
              actionMessage.type === "success"
                ? "bg-[#eef5fb] border border-[#cce0f2] text-[#004f85]"
                : "bg-[#fef2f2] border border-[#fecaca] text-[#991b1b]"
            }`}
          >
            <div className="flex items-center gap-2">
              {actionMessage.type === "success" ? (
                <CheckCircle2
                  className="w-4 h-4 text-[#006eb6] shrink-0"
                  strokeWidth={1.75}
                />
              ) : (
                <AlertCircle
                  className="w-4 h-4 text-[#b91c1c] shrink-0"
                  strokeWidth={1.75}
                />
              )}
              <span>{actionMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionMessage(null)}
              className="text-xs font-semibold underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Stats row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#dce4ec] rounded-lg p-4">
            <span className="text-xs text-[#596573] font-medium">
              Total registered
            </span>
            <div className="font-display text-2xl font-bold text-[#1a222c] mt-1 tabular-nums">
              {totalSignups}
            </div>
            <span className="text-[11px] text-[#64748b]">
              participants signed up
            </span>
          </div>

          <div className="bg-white border border-[#dce4ec] rounded-lg p-4">
            <span className="text-xs text-[#596573] font-medium">
              Total capacity
            </span>
            <div className="font-display text-2xl font-bold text-[#006eb6] mt-1 tabular-nums">
              {totalMaxSlots}
            </div>
            <span className="text-[11px] text-[#64748b]">
              slots across all groups
            </span>
          </div>

          <div className="bg-white border border-[#dce4ec] rounded-lg p-4">
            <span className="text-xs text-[#596573] font-medium">
              Utilization
            </span>
            <div className="font-display text-2xl font-bold text-[#1a222c] mt-1 tabular-nums">
              {totalMaxSlots > 0
                ? Math.round((totalSignups / totalMaxSlots) * 100)
                : 0}
              %
            </div>
            <span className="text-[11px] text-[#64748b]">
              of available seats filled
            </span>
          </div>

          <div className="bg-white border border-[#dce4ec] rounded-lg p-4">
            <span className="text-xs text-[#596573] font-medium">
              Full groups
            </span>
            <div className="font-display text-2xl font-bold text-[#991b1b] mt-1 tabular-nums">
              {fullGroupsCount}{" "}
              <span className="text-sm font-normal text-[#64748b]">
                / {groups.length}
              </span>
            </div>
            <span className="text-[11px] text-[#64748b]">
              locked for new signups
            </span>
          </div>
        </div>

        {/* Action Header & Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#dce4ec] pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("groups")}
              className={`px-4 py-2 rounded-md text-sm font-semibold transition cursor-pointer tabular-nums ${
                activeTab === "groups"
                  ? "bg-[#006eb6] text-white"
                  : "bg-white text-[#454547] hover:bg-[#eef5fb] border border-[#dce4ec]"
              }`}
            >
              Working Groups ({groups.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("participants")}
              className={`px-4 py-2 rounded-md text-sm font-semibold transition cursor-pointer tabular-nums ${
                activeTab === "participants"
                  ? "bg-[#006eb6] text-white"
                  : "bg-white text-[#454547] hover:bg-[#eef5fb] border border-[#dce4ec]"
              }`}
            >
              Participants ({participants.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                loadData();
                setActionMessage({ type: "success", text: "Data refreshed." });
              }}
              className="p-2 bg-white border border-[#dce4ec] text-[#596573] hover:text-[#006eb6] hover:border-[#006eb6] rounded-md text-sm transition cursor-pointer"
              title="Refresh"
              aria-label="Refresh"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                strokeWidth={1.75}
              />
            </button>

            {activeTab === "groups" ? (
              <button
                type="button"
                onClick={() => setIsCreatingGroup(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#006eb6] hover:bg-[#005894] text-white text-sm font-semibold transition cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                Create New Group
              </button>
            ) : (
              <a
                href={`/api/admin/export?groupId=${selectedGroupFilter}`}
                download
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#006eb6] hover:bg-[#005894] text-white text-sm font-semibold transition"
              >
                <Download className="w-4 h-4" strokeWidth={1.75} />
                Export CSV
              </a>
            )}
          </div>
        </div>

        {/* TAB 1: GROUPS MANAGEMENT */}
        {activeTab === "groups" && (
          <div className="space-y-6">
            {groups.length === 0 ? (
              <div className="bg-white border border-dashed border-[#dce4ec] rounded-lg p-12 text-center text-sm text-[#596573]">
                No working groups created yet. Use &ldquo;Create New Group&rdquo; to add
                one.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groups.map((group) => {
                  const percent = Math.min(
                    100,
                    Math.round(
                      (group.registered_count / group.max_participants) * 100
                    )
                  );

                  return (
                    <div
                      key={group.id}
                      className="bg-white border border-[#dce4ec] rounded-lg p-5 space-y-4 hover:border-[#b7c7d8] transition"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display font-bold text-[#1a222c] text-base leading-snug">
                            {group.name}
                          </h3>
                          {group.room && (
                            <span className="inline-flex items-center gap-1 text-xs text-[#596573] mt-1">
                              <MapPin
                                className="w-3.5 h-3.5 text-[#7a8694]"
                                strokeWidth={1.75}
                              />
                              {group.room}
                            </span>
                          )}
                        </div>

                        {group.is_full ? (
                          <span className="shrink-0 px-2 py-0.5 rounded text-xs font-semibold bg-[#fef2f2] text-[#991b1b] border border-[#fecaca]">
                            Full
                          </span>
                        ) : (
                          <span className="shrink-0 px-2 py-0.5 rounded text-xs font-semibold bg-[#eef5fb] text-[#005894] border border-[#cce0f2] tabular-nums">
                            {group.remaining_slots} open
                          </span>
                        )}
                      </div>

                      {group.description && (
                        <p className="text-xs text-[#596573] leading-relaxed line-clamp-2">
                          {group.description}
                        </p>
                      )}

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-[#596573]">
                          <span>Participants</span>
                          <span className="font-semibold text-[#1a222c] tabular-nums">
                            {group.registered_count} / {group.max_participants}{" "}
                            ({percent}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-[#e5ecf3] rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              group.is_full
                                ? "bg-[#dc2626]"
                                : percent > 75
                                ? "bg-[#d97706]"
                                : "bg-[#006eb6]"
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#eef2f6] flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedGroupFilter(group.id);
                            setActiveTab("participants");
                          }}
                          className="text-xs text-[#006eb6] hover:text-[#005894] font-semibold flex items-center gap-1.5 cursor-pointer tabular-nums"
                        >
                          <Users className="w-3.5 h-3.5" strokeWidth={1.75} />
                          View participants ({group.registered_count})
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGroup(group);
                              setEditName(group.name);
                              setEditDesc(group.description);
                              setEditRoom(group.room);
                              setEditMax(group.max_participants);
                            }}
                            className="p-1.5 text-[#596573] hover:text-[#1a222c] hover:bg-[#f1f5f9] rounded-md cursor-pointer"
                            title="Edit group"
                            aria-label="Edit group"
                          >
                            <Edit2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteGroup(group.id, group.name)
                            }
                            className="p-1.5 text-[#b91c1c] hover:bg-[#fef2f2] rounded-md cursor-pointer"
                            title="Delete group"
                            aria-label="Delete group"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PARTICIPANTS LIST */}
        {activeTab === "participants" && (
          <div className="space-y-4">
            <div className="bg-white border border-[#dce4ec] rounded-lg p-4 flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search
                  className="w-4 h-4 text-[#7a8694] absolute left-3 top-2.5"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  placeholder="Search by name or organization..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-md border border-[#cfd9e3] text-sm text-[#1a222c] focus:outline-none focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Filter
                  className="w-4 h-4 text-[#7a8694] shrink-0"
                  strokeWidth={1.75}
                />
                <select
                  value={selectedGroupFilter}
                  onChange={(e) => setSelectedGroupFilter(e.target.value)}
                  className="w-full sm:w-64 px-3 py-2 rounded-md border border-[#cfd9e3] text-sm bg-white text-[#1a222c] focus:outline-none focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20"
                >
                  <option value="all">
                    All Working Groups ({totalSignups})
                  </option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.registered_count}/{g.max_participants})
                    </option>
                  ))}
                </select>
              </div>

              <a
                href={`/api/admin/export?groupId=${selectedGroupFilter}`}
                download
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md border border-[#cfd9e3] bg-white text-[#1a222c] text-sm font-semibold hover:border-[#006eb6] hover:text-[#006eb6] transition shrink-0"
              >
                <Download className="w-4 h-4" strokeWidth={1.75} />
                Export CSV
              </a>
            </div>

            <div className="bg-white border border-[#dce4ec] rounded-lg overflow-hidden">
              {participants.length === 0 ? (
                <div className="p-12 text-center text-[#596573] text-sm">
                  No registered participants found matching your criteria.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#f7f9fb] border-b border-[#dce4ec] text-xs text-[#596573] uppercase tracking-wider font-semibold">
                        <th className="py-3 px-4">Participant</th>
                        <th className="py-3 px-4">Organization</th>
                        <th className="py-3 px-4">Working Group</th>
                        <th className="py-3 px-4">Registered At</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eef2f6]">
                      {participants.map((p) => (
                        <tr
                          key={p.id}
                          className="hover:bg-[#fafcfe] transition"
                        >
                          <td className="py-3 px-4 font-semibold text-[#1a222c]">
                            {p.name}
                          </td>
                          <td className="py-3 px-4 text-[#596573] text-xs">
                            {p.organization || "-"}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-[#eef5fb] text-[#005894] border border-[#cce0f2]">
                              {p.group_name}
                            </span>
                            {p.group_room && (
                              <span className="block text-[11px] text-[#64748b] mt-0.5">
                                {p.group_room}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#64748b] tabular-nums">
                            {new Date(p.created_at).toLocaleDateString(
                              "en-US",
                              {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setMovingParticipant(p);
                                  setTargetGroupId(p.group_id);
                                }}
                                className="px-2.5 py-1 text-xs font-semibold text-[#454547] hover:text-[#006eb6] hover:bg-[#eef5fb] rounded-md transition cursor-pointer"
                                title="Change working group"
                              >
                                Reassign
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteParticipant(p.id, p.name)
                                }
                                className="p-1.5 text-[#b91c1c] hover:bg-[#fef2f2] rounded-md transition cursor-pointer"
                                title="Remove registration"
                                aria-label="Remove registration"
                              >
                                <Trash2
                                  className="w-4 h-4"
                                  strokeWidth={1.75}
                                />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* CREATE GROUP MODAL */}
      {isCreatingGroup && (
        <div className="fixed inset-0 z-50 bg-[#0f172a]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-lg w-full p-6 border border-[#dce4ec] shadow-lg space-y-4">
            <h2 className="font-display text-lg font-bold text-[#1a222c]">
              Create working group
            </h2>
            <p className="text-xs text-[#596573]">
              Add a new working group with title and maximum participant
              capacity.
            </p>

            <form onSubmit={handleCreateGroup} className="space-y-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-[#2c3744] mb-1">
                  Group title <span className="text-[#b91c1c]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Working Group 1: Climate & Energy"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#cfd9e3] text-sm focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2c3744] mb-1">
                  Maximum participants{" "}
                  <span className="text-[#b91c1c]">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={newGroupMax}
                  onChange={(e) => setNewGroupMax(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#cfd9e3] text-sm focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 outline-none"
                />
                <span className="text-[11px] text-[#64748b] mt-1 block">
                  Once this count is reached, the group locks automatically.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2c3744] mb-1">
                  Room / Location (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Room 302, 3rd Floor"
                  value={newGroupRoom}
                  onChange={(e) => setNewGroupRoom(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#cfd9e3] text-sm focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2c3744] mb-1">
                  Description (optional)
                </label>
                <textarea
                  rows={3}
                  placeholder="Brief description of the working group mandate..."
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#cfd9e3] text-sm focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingGroup(false)}
                  className="px-4 py-2 rounded-md border border-[#cfd9e3] text-[#454547] hover:bg-[#f7f9fb] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#006eb6] hover:bg-[#005894] text-white font-semibold text-sm cursor-pointer"
                >
                  Create Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT GROUP MODAL */}
      {editingGroup && (
        <div className="fixed inset-0 z-50 bg-[#0f172a]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-lg w-full p-6 border border-[#dce4ec] shadow-lg space-y-4">
            <h2 className="font-display text-lg font-bold text-[#1a222c]">
              Edit working group
            </h2>

            <form onSubmit={handleSaveEditGroup} className="space-y-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-[#2c3744] mb-1">
                  Group title
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#cfd9e3] text-sm focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2c3744] mb-1">
                  Maximum participants
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={editMax}
                  onChange={(e) =>
                    setEditMax(parseInt(e.target.value, 10) || 1)
                  }
                  className="w-full px-3 py-2 rounded-md border border-[#cfd9e3] text-sm focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 outline-none"
                />
                <span className="text-[11px] text-[#64748b] mt-1 block tabular-nums">
                  Current registered participants:{" "}
                  {editingGroup.registered_count}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2c3744] mb-1">
                  Room / Location
                </label>
                <input
                  type="text"
                  value={editRoom}
                  onChange={(e) => setEditRoom(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#cfd9e3] text-sm focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2c3744] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#cfd9e3] text-sm focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingGroup(null)}
                  className="px-4 py-2 rounded-md border border-[#cfd9e3] text-[#454547] hover:bg-[#f7f9fb] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#006eb6] hover:bg-[#005894] text-white font-semibold text-sm cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MOVE PARTICIPANT MODAL */}
      {movingParticipant && (
        <div className="fixed inset-0 z-50 bg-[#0f172a]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6 border border-[#dce4ec] shadow-lg space-y-4">
            <h2 className="font-display text-lg font-bold text-[#1a222c]">
              Reassign participant
            </h2>
            <p className="text-xs text-[#596573]">
              Select a new working group for{" "}
              <span className="font-semibold text-[#1a222c]">
                {movingParticipant.name}
              </span>
              .
            </p>

            <form onSubmit={handleMoveParticipant} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#2c3744] mb-1">
                  Target working group
                </label>
                <select
                  value={targetGroupId}
                  onChange={(e) => setTargetGroupId(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-[#cfd9e3] text-sm focus:border-[#006eb6] focus:ring-2 focus:ring-[#006eb6]/20 outline-none"
                >
                  {groups.map((g) => (
                    <option
                      key={g.id}
                      value={g.id}
                      disabled={
                        g.is_full && g.id !== movingParticipant.group_id
                      }
                    >
                      {g.name} ({g.registered_count}/{g.max_participants} spots)
                      {g.is_full && g.id !== movingParticipant.group_id
                        ? " - FULL"
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMovingParticipant(null)}
                  className="px-4 py-2 rounded-md border border-[#cfd9e3] text-[#454547] hover:bg-[#f7f9fb] text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#006eb6] hover:bg-[#005894] text-white font-semibold text-sm cursor-pointer"
                >
                  Confirm Reassignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
