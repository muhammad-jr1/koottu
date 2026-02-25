"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { X, Mail, Lock, LogIn, UserPlus, Github, User, Phone, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useLoader } from "@/lib/contexts/LoaderContext";

interface AuthModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
    const [isLogin, setIsLogin] = useState(true);

    // Form State
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [mobileNumber, setMobileNumber] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    // Visibility State
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const supabase = createClient();
    const { showLoader, hideLoader, setLoaderText } = useLoader();

    // Password Validation Logic
    const hasUppercase = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);
    const isLengthValid = password.length >= 8;

    const getStrengthColor = () => {
        let score = 0;
        if (hasUppercase) score++;
        if (hasNumber) score++;
        if (hasSymbol) score++;
        if (isLengthValid) score++;

        if (password.length === 0) return "bg-gray-700";
        if (score <= 1) return "bg-red-500 scale-100";
        if (score === 2) return "bg-orange-500 scale-100";
        if (score === 3) return "bg-yellow-500 scale-100";
        return "bg-green-500 scale-100 shadow-[0_0_10px_rgba(34,197,94,0.5)]";
    };

    const handleOAuth = async (provider: 'google' | 'github') => {
        try {
            setLoading(true);
            setError(null);
            const { error } = await supabase.auth.signInWithOAuth({
                provider,
                options: {
                    redirectTo: `${window.location.origin}/auth/callback`,
                },
            });
            if (error) throw error;
        } catch (err: any) {
            setError(err.message || "An error occurred during authentication.");
            hideLoader();
        } finally {
            setLoading(false);
        }
    };

    const handleEmailAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setLoading(true);
            showLoader();
            setLoaderText(isLogin ? "Signing in..." : "Creating account...");
            setError(null);

            let authError;
            if (isLogin) {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                authError = error;
            } else {
                if (password !== confirmPassword) {
                    throw new Error("Passwords do not match.");
                }
                if (!hasUppercase || !hasNumber || !hasSymbol || !isLengthValid) {
                    throw new Error("Password must be at least 8 characters long and contain at least one uppercase letter, one number, and one symbol.");
                }
                if (!username.trim() || !mobileNumber.trim()) {
                    throw new Error("Username and Mobile Number are required for sign up.");
                }

                const { error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            username: username,
                            mobile_number: mobileNumber
                        }
                    }
                });
                authError = error;
            }

            if (authError) throw authError;

            // Close on success
            hideLoader();
            onClose();
        } catch (err: any) {
            hideLoader();
            setError(err.message || "Authentication failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto pt-20 pb-10"
                >
                    <motion.div
                        initial={{ scale: 0.95, y: 20 }}
                        animate={{ scale: 1, y: 0 }}
                        exit={{ scale: 0.95, y: 20 }}
                        className="relative w-full max-w-md overflow-hidden rounded-2xl glass shadow-2xl p-8 my-auto"
                    >
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 transition-colors"
                        >
                            <X className="w-5 h-5 text-gray-400 hover:text-white" />
                        </button>

                        <div className="text-center mb-6">
                            <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                                {isLogin ? "Welcome Back" : "Join Koottu"}
                            </h2>
                            <p className="text-gray-400 mt-2 text-sm">
                                {isLogin
                                    ? "Sign in to continue connecting"
                                    : "Create an account to start your journey"}
                            </p>
                        </div>

                        {error && (
                            <div className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-200 text-sm text-center">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleEmailAuth} className="space-y-4">
                            {!isLogin && (
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-300 ml-1">Username</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <User className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            value={username}
                                            onChange={(e) => setUsername(e.target.value)}
                                            className="w-full bg-surface/50 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                            placeholder="cool_username"
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-300 ml-1">Email</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Mail className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full bg-surface/50 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                        placeholder="you@example.com"
                                    />
                                </div>
                            </div>

                            {!isLogin && (
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-300 ml-1">Mobile Number</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Phone className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type="tel"
                                            required
                                            value={mobileNumber}
                                            onChange={(e) => setMobileNumber(e.target.value)}
                                            className="w-full bg-surface/50 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                            placeholder="+1 234 567 890"
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="space-y-1">
                                <label className="text-sm font-medium text-gray-300 ml-1">Password</label>
                                <div className="relative flex items-center">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Lock className="h-5 w-5 text-gray-400" />
                                    </div>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-surface/50 border border-white/10 rounded-xl py-3 pl-10 pr-12 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                                    >
                                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>

                                {!isLogin && password.length > 0 && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="mt-2 text-xs space-y-2 overflow-hidden"
                                    >
                                        <div className="flex gap-1 h-1.5 w-full bg-gray-700/50 rounded-full overflow-hidden">
                                            <div className={`h-full transition-all duration-300 ease-out w-1/4 ${getStrengthColor()}`} />
                                            <div className={`h-full transition-all duration-300 ease-out w-1/4 ${hasUppercase && hasNumber ? getStrengthColor() : 'bg-transparent'}`} />
                                            <div className={`h-full transition-all duration-300 ease-out w-1/4 ${(hasUppercase && hasNumber && hasSymbol) ? getStrengthColor() : 'bg-transparent'}`} />
                                            <div className={`h-full transition-all duration-300 ease-out w-1/4 ${(hasUppercase && hasNumber && hasSymbol && isLengthValid) ? getStrengthColor() : 'bg-transparent'}`} />
                                        </div>
                                        <ul className="text-gray-400 grid grid-cols-2 gap-x-2 gap-y-1">
                                            <li className={`flex flex-row items-center gap-1.5 transition-colors ${isLengthValid ? 'text-green-400' : ''}`}>
                                                <div className={`w-1 h-1 rounded-full ${isLengthValid ? 'bg-green-400' : 'bg-gray-500'}`} /> 8+ characters
                                            </li>
                                            <li className={`flex flex-row items-center gap-1.5 transition-colors ${hasUppercase ? 'text-green-400' : ''}`}>
                                                <div className={`w-1 h-1 rounded-full ${hasUppercase ? 'bg-green-400' : 'bg-gray-500'}`} /> 1 uppercase
                                            </li>
                                            <li className={`flex flex-row items-center gap-1.5 transition-colors ${hasNumber ? 'text-green-400' : ''}`}>
                                                <div className={`w-1 h-1 rounded-full ${hasNumber ? 'bg-green-400' : 'bg-gray-500'}`} /> 1 number
                                            </li>
                                            <li className={`flex flex-row items-center gap-1.5 transition-colors ${hasSymbol ? 'text-green-400' : ''}`}>
                                                <div className={`w-1 h-1 rounded-full ${hasSymbol ? 'bg-green-400' : 'bg-gray-500'}`} /> 1 symbol
                                            </li>
                                        </ul>
                                    </motion.div>
                                )}
                            </div>

                            {!isLogin && (
                                <div className="space-y-1">
                                    <label className="text-sm font-medium text-gray-300 ml-1">Confirm Password</label>
                                    <div className="relative flex items-center">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Lock className="h-5 w-5 text-gray-400" />
                                        </div>
                                        <input
                                            type={showConfirmPassword ? "text" : "password"}
                                            required
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            className="w-full bg-surface/50 border border-white/10 rounded-xl py-3 pl-10 pr-12 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                                            placeholder="••••••••"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-3 p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                                        >
                                            {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {!isLogin && (
                                <div className="text-xs text-center text-gray-400 mt-2">
                                    By signing up, you agree to our <Link href="/privacy-policy" onClick={onClose} className="text-primary hover:text-primary-hover hover:underline transition-colors font-medium">Privacy Policy</Link>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full mt-4 py-3 px-4 bg-gradient-to-r from-primary to-accent hover:from-primary-hover hover:to-pink-600 text-white rounded-xl font-medium shadow-lg shadow-primary/25 transition-all active:scale-95 flex justify-center items-center gap-2"
                            >
                                {loading ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : isLogin ? (
                                    <>
                                        <LogIn className="w-5 h-5" /> Sign In
                                    </>
                                ) : (
                                    <>
                                        <UserPlus className="w-5 h-5" /> Sign Up
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="mt-6 flex items-center justify-between">
                            <div className="h-px bg-white/10 flex-1" />
                            <span className="px-4 text-xs tracking-wider text-gray-500 uppercase">
                                Or continue with
                            </span>
                            <div className="h-px bg-white/10 flex-1" />
                        </div>

                        <div className="mt-6 grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => handleOAuth('google')}
                                className="flex items-center justify-center gap-2 py-2.5 px-4 bg-white text-gray-900 rounded-xl font-medium hover:bg-gray-100 transition-colors active:scale-95"
                            >
                                <svg className="w-5 h-5" viewBox="0 0 24 24">
                                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                    <path fill="none" d="M1 1h22v22H1z" />
                                </svg>
                                Google
                            </button>

                            <button
                                type="button"
                                onClick={() => handleOAuth('github')}
                                className="flex items-center justify-center gap-2 py-2.5 px-4 bg-[#24292F] text-white rounded-xl font-medium hover:bg-[#24292F]/90 transition-colors active:scale-95 border border-white/10"
                            >
                                <Github className="w-5 h-5" />
                                GitHub
                            </button>
                        </div>

                        <div className="mt-8 text-center text-sm text-gray-400">
                            {isLogin ? "Don't have an account? " : "Already have an account? "}
                            <button
                                type="button"
                                onClick={() => {
                                    setIsLogin(!isLogin);
                                    setError(null);
                                }}
                                className="text-primary font-medium hover:text-primary-hover transition-colors"
                            >
                                {isLogin ? "Sign up now" : "Sign in here"}
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
