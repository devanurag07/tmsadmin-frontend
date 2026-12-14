"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Activity, Edit, Eye, EyeOff, Key, Building, Languages } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslations } from "next-intl";
import { useApiMessage } from "@/lib/i18n/use-api-message";
import { LanguageSwitcher } from "@/components/language-switcher";
import {
  getCurrentSalon,
  updateCurrentSalon,
  SalonData,
  UpdateSalonData,
  updateSalonLogo,
} from "@/lib/api/salon/salon_api";
import {
  changePassword,
  ChangePasswordData,
} from "@/lib/api/auth/change_password_api";

import Image from "next/image";
import { upload_logo_image } from "@/lib/api/products/upload_image";
import { ScreensaverVideoSection } from "@/components/salon/ScreensaverVideoSection";
import { PricingToggleSection } from "@/components/salon/PricingToggleSection";
import { PhoneCountrySection } from "@/components/salon/PhoneCountrySection";
import { StylistsSection } from "@/components/salon/StylistsSection";
import { HomepageCustomizationSection } from "@/components/salon/HomepageCustomizationSection";

// Types for profile data
interface ProfileData {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  avatar: string;
  salon: {
    name: string;
    address: string;
    logo_image: string;
  };
  preferences: {
    notifications: {
      email: boolean;
      sms: boolean;
      push: boolean;
    };
    privacy: {
      profileVisibility: "public" | "private";
      dataSharing: boolean;
      analytics: boolean;
    };
    display: {
      theme: "light" | "dark" | "auto";
      language: string;
      timezone: string;
    };
  };
  stats: {
    totalSessions: number;
    activeUsers: number;
    monthlyRevenue: number;
    lastLogin: string;
  };
}

// Dummy profile data
const dummyProfileData: ProfileData = {
  id: "admin-001",
  name: "Sarah Johnson",
  email: "sarah.johnson@trymystyle.com",
  phone: "+1 (555) 123-4567",
  role: "Salon Administrator",
  avatar: "/api/avatars/admin-001.jpg",
  salon: {
    name: "TryMyStyle Salon",
    address: "123 Fashion Street",
    logo_image: "",
  },
  preferences: {
    notifications: {
      email: true,
      sms: false,
      push: true,
    },
    privacy: {
      profileVisibility: "public",
      dataSharing: true,
      analytics: true,
    },
    display: {
      theme: "auto",
      language: "English",
      timezone: "America/New_York",
    },
  },
  stats: {
    totalSessions: 1247,
    activeUsers: 89,
    monthlyRevenue: 45600,
    lastLogin: new Date().toISOString(),
  },
};

