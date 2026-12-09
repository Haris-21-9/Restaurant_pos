import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  User,
  Mail,
  Phone,
  Briefcase,
  MapPin,
  ShieldCheck,
  Pencil,
  Camera,
  Upload,
  Trash2,
  Check,
  X,
  RotateCcw,
  Building,
  Users,
  KeyRound,
  FileCheck,
  ShieldAlert,
  Plus,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import "./AdminProfilePage.css";

export interface CustomProfileField {
  id: string;
  label: string;
  value: string;
}

export interface AdminProfileData {
  fullName: string;
  role: string;
  email: string;
  phone: string;
  department: string;
  bio: string;
  avatarUrl: string;
  location: string;
  customFields?: CustomProfileField[];
}

export interface AssociatedTeamMember {
  id: string;
  name: string;
  role: string;
  dept: string;
  avatar?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
}

const DEFAULT_PROFILE: AdminProfileData = {
  fullName: "Admin Administrator",
  role: "Admin",
  email: "admin@admin.com",
  phone: "+92 300 1234567",
  department: "Restaurant admin",
  bio: "Overseeing multi-branch POS terminal transactions, recipe inventory depletion, live staff shifts, and P&L analytics for Multani POS.",
  avatarUrl: "",
  location: "Multan",
  customFields: [],
};



function getInitials(name?: string): string {
  if (!name) return "AD";
  const trimmed = name.trim();
  if (
    trimmed.toLowerCase().includes("admin") ||
    trimmed.toLowerCase() === "super admin" ||
    trimmed.toLowerCase() === "administrator"
  ) {
    return "AD";
  }
  const parts = trimmed.split(/\s+/);
  const first = parts[0] || "";
  const last = parts[parts.length - 1] || "";
  if (parts.length === 1 && first.length >= 2) {
    return first.slice(0, 2).toUpperCase();
  }
  const fChar = first.charAt(0) || "A";
  const lChar = last.charAt(0) || "D";
  return (fChar + lChar).toUpperCase();
}

