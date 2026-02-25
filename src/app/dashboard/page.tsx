"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, TrendingUp, Users, Video, ArrowLeft, PlaySquare, LogOut, Settings, Search } from "lucide-react";
import Link from "next/link";
import UserSearchModal from "@/components/UserSearchModal";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useLoader } from "@/lib/contexts/LoaderContext";

interface VideoStat {
    id: string;
    caption: string;
    views_count: number;
    likes_count: number;
    created_at: string;
}

export default function Dashboard() {
    const [stats, setStats] = useState({
        totalViews: 0,
        totalLikes: 0,
        followers: 0, // Mock for now as followers system isn't in DB schema yet
        videosCount: 0,
        engagementRate: 0,
    });
    const [recentPerformance, setRecentPerformance] = useState<VideoStat[]>([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

    const supabase = createClient();
    const router = useRouter();
    const { showLoader, hideLoader, setLoaderText } = useLoader();

    useEffect(() => {
        const fetchDashboardData = async () => {
            showLoader();
            setLoaderText("Loading Dashboard...");
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                router.push("/");
                return;
            }

            const { data: videos, error } = await supabase
                .from("videos")
                .select("id, caption, views_count, likes_count, created_at")
                .eq("owner_id", user.id)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Error fetching videos:", error);
                setFetchError(error.message || "Failed to fetch dashboard data. Please check your database connection.");
                setLoading(false);
                return;
            }

            if (videos) {
                const totalViews = videos.reduce((sum, v) => sum + (v.views_count || 0), 0);
                const totalLikes = videos.reduce((sum, v) => sum + (v.likes_count || 0), 0);
                const videosCount = videos.length;
                const engagementRate = totalViews > 0 ? ((totalLikes / totalViews) * 100).toFixed(1) : 0;

                const { count: followersCount } = await supabase
                    .from("user_follows")
                    .select("*", { count: 'exact', head: true })
                    .eq("following_id", user.id);

                setStats({
                    totalViews,
                    totalLikes,
                    followers: followersCount || 0,
                    videosCount,
                    engagementRate: Number(engagementRate),
                });

                setRecentPerformance(videos.slice(0, 5));
            }

            setLoading(false);
            hideLoader();
        };

        fetchDashboardData();
    }, [supabase, router]);

    const handleLogout = async () => {
        showLoader();
        setLoaderText("Logging out...");
        await supabase.auth.signOut();
        hideLoader();
        router.push("/");
    };

    if (fetchError) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
                <div className="w-16 h-16 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mb-4">
                    <span className="text-2xl font-bold">!</span>
                </div>
                <h2 className="text-2xl font-bold mb-2">Database Not Found!</h2>
                <div className="p-4 mt-6 bg-white/5 border border-white/10 rounded-xl text-sm text-left max-w-lg">
                    <p className="text-primary font-medium mb-2">Action Required:</p>
                    <p className="text-gray-400 mb-2">You have connected to a real Supabase project, but you have not created the necessary database tables yet.</p>
                    <p className="text-gray-400">Please go to your Supabase SQL Editor and run the queries inside the <code className="bg-black/30 px-1 py-0.5 rounded text-white">supabase_schema.sql</code> file found in your project folder.</p>
                </div>
                <Link href="/" className="mt-8 px-6 py-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors">
                    Return Home
                </Link>
            </div>
        );
    }

    // We don't render the local fallback loader anymore if the dashboard successfully loads
    // as the GlobalLoader takes over the screen.

    return (
        <div className="min-h-screen bg-background relative overflow-hidden">
            {/* Background Ambience */}
            <div className="absolute top-0 right-0 w-[50%] h-[50%] bg-primary/10 blur-[150px] rounded-full mix-blend-screen pointer-events-none" />

            <div className="max-w-6xl mx-auto p-6 lg:p-10 relative z-10">
                <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-10">
                    <div className="flex items-center gap-4">
                        <Link href="/" className="p-2 rounded-full hover:bg-white/10 transition-colors">
                            <ArrowLeft className="w-6 h-6 text-gray-300 hover:text-white" />
                        </Link>
                        <h1 className="text-3xl font-bold">Creator Dashboard</h1>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <button onClick={() => setIsSearchModalOpen(true)} className="w-10 h-10 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 flex items-center justify-center transition-colors">
                            <Search className="w-5 h-5 text-gray-300" />
                        </button>
                        <Link href="/profile" className="px-5 py-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors flex items-center gap-2 text-sm font-medium">
                            <Settings className="w-4 h-4" /> Edit Profile
                        </Link>
                        <Link href="/shorts" className="px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-white transition-colors flex items-center gap-2 text-sm font-medium">
                            <PlaySquare className="w-4 h-4" /> Go to Shorts
                        </Link>
                        <button onClick={handleLogout} className="px-5 py-2 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 hover:text-red-400 transition-colors flex items-center gap-2 text-sm font-medium">
                            <LogOut className="w-4 h-4" /> Log Out
                        </button>
                    </div>
                </header>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                        className="glass rounded-3xl p-6 border-t border-t-white/20"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-400">
                                <BarChart3 className="w-5 h-5" />
                            </div>
                        </div>
                        <p className="text-gray-400 text-sm font-medium mb-1">Total Views</p>
                        <h3 className="text-3xl font-bold">{stats.totalViews.toLocaleString()}</h3>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                        className="glass rounded-3xl p-6 border-t border-t-white/20"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-10 h-10 rounded-xl bg-pink-500/20 flex items-center justify-center text-pink-400">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                        </div>
                        <p className="text-gray-400 text-sm font-medium mb-1">Engagement Rate</p>
                        <h3 className="text-3xl font-bold">{stats.engagementRate}%</h3>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                        className="glass rounded-3xl p-6 border-t border-t-white/20"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-400">
                                <Users className="w-5 h-5" />
                            </div>
                        </div>
                        <p className="text-gray-400 text-sm font-medium mb-1">Followers</p>
                        <h3 className="text-3xl font-bold">{stats.followers.toLocaleString()}</h3>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                        className="glass rounded-3xl p-6 border-t border-t-white/20"
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center text-orange-400">
                                <Video className="w-5 h-5" />
                            </div>
                        </div>
                        <p className="text-gray-400 text-sm font-medium mb-1">Total Videos</p>
                        <h3 className="text-3xl font-bold">{stats.videosCount.toLocaleString()}</h3>
                    </motion.div>
                </div>

                {/* Recent Performance Table */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
                    className="glass rounded-3xl overflow-hidden border border-white/5"
                >
                    <div className="p-6 border-b border-white/5">
                        <h2 className="text-xl font-bold">Recent Shorts Performance</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-white/5 text-gray-400 text-sm">
                                    <th className="px-6 py-4 font-medium">Video Caption</th>
                                    <th className="px-6 py-4 font-medium">Date Posted</th>
                                    <th className="px-6 py-4 font-medium">Views</th>
                                    <th className="px-6 py-4 font-medium">Likes</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {recentPerformance.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                                            No shorts uploaded yet.
                                        </td>
                                    </tr>
                                ) : (
                                    recentPerformance.map((video) => (
                                        <tr key={video.id} className="hover:bg-white/[0.02] transition-colors">
                                            <td className="px-6 py-4 font-medium text-white max-w-xs truncate">
                                                {video.caption || "Untitled Short"}
                                            </td>
                                            <td className="px-6 py-4 text-gray-400 text-sm">
                                                {new Date(video.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">
                                                    {(video.views_count || 0).toLocaleString()}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-gray-300">
                                                {(video.likes_count || 0).toLocaleString()}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </motion.div>
            </div>
            <UserSearchModal isOpen={isSearchModalOpen} onClose={() => setIsSearchModalOpen(false)} />
        </div>
    );
}
