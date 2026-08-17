"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { TopBar } from "@/components/dashboard/TopBar";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Loader } from "@/components/ui/Loader";
import { Camera, User } from "lucide-react";
import toast from "react-hot-toast";

const PROFESSIONS = [
  { value: "", label: "Select your profession" },
  { value: "Content Writer", label: "Content Writer" },
  { value: "SEO Specialist", label: "SEO Specialist" },
  { value: "Digital Marketer", label: "Digital Marketer" },
  { value: "Blogger", label: "Blogger" },
  { value: "Copywriter", label: "Copywriter" },
  { value: "Journalist", label: "Journalist" },
  { value: "Student", label: "Student" },
  { value: "Freelancer", label: "Freelancer" },
  { value: "Business Owner", label: "Business Owner" },
  { value: "Other", label: "Other" },
];

interface Profile {
  name: string;
  email: string;
  image: string;
  profession: string;
  bio: string;
  plan: string;
}

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const fileRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/user/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data.profile) setProfile(data.profile);
      })
      .catch(() => toast.error("Failed to load profile"))
      .finally(() => setLoading(false));
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      return toast.error("Please select an image file");
    }

    if (file.size > 2 * 1024 * 1024) {
      return toast.error("Image must be under 2MB");
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setProfile((p) => (p ? { ...p, image: result } : p));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          image: profile.image,
          profession: profile.profession,
          bio: profile.bio,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setProfile(data.profile);
      await update({
        name: data.profile.name,
        image: data.profile.image,
        profession: data.profile.profession,
      });
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <>
        <TopBar title="Settings" />
        <Loader text="Loading profile..." />
      </>
    );
  }

  const displayImage = profile?.image || session?.user?.image;

  return (
    <>
      <TopBar title="Settings" />
      <div className="p-4 md:p-6 max-w-2xl space-y-6">
        <Card elevated>
          <h2 className="font-heading text-lg text-text-primary mb-6">
            Your Profile
          </h2>

          {/* Avatar */}
          <div className="flex items-center gap-5 mb-6 pb-6 border-b border-border">
            <div className="relative group">
              <div className="w-20 h-20 rounded-full overflow-hidden bg-surface-2 border-2 border-border flex items-center justify-center">
                {displayImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={displayImage}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-text-muted" />
                )}
              </div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
              >
                <Camera className="w-5 h-5 text-white" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
            </div>
            <div>
              <p className="text-sm font-medium text-text-primary">
                Profile Photo
              </p>
              <p className="text-xs text-text-muted mt-0.5">
                JPG, PNG or GIF. Max 2MB.
              </p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-2"
                onClick={() => fileRef.current?.click()}
              >
                <Camera className="w-3.5 h-3.5" /> Upload Photo
              </Button>
            </div>
          </div>

          {profile && (
            <div className="space-y-4">
              <Input
                label="Full Name"
                value={profile.name}
                onChange={(e) =>
                  setProfile({ ...profile, name: e.target.value })
                }
                placeholder="Your name"
              />

              <Input
                label="Email"
                value={profile.email}
                disabled
              />

              <Select
                label="Profession"
                options={PROFESSIONS}
                value={profile.profession}
                onChange={(e) =>
                  setProfile({ ...profile, profession: e.target.value })
                }
              />

              <div>
                <label className="block text-sm text-text-secondary mb-1.5">
                  Bio
                </label>
                <textarea
                  value={profile.bio}
                  onChange={(e) =>
                    setProfile({ ...profile, bio: e.target.value })
                  }
                  placeholder="Tell us about yourself..."
                  rows={3}
                  maxLength={300}
                  className="w-full bg-surface border border-border rounded-input px-3 py-2.5 text-text-primary placeholder:text-text-muted resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                />
                <p className="text-xs text-text-muted mt-1 text-right">
                  {profile.bio.length}/300
                </p>
              </div>

              <div>
                <label className="block text-sm text-text-secondary mb-1.5">
                  Plan
                </label>
                <Badge variant="primary" className="capitalize">
                  {profile.plan}
                </Badge>
              </div>

              <Button onClick={handleSave} loading={saving} fullWidth>
                Save Profile
              </Button>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
