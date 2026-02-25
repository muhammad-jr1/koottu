"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { motion } from "framer-motion";
import { ArrowLeft, User, Video, Users, UserPlus, UserMinus, Play } from "lucide-react";
import Link from "next/link";
import { useLoader } from "@/lib/contexts/LoaderContext";

interface ProfileData {
    id: string;
    username: string;
    name: string | null;
    avatar_url: string | null;
    bio: string | null;
}

interface VideoData {
    id: string;
    video_url: string;
    caption: string;
    views_count: number;
}

export default function PublicProfile() {
    const params = useParams();
    const router = useRouter();
    const username = params.username as string;
    const decodedUsername = decodeURIComponent(username);

    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [videos, setVideos] = useState<VideoData[]>([]);
    const [currentUser, setCurrentUser] = useState<any>(null);

    const [stats, setStats] = useState({ followers: 0, following: 0, videos: 0 });
    const [isFollowing, setIsFollowing] = useState(false);

    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const supabase = createClient();
    const { showLoader, hideLoader, setLoaderText } = useLoader();

    useEffect(() => {
        const fetchData = async () => {
            showLoader();
            setLoaderText(`Locating @${decodedUsername}...`);
            setLoading(true);

            // Get current user
            const { data: { user } } = await supabase.auth.getUser();
            setCurrentUser(user);

            // Fetch profile by username
            const { data: profileData, error: profileError } = await supabase
                .from("profiles")
                .select("*")
                .eq("username", decodedUsername)
                .single();

            if (profileError || !profileData) {
                setLoading(false);
                return;
            }

            setProfile(profileData);

            // Fetch videos
            const { data: videosData } = await supabase
                .from("videos")
                .select("id, video_url, caption, views_count")
                .eq("owner_id", profileData.id)
                .order("created_at", { ascending: false });

            if (videosData) {
                setVideos(videosData);
            }

            // Fetch stats: followers
            const { count: followersCount } = await supabase
                .from("user_follows")
                .select("*", { count: 'exact', head: true })
                .eq("following_id", profileData.id);

            // Fetch stats: following
            const { count: followingCount } = await supabase
                .from("user_follows")
                .select("*", { count: 'exact', head: true })
                .eq("follower_id", profileData.id);

            setStats({
                followers: followersCount || 0,
                following: followingCount || 0,
                videos: videosData?.length || 0
            });

            // Check if current user is following
            if (user && user.id !== profileData.id) {
                const { data: followData } = await supabase
                    .from("user_follows")
                    .select("id")
                    .eq("follower_id", user.id)
                    .eq("following_id", profileData.id)
                    .single();

                if (followData) {
                    setIsFollowing(true);
                }
            }

            setLoading(false);
            hideLoader();
        };

        if (decodedUsername) {
            fetchData();
        }
    }, [decodedUsername, supabase]);

    const handleFollowToggle = async () => {
        if (!currentUser) {
            // Could open auth modal here instead, but for simplicity redirect home
            router.push("/");
            return;
        }
        if (!profile || actionLoading) return;

        setActionLoading(true);

        if (isFollowing) {
            // Unfollow
            const { error } = await supabase
                .from("user_follows")
                .delete()
                .eq("follower_id", currentUser.id)
                .eq("following_id", profile.id);

            if (!error) {
                setIsFollowing(false);
                setStats(prev => ({ ...prev, followers: prev.followers - 1 }));
            }
        } else {
            // Follow
            const { error } = await supabase
                .from("user_follows")
                .insert({
                    follower_id: currentUser.id,
                    following_id: profile.id
                });

            // If it exists but gives duplicate error it's fine, otherwise update state.
            if (!error) {
                setIsFollowing(true);
                setStats(prev => ({ ...prev, followers: prev.followers + 1 }));
            }
        }

        setActionLoading(false);
    };

    // GlobalLoader handles full screen animation now
    // if (loading) return fallback ...

    if (!profile && !loading) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
                <h2 className="text-2xl font-bold mb-4">User Not Found</h2>
                <p className="text-gray-400 mb-8">The user @{decodedUsername} does not exist.</p>
                <Link href="/" className="px-6 py-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors">
                    Return Home
                </Link>
            </div>
        );
    }

    // profile cannot be null here due to the above check
    const isOwnProfile = currentUser?.id === profile?.id;

    return (
        <div className="min-h-screen bg-background relative pb-20">
            {/* Header */}
            <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-white/5 p-4 flex items-center gap-4">
                <button onClick={() => router.back()} className="p-2 rounded-full hover:bg-white/10 transition-colors">
                    <ArrowLeft className="w-6 h-6" />
                </button>
                <h1 className="font-bold text-lg">{profile?.name || profile?.username}</h1>
            </header>

            <main className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-10">
                {/* Profile Info */}
                <div className="flex flex-col md:flex-row items-center md:items-start gap-6 mb-10 text-center md:text-left">
                    <div className="w-32 h-32 rounded-full overflow-hidden bg-white/5 flex-shrink-0 border-4 border-background shadow-xl flex items-center justify-center relative">
                        {profile?.avatar_url ? (
                            <img src={profile.avatar_url} alt={profile.username || "avatar"} className="w-full h-full object-cover" />
                        ) : (
                            <User className="w-16 h-16 text-gray-400" />
                        )}
                    </div>

                    <div className="flex-1 space-y-4">
                        <h2 className="text-3xl font-bold">{profile?.name || `@${profile?.username}`}</h2>
                        {profile?.name && <p className="text-lg text-primary font-medium mt-[-10px] mb-2">@{profile.username}</p>}
                        {profile?.bio && <p className="text-gray-300 max-w-lg">{profile.bio}</p>}

                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-sm">
                            <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-gray-400" />
                                <span className="font-bold text-white">{stats.followers}</span>
                                <span className="text-gray-400">Followers</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Users className="w-4 h-4 text-gray-400" />
                                <span className="font-bold text-white">{stats.following}</span>
                                <span className="text-gray-400">Following</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Video className="w-4 h-4 text-gray-400" />
                                <span className="font-bold text-white">{stats.videos}</span>
                                <span className="text-gray-400">Videos</span>
                            </div>
                        </div>

                        <div className="pt-2">
                            {isOwnProfile ? (
                                <Link href="/profile" className="inline-block px-8 py-2.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors font-medium">
                                    Edit Profile
                                </Link>
                            ) : (
                                <button
                                    onClick={handleFollowToggle}
                                    disabled={actionLoading}
                                    className={`px-8 py-2.5 rounded-full font-medium flex items-center gap-2 transition-all ${isFollowing
                                        ? 'bg-white/10 hover:bg-white/20 text-white'
                                        : 'bg-primary hover:bg-primary-hover text-white'
                                        }`}
                                >
                                    {isFollowing ? (
                                        <><UserMinus className="w-4 h-4" /> Unfollow</>
                                    ) : (
                                        <><UserPlus className="w-4 h-4" /> Follow</>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Video Grid */}
                <div className="border-t border-white/10 pt-8">
                    <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                        <Video className="w-5 h-5 text-primary" />
                        Shorts
                    </h3>

                    {videos.length === 0 ? (
                        <div className="text-center py-20 bg-white/5 rounded-3xl border border-white/5">
                            <Video className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                            <p className="text-gray-400">No videos uploaded yet.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {videos.map(video => (
                                <Link key={video.id} href={`/shorts`} className="aspect-[9/16] bg-black rounded-2xl overflow-hidden relative group border border-white/10">
                                    <video
                                        src={video.video_url}
                                        className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-4">
                                        <p className="text-white text-sm font-medium truncate mb-1">{video.caption || 'Untitled'}</p>
                                        <div className="flex items-center text-xs text-gray-300 gap-1">
                                            <Play className="w-3 h-3" /> {video.views_count || 0}
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
