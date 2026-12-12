import { useState } from "react";
import { KeyRound, ShieldCheck, User } from "lucide-react";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { FormField, INPUT_BASE_CLASS } from "../components/common/FormField";
import { SectionHeader } from "../components/common/SectionHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { MainLayout } from "../layouts/MainLayout";
import { changePassword, updateProfile } from "../services/authService";
import { extractApiError } from "../services/vehicleService";

export function ProfilePage() {
  const { user, setUser } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState(null);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileNotice(null);
    if (fullName.trim().length < 2) {
      setProfileNotice({
        tone: "danger",
        message: "Full name must be at least 2 characters.",
      });
      return;
    }

    setSavingProfile(true);
    try {
      const resp = await updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
      });
      setUser(resp.data.user);
      setProfileNotice({ tone: "success", message: resp.message });
    } catch (err) {
      setProfileNotice({
        tone: "danger",
        message: extractApiError(err, "Unable to update profile."),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordNotice(null);
    if (!currentPassword) {
      setPasswordNotice({
        tone: "danger",
        message: "Enter your current password.",
      });
      return;
    }
    if (
      newPassword.length < 8 ||
      !/[A-Za-z]/.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setPasswordNotice({
        tone: "danger",
        message:
          "New password must be at least 8 characters and include a letter and number.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordNotice({
        tone: "danger",
        message: "New passwords do not match.",
      });
      return;
    }

    setSavingPassword(true);
    try {
      const resp = await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice({ tone: "success", message: resp.message });
    } catch (err) {
      setPasswordNotice({
        tone: "danger",
        message: extractApiError(err, "Unable to update password."),
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <SectionHeader
          badge={
            <StatusBadge tone="info">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Account Settings
            </StatusBadge>
          }
          title="My Profile & Security"
          description="Manage your contact details and account credentials."
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#101828]">
                  Profile Details
                </h2>
              </div>
              <StatusBadge tone={user?.role === "admin" ? "info" : "success"}>
                Role: {user?.role}
              </StatusBadge>
            </div>

            {profileNotice && (
              <AlertBanner tone={profileNotice.tone}>
                {profileNotice.message}
              </AlertBanner>
            )}

            <form onSubmit={handleProfileSave} className="space-y-4">
              <FormField id="profile-email" label="Email Address">
                <input
                  id="profile-email"
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className={INPUT_BASE_CLASS}
                />
              </FormField>

              <FormField id="profile-name" label="Full Name" required>
                <input
                  id="profile-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={INPUT_BASE_CLASS}
                />
              </FormField>

              <FormField id="profile-phone" label="Phone Number">
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 010 2400"
                  className={INPUT_BASE_CLASS}
                />
              </FormField>

              <Button type="submit" loading={savingProfile} className="w-full">
                Save Profile
              </Button>
            </form>
          </Card>

          <Card className="space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <KeyRound className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#101828]">
                Change Password
              </h2>
            </div>

            {passwordNotice && (
              <AlertBanner tone={passwordNotice.tone}>
                {passwordNotice.message}
              </AlertBanner>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <FormField id="pw-current" label="Current Password" required>
                <input
                  id="pw-current"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={INPUT_BASE_CLASS}
                />
              </FormField>

              <FormField
                id="pw-new"
                label="New Password"
                required
                hint="Minimum 8 characters with a letter and number."
              >
                <input
                  id="pw-new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={INPUT_BASE_CLASS}
                />
              </FormField>

              <FormField id="pw-confirm" label="Confirm New Password" required>
                <input
                  id="pw-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={INPUT_BASE_CLASS}
                />
              </FormField>

              <Button
                type="submit"
                variant="navy"
                loading={savingPassword}
                className="w-full"
              >
                Update Password
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