const ProfilePage = () => {
  const t = useTranslations();
  const apiMessage = useApiMessage();
  const [profile, setProfile] = useState<ProfileData>(dummyProfileData);
  const [salonData, setSalonData] = useState<SalonData | null>(null);
  const [loadingSalonData, setLoadingSalonData] = useState(false);

  // Independent edit states for each section
  const [isEditingPersonal, setIsEditingPersonal] = useState(false);
  const [isEditingSalon, setIsEditingSalon] = useState(false);
  const [isEditingSecurity, setIsEditingSecurity] = useState(false);

  // Independent loading states for each section
  const [loadingPersonal, setLoadingPersonal] = useState(false);
  const [loadingSalon, setLoadingSalon] = useState(false);
  const [loadingSecurity, setLoadingSecurity] = useState(false);

  // Security form states
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // input ref
  const inputRef = useRef<HTMLInputElement>(null);
  const [salonLogoImg, setSalonLogoImg] = useState<File | null>(null);

  // Fetch salon data on component mount
  useEffect(() => {
    fetchSalonData();
  }, []);

  const fetchSalonData = async () => {
    setLoadingSalonData(true);
    try {
      const response = await getCurrentSalon();
      if (response.success && response.data) {
        setSalonData(response.data);
        // Update profile salon data with real data
        setProfile((prev) => ({
          ...prev,
          salon: {
            ...prev.salon,
            name: response.data!.name,
            address: response.data!.address,
            logo_image: response.data!.logo_image,
          },
        }));
      } else {
        console.error("Failed to fetch salon data:", response.message);
      }
    } catch (error) {
      console.error("Failed to fetch salon data:", error);
    } finally {
      setLoadingSalonData(false);
    }
  };

  // Personal information save handler
  const handleSavePersonal = async () => {
    setLoadingPersonal(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsEditingPersonal(false);
    setLoadingPersonal(false);
  };

  // Salon information save handler
  const handleSaveSalon = async () => {
    setLoadingSalon(true);
    try {
      const updateData: UpdateSalonData = {
        name: profile.salon.name,
        address: profile.salon.address,
      };

      const response = await updateCurrentSalon(updateData);
      if (response.success && response.data) {
        setSalonData(response.data);
        // Update profile salon data with updated data
        setProfile((prev) => ({
          ...prev,
          salon: {
            ...prev.salon,
            name: response.data!.name,
            address: response.data!.address,
          },
        }));
        setIsEditingSalon(false);
        // Show success message
        alert(t("toasts.salonInformationUpdatedSuccessfully"));
      } else {
        console.error("Failed to update salon:", response.message);
        alert(t("toasts.updateSalonFailed", { message: apiMessage(response.message) }));
      }
    } catch (error) {
      console.error("Failed to update salon data:", error);
      alert(t("toasts.failedToUpdateSalonDataPlease"));
    } finally {
      setLoadingSalon(false);
    }
  };

  // Security password change handler
  const handlePasswordChange = async () => {
    if (newPassword !== confirmPassword) {
      alert(t("toasts.passwordsDoNotMatch"));
      return;
    }

    if (!password || !newPassword || !confirmPassword) {
      alert(t("toasts.pleaseFillInAllPasswordFields"));
      return;
    }

    // Basic password validation
    if (newPassword.length < 6) {
      alert(t("toasts.newPasswordMustBeAtLeast"));
      return;
    }

    setLoadingSecurity(true);
    try {
      const passwordData: ChangePasswordData = {
        current_password: password,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      };

      const response = await changePassword(passwordData);
      if (response.success) {
        // Clear form fields
        setPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setIsEditingSecurity(false);
        alert(t("toasts.passwordChangedSuccessfully"));
      } else {
        alert(t("toasts.changePasswordFailed", { message: apiMessage(response.message) }));
      }
    } catch (error) {
      console.error("Failed to change password:", error);
      alert(t("toasts.failedToChangePasswordPleaseTry"));
    } finally {
      setLoadingSecurity(false);
    }
  };

  const handleInputImage = () => {
    inputRef.current?.click();
  };

  const updateImage = async () => {
    console.log("updating image");
    console.log(salonLogoImg);
    if (salonLogoImg != null) {
      const response = await upload_logo_image(salonLogoImg);
      const image_url = response.data;
      if (image_url != null) {
        const response = await updateSalonLogo(encodeURI(image_url));
        console.log(response);
        if (response.status == 200) {
          console.log("update success");
        }
      }
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {t("profile.title")}
        </h1>
        <p className="text-muted-foreground">{t("profile.subtitle")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Languages className="h-5 w-5" />
            <span>{t("profile.language")}</span>
          </CardTitle>
          <CardDescription>{t("profile.languageDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <LanguageSwitcher className="w-full sm:w-[240px]" />
        </CardContent>
      </Card>

      <div className="image-section rounded-2xl border bg-white p-4 shadow-md sm:p-6">
        <div className="img flex flex-col items-center gap-8 md:flex-row md:items-center md:justify-between md:gap-10">
          {/* Current Logo */}
          <div className="flex flex-col items-center">
            <span className="font-semibold mb-2 text-gray-500">{t("profile.current")}</span>
            <div className="w-[100px] h-[100px] bg-black border border-gray-300 flex items-center justify-center rounded shadow-inner overflow-hidden">
              {profile.salon.logo_image != null &&
              profile.salon.logo_image !== "" ? (
                <Image
                  width={100}
                  height={100}
                  alt={t("profile.currentSalonLogo")}
                  className="object-contain w-full h-full"
                  src={profile.salon.logo_image}
                />
              ) : (
                <span className="text-xs text-gray-400">{t("profile.noLogo")}</span>
              )}
            </div>
          </div>
          {/* Arrow or Preview Switch */}
          <div className="flex flex-col items-center md:mx-2">
            <span className="material-symbols-outlined rotate-90 text-3xl text-gray-400 select-none md:rotate-0">
              &#8594;
            </span>
            <span className="sr-only">{t("profile.to")}</span>
          </div>
          {/* New Preview Logo */}
          <div className="flex flex-col items-center">
            <span className="font-semibold mb-2 text-gray-500">{t("profile.preview")}</span>
            <div className="w-[100px] h-[100px] bg-black border border-gray-300 flex items-center justify-center rounded shadow-inner overflow-hidden">
              {salonLogoImg ? (
                <Image
                  width={100}
                  height={100}
                  alt={t("profile.previewNewSalonLogo")}
                  className="object-contain w-full h-full"
                  src={URL.createObjectURL(salonLogoImg)}
                />
              ) : (
                <span className="text-xs text-gray-400">{t("profile.noChange")}</span>
              )}
            </div>
          </div>
          <input
            type="file"
            ref={inputRef}
            className="hidden"
            onChange={(e) => {
              if (e.target.files) {
                setSalonLogoImg(e.target.files[0]);
              }
            }}
          />
          <div className="button flex w-full max-w-xs flex-col gap-3 md:w-auto md:max-w-none md:justify-between">
            <Button
              onClick={() => {
                handleInputImage();
              }}
            >
              {t("profile.chooseImage")}
            </Button>

            <Button
              onClick={() => {
                updateImage();
              }}
            >
              {t("profile.saveImage")}
            </Button>
          </div>
        </div>
      </div>

      <ScreensaverVideoSection
        value={salonData?.screensaver_video || ""}
        onChange={(url) =>
          setSalonData((prev) =>
            prev ? { ...prev, screensaver_video: url } : prev
          )
        }
        disabled={loadingSalonData}
      />

      <PricingToggleSection
        value={salonData?.show_pricing !== false}
        onChange={(enabled) =>
          setSalonData((prev) =>
            prev ? { ...prev, show_pricing: enabled } : prev
          )
        }
        disabled={loadingSalonData || !salonData}
      />

      <PhoneCountrySection
        value={salonData?.phone_country ?? ""}
        effective={salonData?.effective_phone_country}
        onChange={(saved) =>
          setSalonData((prev) =>
            prev
              ? { ...prev, phone_country: saved.phone_country, effective_phone_country: saved.effective_phone_country }
              : prev
          )
        }
        disabled={loadingSalonData || !salonData}
      />

      <StylistsSection
        value={salonData?.show_hairstylists === true}
        onChange={(enabled) =>
          setSalonData((prev) =>
            prev ? { ...prev, show_hairstylists: enabled } : prev
          )
        }
        disabled={loadingSalonData || !salonData}
      />

      <HomepageCustomizationSection
        welcomeText={salonData?.homepage_welcome_text || ""}
        doodleImage={salonData?.homepage_doodle_image || ""}
        primaryColor={salonData?.theme_primary_color || ""}
        bgColor={salonData?.theme_bg_color || ""}
        accentColor={salonData?.theme_accent_color || ""}
        onChange={(fields) =>
          setSalonData((prev) =>
            prev ? { ...prev, ...fields } : prev
          )
        }
        disabled={loadingSalonData || !salonData}
      />

      <div className="space-y-6">
        {/* Profile Information Section */}
        {/* Salon Information Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center space-x-2">
                  <Building className="h-5 w-5" />
                  <span>{t("profile.salonInfo")}</span>
                  {loadingSalonData && (
                    <Badge variant="secondary" className="ml-2">
                      {t("common.loading")}
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>{t("profile.salonInfoDesc")}</CardDescription>
              </div>
              <div className="flex space-x-2">
                <Button
                  onClick={fetchSalonData}
                  variant="outline"
                  size="sm"
                  disabled={loadingSalonData}
                >
                  <Activity className="h-4 w-4 mr-2" />
                  {t("common.refresh")}
                </Button>
                <Button
                  onClick={() => setIsEditingSalon(!isEditingSalon)}
                  className="flex items-center space-x-2"
                  variant={isEditingSalon ? "outline" : "default"}
                  disabled={loadingSalonData}
                >
                  <Edit className="h-4 w-4" />
                  <span>{isEditingSalon ? t("common.cancel") : t("common.edit")}</span>
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="salon-name">{t("profile.salonName")}</Label>
                <Input
                  id="salon-name"
                  value={profile.salon.name}
                  onChange={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      salon: { ...prev.salon, name: e.target.value },
                    }))
                  }
                  disabled={!isEditingSalon}
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="salon-address">{t("profile.address")}</Label>
                <Input
                  id="salon-address"
                  value={profile.salon.address}
                  onChange={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      salon: { ...prev.salon, address: e.target.value },
                    }))
                  }
                  disabled={!isEditingSalon}
                />
              </div>

              {/* Salon Code (Read-only) */}
              <div className="space-y-2">
                <Label htmlFor="salon-code">{t("profile.salonCode")}</Label>
                <Input
                  id="salon-code"
                  value={salonData?.code || ""}
                  disabled
                  className="bg-muted"
                />
              </div>

              {/* Salon Status */}
              <div className="space-y-2">
                <Label htmlFor="salon-status">{t("profile.status")}</Label>
                <div className="flex items-center space-x-2">
                  <Badge
                    variant={salonData?.is_active ? "default" : "secondary"}
                  >
                    {salonData?.is_active ? t("common.active") : t("common.inactive")}
                  </Badge>
                </div>
              </div>
            </div>

            {isEditingSalon && (
              <div className="flex justify-end space-x-4 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setIsEditingSalon(false)}
                >
                  {t("common.cancel")}
                </Button>
                <Button onClick={handleSaveSalon} disabled={loadingSalon}>
                  {loadingSalon ? t("common.saving") : t("common.saveChanges")}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Security Settings Section */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center space-x-2">
                  <Key className="h-5 w-5" />
                  <span>{t("profile.security")}</span>
                </CardTitle>
                <CardDescription>{t("profile.securityDesc")}</CardDescription>
              </div>
              <Button
                onClick={() => setIsEditingSecurity(!isEditingSecurity)}
                className="flex items-center space-x-2"
                variant={isEditingSecurity ? "outline" : "default"}
              >
                <Edit className="h-4 w-4" />
                <span>{isEditingSecurity ? t("common.cancel") : t("common.edit")}</span>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="current-password">{t("profile.currentPassword")}</Label>
              <div className="relative">
                <Input
                  id="current-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("profile.enterCurrentPassword")}
                  disabled={!isEditingSecurity}
                />
                {isEditingSecurity && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-password">{t("profile.newPassword")}</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t("profile.enterNewPasswordMinimum6Characters")}
                disabled={!isEditingSecurity}
              />
              {isEditingSecurity && newPassword && (
                <div className="text-xs text-muted-foreground">
                  {newPassword.length < 6 ? (
                    <span className="text-red-500">
                      {t("profile.passwordMustBeAtLeast6")}
                    </span>
                  ) : (
                    <span className="text-green-500">
                      {t("profile.passwordMeetsMinimumRequirements")}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">{t("profile.confirmPassword")}</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t("profile.confirmNewPassword")}
                disabled={!isEditingSecurity}
              />
            </div>

            {isEditingSecurity && (
              <div className="flex justify-end space-x-4 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsEditingSecurity(false);
                    setPassword("");
                    setNewPassword("");
                    setConfirmPassword("");
                  }}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  onClick={handlePasswordChange}
                  disabled={
                    loadingSecurity ||
                    !password ||
                    !newPassword ||
                    !confirmPassword ||
                    newPassword.length < 6
                  }
                >
                  {loadingSecurity ? t("profile.changingPassword") : t("profile.changePassword")}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProfilePage;
