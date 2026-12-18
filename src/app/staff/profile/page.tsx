'use client';

import React, { useEffect, useState } from 'react';
import { User, Mail, Phone, Building2, MapPin, Calendar, Clock, Shield, Save, CheckCircle2, AlertTriangle, Lock } from 'lucide-react';
import { UserProfile } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MediaPreview } from '@/components/media/media-preview';
import { MediaUpload } from '@/components/media/media-upload';
import { StaffNotificationSettingsCard } from '@/components/notifications/StaffNotificationSettingsCard';

export default function StaffProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [phone, setPhone] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarMediaId, setAvatarMediaId] = useState('');
  const [avatarObjectKey, setAvatarObjectKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/staff/profile')
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          setPhone(data.user.phone || '');
          setEmergencyContact(data.user.emergencyContact || '');
          setBio(data.user.bio || '');
          setAvatarUrl(data.user.avatarUrl || '');
          setAvatarMediaId(data.user.avatarMediaId || '');
          setAvatarObjectKey(data.user.avatarObjectKey || '');
        }
      })
      .catch((err) => console.error(err));
  }, []);

  const handleUpdatePermittedProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/staff/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          emergencyContact,
          bio,
          ...(avatarUrl ? { avatarUrl } : {}),
          ...(avatarMediaId ? { avatarMediaId } : {}),
          ...(avatarObjectKey ? { avatarObjectKey } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update profile information.');
      }

      setUser(data.user);
      setSuccessMsg('Profile contact information updated successfully.');
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error updating profile.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return <div className="p-8 text-center text-xs text-muted-foreground">Loading user profile...</div>;
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2 tracking-tight">
          <User className="h-5 w-5 text-primary shrink-0" /> My Employee Profile
        </h1>
        <p className="text-xs text-muted-foreground font-medium mt-0.5">
          Verified Agricart FPC staff account credentials and department assignments.
        </p>
      </div>

      {successMsg && (
        <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-xl text-xs font-semibold text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-destructive/10 border border-destructive/20 rounded-xl text-xs font-semibold text-destructive flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Header Profile Card */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-row items-center gap-4">
            <MediaPreview
              src={avatarUrl || user.avatarUrl}
              alt={user.fullName}
              fallbackText={user.fullName}
              variant="avatar"
              shape="circle"
              className="h-16 w-16 bg-primary text-primary-foreground font-bold text-xl"
            />
            <div className="min-w-0">
              <CardTitle className="text-lg font-bold text-foreground truncate">{user.fullName}</CardTitle>
              <CardDescription className="text-xs text-primary font-semibold">
                {user.designation} • {user.employeeId}
              </CardDescription>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <Badge variant="default" className="text-[10px]">
                  ACCOUNT {user.accountStatus.toUpperCase()}
                </Badge>
                <Badge variant="outline" className="text-[10px] uppercase font-bold">
                  ROLE: {user.role}
                </Badge>
              </div>
            </div>
          </div>

          <MediaUpload
            entityType="user"
            entityId={user.uid}
            isPublic={true}
            setAsPrimary={true}
            compact={true}
            label="Update Profile Photo"
            description="Upload portrait image (PNG, JPEG, WebP) to Cloudflare R2"
            currentUrl={avatarUrl || user.avatarUrl}
            onUploadSingle={(item) => {
              setAvatarUrl(item.url);
              setAvatarMediaId(item.id);
              setAvatarObjectKey(item.objectKey);
              setUser((prev) =>
                prev
                  ? {
                      ...prev,
                      avatarUrl: item.url,
                      avatarMediaId: item.id,
                      avatarObjectKey: item.objectKey,
                    }
                  : prev
              );
              setSuccessMsg('Profile photo uploaded and synced.');
              setTimeout(() => setSuccessMsg(null), 3500);
            }}
            onError={(msg) => setErrorMsg(msg)}
          />
        </CardHeader>
      </Card>

      {/* Editable Permitted Profile Fields Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold text-foreground">Contact Information (Editable)</CardTitle>
          <CardDescription>You can update your personal contact and biographical details</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdatePermittedProfile} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-foreground block mb-1">Mobile Phone Number</label>
                <Input
                  type="tel"
                  inputMode="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Emergency Contact Number</label>
                <Input
                  type="tel"
                  inputMode="tel"
                  placeholder="+91 98765 00000"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-foreground block mb-1">Personal Bio & Notes</label>
              <textarea
                rows={3}
                placeholder="Optional notes or cluster details..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg border border-input bg-background p-3 text-xs text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving} className="w-full sm:w-auto h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                <Save className="h-4 w-4 mr-1.5" /> {saving ? 'Saving...' : 'Update Contact Information'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Daily Report Push Notification Preferences */}
      <StaffNotificationSettingsCard />

      {/* Protected Administrative Profile Fields */}
      <Card className="bg-muted/30">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-muted-foreground" /> Administrative & Operational Assignments
            </CardTitle>
            <Badge variant="secondary" className="text-[10px] font-semibold shrink-0">
              Admin Protected
            </Badge>
          </div>
          <CardDescription>
            These official assignments are managed directly by your system administrator.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs divide-y divide-border">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <span className="text-muted-foreground font-medium block">Official Email Address</span>
              <span className="font-bold text-foreground break-all">{user.email}</span>
            </div>
            <div>
              <span className="text-muted-foreground font-medium block">Employee Identification</span>
              <span className="font-bold text-foreground font-mono">{user.employeeId}</span>
            </div>
            <div>
              <span className="text-muted-foreground font-medium block">Department Assignment</span>
              <span className="font-bold text-foreground">{user.departmentName || 'Field Operations'}</span>
            </div>
            <div>
              <span className="text-muted-foreground font-medium block">Assigned Center / Hub</span>
              <span className="font-bold text-foreground">{user.assignedCenterNames?.[0] || 'Nashik Center'}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
            <div>
              <span className="text-muted-foreground font-medium block">Reporting Manager</span>
              <span className="font-bold text-foreground">{user.reportingManagerName || 'Operations Head'}</span>
            </div>
            <div>
              <span className="text-muted-foreground font-medium block">Daily Reporting Deadline</span>
              <span className="font-bold text-primary">07:00 PM Daily (Asia/Kolkata)</span>
            </div>
            <div>
              <span className="text-muted-foreground font-medium block">Account Status</span>
              <span className="font-bold text-foreground capitalize">{user.accountStatus}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
