import { useEffect, useState } from "react";
import { Lock, Save, UserCog } from "lucide-react";
import PatientLayout from "./PatientLayout";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { authService } from "../../services/authService";
import { getApiErrorMessage } from "../../services/api";

export default function PatientProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState({
    fullName: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    accessibilityPreference: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfile({
      fullName: user.fullName || "",
      phone: user.phone || "",
      dateOfBirth: user.profile?.date_of_birth
        ? String(user.profile.date_of_birth).slice(0, 10)
        : "",
      gender: user.profile?.gender || "",
      emergencyContactName: user.profile?.emergency_contact_name || "",
      emergencyContactPhone: user.profile?.emergency_contact_phone || "",
      accessibilityPreference: user.profile?.accessibility_preference || "",
    });
  }, [user]);

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await authService.updateProfile(profile);
      await refreshUser();
      showToast({
        title: "Profile updated",
        message: "Your details were saved to MySQL.",
        type: "success",
      });
    } catch (err) {
      showToast({
        title: "Update failed",
        message: getApiErrorMessage(err, "Unable to update profile."),
        type: "error",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setSavingPassword(true);
    try {
      await authService.changePassword(passwords);
      setPasswords({ currentPassword: "", newPassword: "" });
      showToast({
        title: "Password changed",
        message: "Use your new password next time you sign in.",
        type: "success",
      });
    } catch (err) {
      showToast({
        title: "Password update failed",
        message: getApiErrorMessage(err, "Unable to update password."),
        type: "error",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <PatientLayout
      title="My Profile"
      subtitle="Manage your minimal operational contact info, accessibility needs & password"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Personal Details</CardTitle>
              <CardDescription>
                Email: {user?.email} (cannot be changed here)
              </CardDescription>
            </div>
            <UserCog className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  value={profile.fullName}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, fullName: e.target.value }))
                  }
                  required
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  value={profile.phone}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, phone: e.target.value }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Date of Birth"
                  type="date"
                  value={profile.dateOfBirth}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, dateOfBirth: e.target.value }))
                  }
                />
                <Select
                  label="Gender"
                  placeholder="Select"
                  value={profile.gender}
                  onChange={(e) =>
                    setProfile((p) => ({ ...p, gender: e.target.value }))
                  }
                  options={[
                    { value: "male", label: "Male" },
                    { value: "female", label: "Female" },
                    { value: "other", label: "Other" },
                    { value: "prefer_not_to_say", label: "Prefer not to say" },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Emergency Contact Name"
                  value={profile.emergencyContactName}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      emergencyContactName: e.target.value,
                    }))
                  }
                />
                <Input
                  label="Emergency Contact Phone"
                  type="tel"
                  value={profile.emergencyContactPhone}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      emergencyContactPhone: e.target.value,
                    }))
                  }
                />
              </div>

              <Input
                label="Accessibility Support Preference"
                placeholder="e.g., Wheelchair assistance, large text display"
                value={profile.accessibilityPreference}
                onChange={(e) =>
                  setProfile((p) => ({
                    ...p,
                    accessibilityPreference: e.target.value,
                  }))
                }
              />

              <div className="pt-2 flex justify-end">
                <Button type="submit" loading={savingProfile} leftIcon={Save}>
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Minimum 8 characters</CardDescription>
            </div>
            <Lock className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <Input
                label="Current Password"
                type="password"
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
                }
                required
              />
              <Input
                label="New Password"
                type="password"
                minLength={8}
                value={passwords.newPassword}
                onChange={(e) =>
                  setPasswords((p) => ({ ...p, newPassword: e.target.value }))
                }
                required
              />
              <Button
                type="submit"
                loading={savingPassword}
                variant="secondary"
                className="w-full"
              >
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </PatientLayout>
  );
}