export function AdminProfilePage() {
  // Load saved profile with deterministic SSR default
  const [profile, setProfile] = useState<AdminProfileData>(DEFAULT_PROFILE);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("website-admin-profile");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.avatarUrl && parsed.avatarUrl.includes("images.unsplash.com")) {
          parsed.avatarUrl = "";
        }
        if (parsed.role === "Super Admin") parsed.role = "Admin";
        if (parsed.email === "admin@pos.com") parsed.email = "admin@admin.com";
        if (parsed.department === "Restaurant Operations & Management") parsed.department = "Restaurant admin";
        if (parsed.location === "Multan Flagship Branch") parsed.location = "Multan";
        delete parsed.joinedDate;
        delete parsed.shiftHours;
        delete parsed.securityClearance;
        localStorage.setItem("website-admin-profile", JSON.stringify(parsed));
        setProfile((prev) => ({ ...prev, ...parsed }));
        setFormData((prev) => ({ ...prev, ...parsed }));
      } else {
        localStorage.setItem("website-admin-profile", JSON.stringify(DEFAULT_PROFILE));
      }
    } catch (e) {
      console.error("Failed to parse admin profile from storage", e);
    }
  }, []);

  // Real-time synchronization when profile is updated globally
  useEffect(() => {
    const handleProfileChange = (e: any) => {
      if (e.detail) {
        const updated = e.detail;
        if (updated.avatarUrl && updated.avatarUrl.includes("images.unsplash.com")) {
          updated.avatarUrl = "";
        }
        setProfile((prev) => ({ ...prev, ...updated }));
        setFormData((prev) => ({ ...prev, ...updated }));
      }
    };
    window.addEventListener("website-admin-profile-change", handleProfileChange);
    return () => {
      window.removeEventListener("website-admin-profile-change", handleProfileChange);
    };
  }, []);

  const [activeTab, setActiveTab] = useState<"profile" | "team" | "permissions">("profile");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Associated Team State - completely cleared default, dynamically managed by Admin
  const [teamMembers, setTeamMembers] = useState<AssociatedTeamMember[]>(() => {
    try {
      if (typeof window !== "undefined") {
        const saved = localStorage.getItem("website-admin-associated-team");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            // Filter out old legacy mock cards
            return parsed.filter(
              (m: any) =>
                m.name !== "Erma D. Rumph" &&
                m.name !== "Ethan Walker" &&
                m.name !== "Sophia Adams" &&
                m.name !== "Daniel Roberts" &&
                m.name !== "Olivia Bennett" &&
                m.name !== "James Vanhorne"
            );
          }
        }
      }
    } catch {}
    return [];
  });

  const [isAddTeamModalOpen, setIsAddTeamModalOpen] = useState(false);
  const [newMemberForm, setNewMemberForm] = useState({
    name: "",
    role: "",
    dept: "",
    email: "",
    phone: "",
  });

  const handleAddTeamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberForm.name.trim() || !newMemberForm.role.trim() || !newMemberForm.dept.trim()) {
      toast.error("Please fill in Name, Role, and Department");
      return;
    }

    const newMember: AssociatedTeamMember = {
      id: "team-" + Date.now(),
      name: newMemberForm.name.trim(),
      role: newMemberForm.role.trim(),
      dept: newMemberForm.dept.trim(),
      email: newMemberForm.email?.trim() || undefined,
      phone: newMemberForm.phone?.trim() || undefined,
      avatar: getInitials(newMemberForm.name.trim()),
    };

    const updated = [newMember, ...teamMembers];
    setTeamMembers(updated);
    try {
      localStorage.setItem("website-admin-associated-team", JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to save team member to localStorage", err);
    }

    toast.success(`Added ${newMember.name} to associated team!`);
    setIsAddTeamModalOpen(false);
    setNewMemberForm({
      name: "",
      role: "",
      dept: "",
      email: "",
      phone: "",
    });
  };

  const handleDeleteTeamMember = (id: string) => {
    const updated = teamMembers.filter((m) => m.id !== id);
    setTeamMembers(updated);
    try {
      localStorage.setItem("website-admin-associated-team", JSON.stringify(updated));
    } catch (err) {
      console.error("Failed to update team members in localStorage", err);
    }
    toast.info("Team member removed from associated team");
  };

  // Modal Form State
  const [formData, setFormData] = useState<AdminProfileData>(profile);

  // Hidden File Inputs for Device Image Upload
  const deviceFileInputRef = useRef<HTMLInputElement>(null);
  const heroFileInputRef = useRef<HTMLInputElement>(null);

  // Sync formData whenever modal opens
  const handleOpenEditModal = () => {
    setFormData({ ...profile });
    setIsEditModalOpen(true);
  };

  // 1. Device Image Upload Handler
  const handleDeviceImageChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    isDirectHero = false,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Invalid file format", {
        description: "Please choose an image file (PNG, JPG, or WEBP).",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size too large", {
        description: "Please select an image smaller than 5MB.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Image = event.target?.result as string;

      if (isDirectHero) {
        // Direct upload from the hero avatar camera button
        const updated = { ...profile, avatarUrl: base64Image };
        saveProfileData(updated);
        toast.success("Profile image updated directly from device!");
      } else {
        // Inside the edit modal
        setFormData((prev) => ({ ...prev, avatarUrl: base64Image }));
        toast.success("Image loaded from device", {
          description: 'Click "Save Changes" to apply across the system.',
        });
      }
    };
    reader.onerror = () => {
      toast.error("Failed to load device image");
    };
    reader.readAsDataURL(file);

    // Reset input value so same file can be re-selected if desired
    e.target.value = "";
  };

  // 2. Save Profile
  const saveProfileData = (newData: AdminProfileData) => {
    setProfile(newData);
    localStorage.setItem("website-admin-profile", JSON.stringify(newData));

    // Dispatch global event so MetorShell topbar updates in real-time
    window.dispatchEvent(new CustomEvent("website-admin-profile-change", { detail: newData }));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveProfileData(formData);
    setIsEditModalOpen(false);
    toast.success("Profile changes saved successfully!");
  };

  const handleResetToDefault = () => {
    setFormData({ ...DEFAULT_PROFILE });
    toast.info("Form reset to default administrator");
  };

  const handleRemovePhoto = () => {
    setFormData((prev) => ({ ...prev, avatarUrl: "" }));
    toast.info("Photo removed (initials avatar will be used)");
  };

  const handleAddCustomField = () => {
    const newField: CustomProfileField = {
      id: "cf_" + Date.now() + "_" + Math.random().toString(36).substring(2, 6),
      label: "",
      value: "",
    };
    setFormData((prev) => ({
      ...prev,
      customFields: [...(prev.customFields || []), newField],
    }));
    toast.success("New input field added. Enter a heading and value below.");
  };

  const handleCustomFieldChange = (id: string, key: "label" | "value", val: string) => {
    setFormData((prev) => ({
      ...prev,
      customFields: (prev.customFields || []).map((f) =>
        f.id === id ? { ...f, [key]: val } : f,
      ),
    }));
  };

  const handleRemoveCustomField = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      customFields: (prev.customFields || []).filter((f) => f.id !== id),
    }));
    toast.info("Custom field removed.");
  };

  return (
    <div className="admin-profile-container">
      {/* ==================== HERO PROFILE BANNER ==================== */}
      <section className="admin-profile-hero">
        <div className="hero-gradient-orb" />
        <div className="hero-gradient-orb-2" />

        {/* Hidden File Input for direct avatar camera click */}
        <input
          ref={heroFileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleDeviceImageChange(e, true)}
        />

        <div className="hero-top-row">
          <div className="hero-identity-group">
            {/* Avatar with Camera badge */}
            <div className="hero-avatar-wrapper">
              {profile.avatarUrl && !profile.avatarUrl.includes("images.unsplash.com") ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName}
                  className="hero-avatar-circle"
                />
              ) : (
                <div className="hero-avatar-fallback">{getInitials(profile.fullName)}</div>
              )}
              <button
                type="button"
                className="hero-avatar-camera-btn"
                title="Change photo from your device"
                onClick={() => heroFileInputRef.current?.click()}
              >
                <Camera size={16} />
              </button>
            </div>

            {/* Profile Info Text */}
            <div className="hero-text-block">
              <div className="hero-name-row">
                <h1>{profile.fullName}</h1>
                <span className="hero-role-badge">
                  <ShieldCheck size={13} />
                  {profile.role}
                </span>
              </div>

              <div className="hero-contact-row">
                <span className="hero-contact-item">
                  <Mail size={14} className="text-indigo-400" />
                  {profile.email}
                </span>
                <span className="hero-contact-item">
                  <Phone size={14} className="text-emerald-400" />
                  {profile.phone}
                </span>
                <span className="hero-contact-item">
                  <MapPin size={14} className="text-amber-400" />
                  {profile.location}
                </span>
              </div>

              <div className="hero-dept-tag">
                <Building size={14} className="text-slate-400" />
                <span>{profile.department}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons: Remove Photo & Edit Profile */}
          <div className="hero-actions-group">
            {Boolean(profile.avatarUrl) && !profile.avatarUrl.includes("images.unsplash.com") && (
              <button
                type="button"
                className="btn-remove-hero-photo"
                onClick={() => {
                  const updated = { ...profile, avatarUrl: "" };
                  saveProfileData(updated);
                  toast.info("Photo removed. Circle will display 'AD'.");
                }}
                title="Remove photo and display AD circle"
              >
                <Trash2 size={15} />
                <span>Remove Photo</span>
              </button>
            )}

            <button
              type="button"
              className="btn-edit-profile"
              onClick={handleOpenEditModal}
              title="Edit profile information and image"
            >
              <Pencil size={15} />
              <span>Edit Profile</span>
            </button>
          </div>
        </div>
      </section>

      {/* ==================== TABS BAR ==================== */}
      <div className="profile-tabs-bar">
        <button
          type="button"
          className={`profile-tab-btn ${activeTab === "profile" ? "active" : ""}`}
          onClick={() => setActiveTab("profile")}
        >
          <User size={15} />
          <span>Profile Overview</span>
        </button>

        <button
          type="button"
          className={`profile-tab-btn ${activeTab === "permissions" ? "active" : ""}`}
          onClick={() => setActiveTab("permissions")}
        >
          <KeyRound size={15} />
          <span>Security & Permissions</span>
        </button>

        <button
          type="button"
          className={`profile-tab-btn ${activeTab === "team" ? "active" : ""}`}
          onClick={() => setActiveTab("team")}
        >
          <Users size={15} />
          <span>Associated Team {teamMembers.length > 0 ? `(${teamMembers.length})` : ""}</span>
        </button>
      </div>

      {/* ==================== TAB 1: PROFILE OVERVIEW ==================== */}
      {activeTab === "profile" && (
        <div className="profile-details-card">
            <div className="card-title-row">
              <h3>
                <FileCheck size={18} className="text-indigo-400" />
                Administrator Credentials
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenEditModal}
                className="h-8 text-xs font-semibold"
              >
                <Pencil size={12} className="mr-1.5" />
                Edit Info
              </Button>
            </div>

            <div className="profile-info-list">
              <div className="profile-info-row">
                <span className="profile-info-label">Full Name</span>
                <span className="profile-info-val">{profile.fullName}</span>
              </div>
              <div className="profile-info-row">
                <span className="profile-info-label">Designation</span>
                <span className="profile-info-val">{profile.role}</span>
              </div>
              <div className="profile-info-row">
                <span className="profile-info-label">Email Address</span>
                <span className="profile-info-val">{profile.email}</span>
              </div>
              <div className="profile-info-row">
                <span className="profile-info-label">Phone Number</span>
                <span className="profile-info-val">{profile.phone}</span>
              </div>
              <div className="profile-info-row">
                <span className="profile-info-label">Department</span>
                <span className="profile-info-val">{profile.department}</span>
              </div>
              <div className="profile-info-row">
                <span className="profile-info-label">Branch Hub</span>
                <span className="profile-info-val">{profile.location}</span>
              </div>
              {profile.customFields &&
                profile.customFields.length > 0 &&
                profile.customFields.map((field) => (
                  <div className="profile-info-row" key={field.id}>
                    <span className="profile-info-label">{field.label || "Custom Field"}</span>
                    <span className="profile-info-val">{field.value || "—"}</span>
                  </div>
                ))}
            </div>

            {/* Executive Bio */}
            <div className="profile-bio-section">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                Executive Overview & Bio
              </label>
              <div className="profile-bio-box">
                {profile.bio ||
                  'No executive summary provided. Click "Edit Profile" to add your bio.'}
              </div>
            </div>
          </div>
      )}

      {/* ==================== TAB 2: SECURITY & PERMISSIONS ==================== */}
      {activeTab === "permissions" && (
        <div className="profile-details-card">
          <div className="card-title-row">
            <h3>
              <ShieldAlert size={18} className="text-amber-400" />
              Master Admin Security & Privileges
            </h3>
            <span className="text-xs font-semibold text-emerald-400">All Privileges Active</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {[
              {
                title: "POS Terminal & Table Billing",
                desc: "Execute live table orders, split tickets, apply manager discounts",
              },
              {
                title: "Full Recipe & Ingredient Depletion",
                desc: "Adjust ingredient consumption rates and manage auto-86 triggers",
              },
              {
                title: "Live Staff Shifts & Labor Metrics",
                desc: "Clock in/out staff, adjust hourly rates, view true labor profit",
              },
              {
                title: "Supplier & Purchase Orders",
                desc: "Create restock purchase orders and update wholesale inventory rates",
              },
              {
                title: "Financial Reports & P&L Export",
                desc: "Download end-of-day sales CSV, GST tax breakdowns, and net margins",
              },
              {
                title: "Database & Cloud Configuration",
                desc: "Manage API secrets, store branding, themes, and branch addresses",
              },
            ].map((p, i) => (
              <div
                key={i}
                className="flex items-start gap-3 p-3.5 rounded-lg bg-slate-900/60 dark:bg-slate-900 border border-slate-800"
              >
                <input
                  type="checkbox"
                  defaultChecked
                  disabled
                  className="mt-1 h-4 w-4 rounded border-slate-700 text-indigo-600 focus:ring-indigo-500 cursor-not-allowed"
                />
                <div>
                  <h4 className="text-sm font-bold text-foreground">{p.title}</h4>
                  <p className="text-xs text-muted-foreground mt-0.5">{p.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: ASSOCIATED TEAM ==================== */}
      {activeTab === "team" && (
        <div className="associated-team-wrapper flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-900/80 dark:bg-slate-900 border border-slate-800">
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Users size={18} className="text-indigo-400" />
                Associated Team
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage administrative and branch department staff members ({teamMembers.length} active)
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setNewMemberForm({
                  name: "",
                  role: "",
                  dept: "",
                  email: "",
                  phone: "",
                });
                setIsAddTeamModalOpen(true);
              }}
              className="btn-add-new-team"
              title="Add a new team member"
            >
              <Plus size={15} />
              <span>Add New</span>
            </button>
          </div>

          {teamMembers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {teamMembers.map((member) => (
                <div
                  key={member.id}
                  className="p-4 rounded-xl bg-slate-900/80 dark:bg-slate-900 border border-slate-800 flex flex-col gap-3 relative group hover:border-slate-700 transition-all shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 font-bold flex items-center justify-center text-sm flex-shrink-0">
                        {member.avatar || getInitials(member.name)}
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-foreground truncate">{member.name}</h4>
                        <p className="text-xs text-indigo-400 font-semibold truncate">{member.role}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTeamMember(member.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Remove team member"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="text-xs text-muted-foreground flex flex-col gap-1 mt-1">
                    <span className="font-medium text-slate-300 dark:text-slate-300">{member.dept}</span>
                    {member.email && (
                      <span className="text-[11.5px] text-slate-400 truncate flex items-center gap-1.5">
                        <Mail size={11} className="text-slate-500 flex-shrink-0" />
                        {member.email}
                      </span>
                    )}
                    {member.phone && (
                      <span className="text-[11.5px] text-slate-400 truncate flex items-center gap-1.5">
                        <Phone size={11} className="text-slate-500 flex-shrink-0" />
                        {member.phone}
                      </span>
                    )}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-auto text-xs font-semibold"
                    onClick={() => toast.success(`Viewing credentials & permissions for ${member.name}`)}
                  >
                    Manage Permissions
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center rounded-xl bg-slate-900/40 dark:bg-slate-900/60 border border-slate-800 flex flex-col items-center justify-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Users size={28} />
              </div>
              <div className="max-w-sm">
                <h4 className="text-sm font-bold text-foreground">No Associated Team Members</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  All previous mock team data has been cleared. Click <strong>"Add New"</strong> to add your restaurant team members.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNewMemberForm({
                    name: "",
                    role: "",
                    dept: "",
                    email: "",
                    phone: "",
                  });
                  setIsAddTeamModalOpen(true);
                }}
                className="btn-add-new-team mt-2"
              >
                <Plus size={15} />
                <span>Add New</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== 4. EDIT PROFILE MODAL / DIALOG ==================== */}
      {isEditModalOpen && typeof document !== "undefined" && createPortal(
        <div className="edit-profile-modal-overlay" onClick={() => setIsEditModalOpen(false)}>
          <div
            className="edit-profile-modal-box"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {/* Modal Header */}
            <div className="modal-header-section">
              <div className="modal-header-title-wrap">
                <h2>Edit Admin Profile</h2>
                <p>Modify your credentials, executive bio, and profile picture from your device</p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsEditModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <form onSubmit={handleFormSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="modal-scrollable-body">
                {/* Device Image Upload Zone */}
                <div className="device-image-upload-card">
                  {/* Hidden File Input */}
                  <input
                    ref={deviceFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleDeviceImageChange(e, false)}
                  />

                  {/* Avatar Preview */}
                  <div className="upload-avatar-preview">
                    {formData.avatarUrl && !formData.avatarUrl.includes("images.unsplash.com") ? (
                      <img src={formData.avatarUrl} alt="Preview" />
                    ) : (
                      <div className="empty-avatar">{getInitials(formData.fullName)}</div>
                    )}
                  </div>

                  {/* Upload Controls */}
                  <div className="upload-controls-wrap">
                    <div className="upload-buttons-row">
                      <button
                        type="button"
                        className="btn-upload-device"
                        onClick={() => deviceFileInputRef.current?.click()}
                      >
                        <Upload size={14} />
                        <span>Upload from Device</span>
                      </button>

                      {Boolean(formData.avatarUrl) && !formData.avatarUrl.includes("images.unsplash.com") && (
                        <button
                          type="button"
                          className="btn-remove-photo"
                          onClick={handleRemovePhoto}
                        >
                          <Trash2 size={13} />
                          <span>Remove Photo</span>
                        </button>
                      )}
                    </div>
                    <p className="upload-hint-text">
                      Select PNG, JPG, or WEBP from your local computer/device (Max 5MB).
                    </p>
                  </div>
                </div>

                {/* Form Inputs Grid */}
                <div className="edit-form-grid">
                  <div className="form-field-group">
                    <label>Full Name *</label>
                    <div className="form-field-input-wrap">
                      <User size={15} className="field-icon" />
                      <input
                        type="text"
                        required
                        className="form-field-input"
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        placeholder="e.g. Alexander Vance"
                      />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label>Role / Designation *</label>
                    <div className="form-field-input-wrap">
                      <ShieldCheck size={15} className="field-icon" />
                      <input
                        type="text"
                        required
                        className="form-field-input"
                        value={formData.role}
                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                        placeholder="e.g. Super Admin"
                      />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label>Email Address *</label>
                    <div className="form-field-input-wrap">
                      <Mail size={15} className="field-icon" />
                      <input
                        type="email"
                        required
                        className="form-field-input"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="admin@multanipos.com"
                      />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label>Phone Number *</label>
                    <div className="form-field-input-wrap">
                      <Phone size={15} className="field-icon" />
                      <input
                        type="tel"
                        required
                        className="form-field-input"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+92 300 1234567"
                      />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label>Department</label>
                    <div className="form-field-input-wrap">
                      <Building size={15} className="field-icon" />
                      <input
                        type="text"
                        className="form-field-input"
                        value={formData.department}
                        onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                        placeholder="Restaurant Operations & Management"
                      />
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label>Branch / Location</label>
                    <div className="form-field-input-wrap">
                      <MapPin size={15} className="field-icon" />
                      <input
                        type="text"
                        className="form-field-input"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        placeholder="Multan Central Hub"
                      />
                    </div>
                  </div>

                  <div className="form-field-group full-width">
                    <label>Executive Bio / About Me</label>
                    <textarea
                      className="form-field-textarea"
                      rows={3}
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      placeholder="Describe your role, restaurant oversight, or culinary focus..."
                    />
                  </div>
                </div>

                {/* Dynamic Custom Profile Fields Section */}
                <div className="custom-fields-editor-box">
                  <div className="custom-fields-editor-header">
                    <div className="flex items-center gap-2">
                      <Tag size={16} className="text-indigo-400" />
                      <div>
                        <h4 className="text-sm font-bold text-foreground">Custom Profile Fields</h4>
                        <p className="text-xs text-muted-foreground">
                          Add custom fields with headings (e.g. Employee ID, Shift Timings, Clearance, Social)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCustomField}
                      className="btn-add-field-action"
                      title="Add a new custom input field with heading"
                    >
                      <Plus size={14} />
                      <span>Add New Field</span>
                    </button>
                  </div>

                  {formData.customFields && formData.customFields.length > 0 ? (
                    <div className="custom-fields-list">
                      {formData.customFields.map((field, idx) => (
                        <div key={field.id} className="custom-field-row-card">
                          <div className="custom-field-inputs-grid">
                            <div className="custom-field-item">
                              <label>Field Heading #{idx + 1}</label>
                              <input
                                type="text"
                                className="form-field-input"
                                style={{ paddingLeft: "12px" }}
                                value={field.label}
                                onChange={(e) =>
                                  handleCustomFieldChange(field.id, "label", e.target.value)
                                }
                                placeholder="Heading (e.g. Employee ID, Badge No)"
                              />
                            </div>
                            <div className="custom-field-item">
                              <label>Field Value</label>
                              <input
                                type="text"
                                className="form-field-input"
                                style={{ paddingLeft: "12px" }}
                                value={field.value}
                                onChange={(e) =>
                                  handleCustomFieldChange(field.id, "value", e.target.value)
                                }
                                placeholder="Value (e.g. EMP-2024-998)"
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomField(field.id)}
                            className="btn-delete-field-action"
                            title="Delete this field"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="custom-fields-empty-hint">
                      <p className="text-xs text-muted-foreground">
                        No custom fields added yet. Click <strong>"Add New Field"</strong> above if you want to add another input field with heading.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="modal-footer-section">
                <button
                  type="button"
                  className="btn-modal-cancel flex items-center gap-1.5"
                  onClick={handleResetToDefault}
                  title="Reset fields to default system administrator"
                >
                  <RotateCcw size={13} />
                  <span>Reset Default</span>
                </button>

                <div className="footer-btn-group">
                  <button
                    type="button"
                    className="btn-modal-cancel"
                    onClick={() => setIsEditModalOpen(false)}
                  >
                    Cancel
                  </button>

                  <button type="submit" className="btn-modal-save">
                    <Check size={15} />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )}

      {/* ==================== 5. ADD TEAM MEMBER MODAL ==================== */}
      {isAddTeamModalOpen && typeof document !== "undefined" && createPortal(
        <div className="edit-profile-modal-overlay" onClick={() => setIsAddTeamModalOpen(false)}>
          <div
            className="edit-profile-modal-box"
            style={{ maxWidth: "560px" }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {/* Modal Header */}
            <div className="modal-header-section">
              <div className="modal-header-title-wrap">
                <h2>Add New Team Member</h2>
                <p>Register a team member with designation, department, and contact details</p>
              </div>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setIsAddTeamModalOpen(false)}
                title="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleAddTeamSubmit} className="modal-form-content">
              <div className="modal-body-scrollable flex flex-col gap-4">
                <div className="form-field-item">
                  <label>
                    <User size={13} className="text-indigo-400 inline mr-1.5" />
                    Full Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newMemberForm.name}
                    onChange={(e) => setNewMemberForm({ ...newMemberForm, name: e.target.value })}
                    className="form-field-input"
                    style={{ paddingLeft: "12px" }}
                    placeholder="e.g. Muhammad Bilal"
                  />
                </div>

                <div className="form-field-item">
                  <label>
                    <Briefcase size={13} className="text-indigo-400 inline mr-1.5" />
                    Role / Designation <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newMemberForm.role}
                    onChange={(e) => setNewMemberForm({ ...newMemberForm, role: e.target.value })}
                    className="form-field-input"
                    style={{ paddingLeft: "12px" }}
                    placeholder="e.g. Store General Manager"
                  />
                </div>

                <div className="form-field-item">
                  <label>
                    <Building size={13} className="text-indigo-400 inline mr-1.5" />
                    Department / Scope <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newMemberForm.dept}
                    onChange={(e) => setNewMemberForm({ ...newMemberForm, dept: e.target.value })}
                    className="form-field-input"
                    style={{ paddingLeft: "12px" }}
                    placeholder="e.g. Operations & Floor Staff"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="form-field-item">
                    <label>
                      <Mail size={13} className="text-indigo-400 inline mr-1.5" />
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={newMemberForm.email}
                      onChange={(e) => setNewMemberForm({ ...newMemberForm, email: e.target.value })}
                      className="form-field-input"
                      style={{ paddingLeft: "12px" }}
                      placeholder="e.g. staff@restaurant.com"
                    />
                  </div>

                  <div className="form-field-item">
                    <label>
                      <Phone size={13} className="text-indigo-400 inline mr-1.5" />
                      Phone Number (Optional)
                    </label>
                    <input
                      type="text"
                      value={newMemberForm.phone}
                      onChange={(e) => setNewMemberForm({ ...newMemberForm, phone: e.target.value })}
                      className="form-field-input"
                      style={{ paddingLeft: "12px" }}
                      placeholder="e.g. +92 300 1234567"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="modal-footer-section">
                <div />
                <div className="footer-btn-group">
                  <button
                    type="button"
                    className="btn-modal-cancel"
                    onClick={() => setIsAddTeamModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-modal-save">
                    <Plus size={15} />
                    <span>Add Member</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
