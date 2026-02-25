"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { Loader2, Camera, AlertCircle, CheckCircle2, Save, ArrowLeft, Phone, Lock, User, Mail, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ProfileDashboard() {
    const supabase = createClient();
    const router = useRouter();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState<string | null>(null);
    const [profileEmail, setProfileEmail] = useState("");

    // Avatar state
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

    // Username state
    const [username, setUsername] = useState("");
    const [lastUsernameChange, setLastUsernameChange] = useState<string | null>(null);
    const [isUpdatingUsername, setIsUpdatingUsername] = useState(false);
    const [usernameMsg, setUsernameMsg] = useState({ text: "", isError: false });

    // Display Name state
    const [name, setName] = useState("");
    const [lastNameChange, setLastNameChange] = useState<string | null>(null);
    const [isUpdatingName, setIsUpdatingName] = useState(false);
    const [nameMsg, setNameMsg] = useState({ text: "", isError: false });

    // Password State (OTP flow)
    const [newPassword, setNewPassword] = useState("");
    const [passwordOtp, setPasswordOtp] = useState("");
    const [isPasswordOtpSent, setIsPasswordOtpSent] = useState(false);
    const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
    const [passwordMsg, setPasswordMsg] = useState({ text: "", isError: false });

    // Mobile Number State
    const [mobileNumber, setMobileNumber] = useState("");
    const [isUpdatingMobile, setIsUpdatingMobile] = useState(false);
    const [mobileMsg, setMobileMsg] = useState({ text: "", isError: false });

    useEffect(() => {
        fetchProfileData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchProfileData = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            router.push("/");
            return;
        }

        setUserId(user.id);
        setProfileEmail(user.email || "No email available");

        let profileData: any = null;

        const { data, error } = await supabase
            .from("profiles")
            .select("username, name, mobile_number, avatar_url, last_username_change, last_name_change")
            .eq("id", user.id)
            .single();

        if (error) {
            console.error("Profile fetch error:", error);
            if (error.code === '42703' || error.message.includes("name")) {
                alert("Database Warning: The 'Display Name' columns are missing. Please run `add_name_to_profiles.sql` in Supabase.\nFalling back to old profile schema.");
                // Fallback fetch
                const fallback = await supabase
                    .from("profiles")
                    .select("username, mobile_number, avatar_url, last_username_change")
                    .eq("id", user.id)
                    .single();
                profileData = fallback.data;
            }
        } else {
            profileData = data;
        }

        if (profileData) {
            setUsername(profileData.username || "");
            setName(profileData.name || "");
            setMobileNumber(profileData.mobile_number || "");
            setAvatarUrl(profileData.avatar_url);
            setLastUsernameChange(profileData.last_username_change);
            setLastNameChange(profileData.last_name_change || null);
        }

        setLoading(false);
    };

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0 || !userId) return;
        const file = e.target.files[0];
        if (!file.type.startsWith("image/")) {
            alert("Please upload an image file.");
            return;
        }

        setIsUploadingAvatar(true);
        const fileExt = file.name.split('.').pop();
        const filePath = `${userId}_${Date.now()}.${fileExt}`;

        try {
            // Upload to storage
            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            // Update profiles table
            const { error: updateError } = await supabase
                .from('profiles')
                .update({ avatar_url: publicUrl })
                .eq('id', userId);

            if (updateError) throw updateError;
            setAvatarUrl(publicUrl);
        } catch (error: any) {
            alert(error.message || "Failed to upload avatar.");
        } finally {
            setIsUploadingAvatar(false);
        }
    };

    const isUsernameLocked = () => {
        if (!lastUsernameChange) return false;
        const lastChangeDate = new Date(lastUsernameChange);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        return lastChangeDate > thirtyDaysAgo;
    };

    const handleUpdateUsername = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userId) return;

        if (isUsernameLocked()) {
            setUsernameMsg({ text: "You can only change your username once every 30 days.", isError: true });
            return;
        }

        setIsUpdatingUsername(true);
        setUsernameMsg({ text: "", isError: false });

        try {
            // Try to update DB. This will fail if username is taken (unique constraint)
            const { error } = await supabase
                .from("profiles")
                .update({
                    username,
                    last_username_change: new Date().toISOString()
                })
                .eq("id", userId);

            if (error) {
                if (error.code === '23505') throw new Error("Username is already taken.");
                throw error;
            }

            setUsernameMsg({ text: "Username updated successfully!", isError: false });
            fetchProfileData(); // Refresh lock status
        } catch (error: any) {
            setUsernameMsg({ text: error.message || "Failed to update username.", isError: true });
        } finally {
            setIsUpdatingUsername(false);
        }
    };

    const isNameLocked = () => {
        if (!lastNameChange) return false;
        const lastChangeDate = new Date(lastNameChange);
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return lastChangeDate > sevenDaysAgo;
    };

    const handleUpdateName = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!userId) return;

        if (isNameLocked()) {
            setNameMsg({ text: "You can only change your display name once every 7 days.", isError: true });
            return;
        }

        setIsUpdatingName(true);
        setNameMsg({ text: "", isError: false });

        try {
            const { error } = await supabase
                .from("profiles")
                .update({
                    name,
                    last_name_change: new Date().toISOString()
                })
                .eq("id", userId);

            if (error) throw error;

            setNameMsg({ text: "Display name updated successfully!", isError: false });
            fetchProfileData(); // Refresh lock status
        } catch (error: any) {
            setNameMsg({ text: error.message || "Failed to update display name.", isError: true });
        } finally {
            setIsUpdatingName(false);
        }
    };

    const handleSendPasswordOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsUpdatingPassword(true);
        setPasswordMsg({ text: "", isError: false });
        // NOTE: Supabase sends a password reset OTP securely before allowing password change
        const { error } = await supabase.auth.resetPasswordForEmail(profileEmail);

        if (error) {
            setPasswordMsg({ text: error.message, isError: true });
        } else {
            setIsPasswordOtpSent(true);
            setPasswordMsg({ text: "An OTP was sent to your email. Enter it below with your new password.", isError: false });
        }
        setIsUpdatingPassword(false);
    };

    const handleUpdatePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsUpdatingPassword(true);
        setPasswordMsg({ text: "", isError: false });

        try {
            // Verify the OTP the user typed to establish a new session
            const { error: otpError } = await supabase.auth.verifyOtp({
                email: profileEmail,
                token: passwordOtp,
                type: 'recovery'
            });

            if (otpError) throw otpError;

            // Now actually change the password
            const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
            if (updateError) throw updateError;

            setPasswordMsg({ text: "Password updated successfully!", isError: false });
            setIsPasswordOtpSent(false);
            setNewPassword("");
            setPasswordOtp("");
        } catch (error: any) {
            setPasswordMsg({ text: error.message, isError: true });
        } finally {
            setIsUpdatingPassword(false);
        }
    };

    const handleUpdateMobile = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsUpdatingMobile(true);
        setMobileMsg({ text: "", isError: false });

        try {
            // Bypass OTP for now: just update the public profile table directly
            const { error } = await supabase.from('profiles').update({ mobile_number: mobileNumber }).eq('id', userId);

            if (error) throw error;

            setMobileMsg({ text: "Mobile number updated successfully!", isError: false });
        } catch (error: any) {
            setMobileMsg({ text: error.message, isError: true });
        } finally {
            setIsUpdatingMobile(false);
        }
    };


    if (loading) {
        return (
            <div className="flex items-center justify-center p-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="glass rounded-3xl overflow-hidden shadow-2xl border border-white/10 p-6 md:p-10">
            <header className="flex items-center gap-4 mb-8">
                <Link href="/dashboard" className="p-2 rounded-full hover:bg-white/10 transition-colors">
                    <ArrowLeft className="w-6 h-6 text-gray-300 hover:text-white" />
                </Link>
                <div>
                    <h1 className="text-3xl font-bold">Profile Settings</h1>
                    <p className="text-gray-400">Manage your account details and security</p>
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-[250px_1fr] gap-10">
                {/* Left Column: Avatar */}
                <div className="flex flex-col items-center border-b md:border-b-0 md:border-r border-white/10 pb-8 md:pb-0 md:pr-8">
                    <div className="relative group mb-4">
                        <div className="w-40 h-40 rounded-full border-4 border-primary/20 overflow-hidden bg-surface flex items-center justify-center relative">
                            {avatarUrl ? (
                                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                                <User className="w-16 h-16 text-gray-500" />
                            )}
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                                {isUploadingAvatar ? <Loader2 className="w-8 h-8 text-white animate-spin" /> : <Camera className="w-8 h-8 text-white" />}
                            </div>
                        </div>
                        <input type="file" ref={fileInputRef} onChange={handleAvatarUpload} accept="image/*" className="hidden" />
                    </div>
                    <p className="text-sm text-gray-400 text-center">Click the image to upload a new profile picture.</p>
                </div>

                {/* Right Column: Forms */}
                <div className="space-y-10">

                    {/* Basic Info */}
                    <section className="space-y-4">
                        <h2 className="text-xl font-semibold flex items-center gap-2 border-b border-white/5 pb-2"><User className="w-5 h-5 text-primary" /> Basic Information</h2>

                        <div>
                            <label className="text-sm font-medium text-gray-300 block mb-1">Email <span className="text-gray-500 text-xs">(Cannot be changed)</span></label>
                            <div className="flex relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500"><Mail className="w-4 h-4" /></div>
                                <input type="email" value={profileEmail} disabled className="w-full bg-black/30 border border-white/5 rounded-xl py-3 pl-10 pr-4 text-gray-400 cursor-not-allowed" />
                            </div>
                        </div>

                        {/* Display Name Update */}
                        <form onSubmit={handleUpdateName}>
                            <label className="text-sm font-medium text-gray-300 block mb-1">Display Name <span className="text-gray-500 text-xs">(Shown to others)</span></label>
                            <div className="flex flex-col sm:flex-row gap-3">
                                <input
                                    type="text"
                                    placeholder="Your full name or nickname"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    disabled={isNameLocked() || isUpdatingName}
                                    className="flex-1 bg-surface border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
                                />
                                <button type="submit" disabled={isNameLocked() || isUpdatingName || !name} className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors">
                                    {isUpdatingName ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
                                </button>
                            </div>
                            {isNameLocked() && (
                                <p className="text-xs text-orange-400 mt-2 flex items-center gap-1"><ShieldAlert className="w-3 h-3" /> Locked: You can only change your display name once every 7 days.</p>
                            )}
                            {nameMsg.text && (
                                <p className={`text-sm mt-2 flex items-center gap-1 ${nameMsg.isError ? "text-red-400" : "text-green-400"}`}>
                                    {nameMsg.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />} {nameMsg.text}
                                </p>
                            )}
                        </form>

                        <form onSubmit={handleUpdateUsername}>
                            <label className="text-sm font-medium text-gray-300 block mb-1">Username</label>
                            <div className="flex flex-col sm:flex-row gap-3">
                                <input
                                    type="text"
                                    value={username}
                                    onChange={e => setUsername(e.target.value)}
                                    disabled={isUsernameLocked() || isUpdatingUsername}
                                    className="flex-1 bg-surface border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
                                />
                                <button type="submit" disabled={isUsernameLocked() || isUpdatingUsername || !username} className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors">
                                    {isUpdatingUsername ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
                                </button>
                            </div>
                            {isUsernameLocked() && (
                                <p className="text-xs text-orange-400 mt-2 flex items-center gap-1"><ShieldAlert className="w-3 h-3" /> Locked: You can only change your username once every 30 days.</p>
                            )}
                            {usernameMsg.text && (
                                <p className={`text-sm mt-2 flex items-center gap-1 ${usernameMsg.isError ? "text-red-400" : "text-green-400"}`}>
                                    {usernameMsg.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />} {usernameMsg.text}
                                </p>
                            )}
                        </form>
                    </section>


                    {/* Mobile Number Update */}
                    <section className="space-y-4">
                        <h2 className="text-xl font-semibold flex items-center gap-2 border-b border-white/5 pb-2"><Phone className="w-5 h-5 text-primary" /> Mobile Number</h2>

                        <form onSubmit={handleUpdateMobile}>
                            <div className="flex flex-col sm:flex-row gap-3">
                                <input
                                    type="tel"
                                    placeholder="+1234567890"
                                    value={mobileNumber}
                                    onChange={e => setMobileNumber(e.target.value)}
                                    disabled={isUpdatingMobile}
                                    className="flex-1 bg-surface border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
                                />
                                <button type="submit" disabled={isUpdatingMobile || !mobileNumber} className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors whitespace-nowrap">
                                    {isUpdatingMobile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Mobile
                                </button>
                            </div>

                            {mobileMsg.text && (
                                <p className={`text-sm mt-2 flex items-center gap-1 ${mobileMsg.isError ? "text-red-400" : "text-green-400"}`}>
                                    {mobileMsg.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />} {mobileMsg.text}
                                </p>
                            )}
                        </form>
                    </section>


                    {/* Password Update */}
                    <section className="space-y-4">
                        <h2 className="text-xl font-semibold flex items-center gap-2 border-b border-white/5 pb-2"><Lock className="w-5 h-5 text-primary" /> Update Password</h2>

                        <form onSubmit={isPasswordOtpSent ? handleUpdatePassword : handleSendPasswordOtp}>
                            {!isPasswordOtpSent ? (
                                <div className="flex flex-col sm:flex-row items-center gap-4">
                                    <p className="text-sm text-gray-400 flex-1">For security, you must verify your identity via email OTP before setting a new password.</p>
                                    <button type="submit" disabled={isUpdatingPassword} className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50 transition-colors whitespace-nowrap">
                                        {isUpdatingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send Email OTP"}
                                    </button>
                                </div>
                            ) : (
                                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-3">
                                    <div>
                                        <div className="flex justify-between items-center mb-1">
                                            <label className="text-sm font-medium text-gray-300 block">Email Verification Code</label>
                                            <button type="button" onClick={handleSendPasswordOtp} disabled={isUpdatingPassword} className="text-xs text-primary hover:text-primary-hover font-medium transition-colors">Resend Code</button>
                                        </div>
                                        <input type="text" placeholder="6-digit code from email" value={passwordOtp} onChange={e => setPasswordOtp(e.target.value)} required className="w-full bg-surface border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-gray-300 block mb-1">New Password</label>
                                        <input type="password" placeholder="Min 6 characters" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={6} className="w-full bg-surface border border-white/10 rounded-xl py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
                                    </div>
                                    <button type="submit" disabled={!passwordOtp || !newPassword || isUpdatingPassword} className="w-full py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium flex items-center justify-center gap-2 transition-colors">
                                        {isUpdatingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm New Password"}
                                    </button>
                                </motion.div>
                            )}

                            {passwordMsg.text && (
                                <p className={`text-sm mt-3 flex items-center gap-1 ${passwordMsg.isError ? "text-red-400" : "text-green-400"}`}>
                                    {passwordMsg.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />} {passwordMsg.text}
                                </p>
                            )}
                        </form>
                    </section>

                </div>
            </div>
        </div>
    );
}
