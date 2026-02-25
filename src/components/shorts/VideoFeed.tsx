"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Heart, MessageCircle, Share2, MoreVertical, Plus, ArrowLeft, Loader2, Film, Volume2, VolumeX, Eye } from "lucide-react";
import Link from "next/link";
import UploadPortal from "./UploadPortal";
import CommentsModal from "./CommentsModal";
import { createClient } from "@/lib/supabase/client";
import { useLoader } from "@/lib/contexts/LoaderContext";

interface DBVideo {
    id: string;
    video_url: string;
    caption: string;
    likes_count: number;
    comments_count: number;
    views_count: number;
    tags: string[];
    owner_id: string;
    profiles: {
        username: string;
        name: string | null;
    } | null;
}

export default function VideoFeed() {
    const [videos, setVideos] = useState<DBVideo[]>([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [showUpload, setShowUpload] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isMuted, setIsMuted] = useState(true); // Default to muted for auto-play policies
    const [likedVideoIds, setLikedVideoIds] = useState<Set<string>>(new Set());
    const [activeCommentVideoId, setActiveCommentVideoId] = useState<string | null>(null);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [followedUserIds, setFollowedUserIds] = useState<Set<string>>(new Set());

    const containerRef = useRef<HTMLDivElement>(null);
    const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
    const viewedVideoIds = useRef<Set<string>>(new Set());

    const supabase = createClient();
    const { showLoader, hideLoader, setLoaderText } = useLoader();

    const fetchVideos = async (userId: string | null) => {
        setIsLoading(true);
        showLoader();
        setLoaderText("Loading Shorts feed...");
        const { data, error } = await supabase
            .from('videos')
            .select('id, owner_id, video_url, caption, likes_count, comments_count, views_count, tags, profiles(username, name)')
            .order('created_at', { ascending: false });

        if (error) {
            console.error("Error fetching videos:", error);
        } else if (data) {
            // @ts-ignore - PostgREST type generation sometimes struggles with joins
            setVideos(data as DBVideo[]);

            // If user is logged in, fetch their likes and follows for the feed context
            if (userId) {
                const videoIds = data.map(v => v.id);
                const ownerIds = [...new Set(data.map(v => v.owner_id))];

                if (videoIds.length > 0) {
                    const { data: likesData } = await supabase
                        .from('video_likes')
                        .select('video_id')
                        .eq('user_id', userId)
                        .in('video_id', videoIds);

                    if (likesData) {
                        setLikedVideoIds(new Set(likesData.map(l => l.video_id)));
                    }
                }

                if (ownerIds.length > 0) {
                    const { data: followData } = await supabase
                        .from('user_follows')
                        .select('following_id')
                        .eq('follower_id', userId)
                        .in('following_id', ownerIds);

                    if (followData) {
                        setFollowedUserIds(new Set(followData.map(f => f.following_id)));
                    }
                }
            }
        }
        setIsLoading(false);
        hideLoader();
    };

    useEffect(() => {
        const init = async () => {
            try {
                const { data: { user }, error } = await supabase.auth.getUser();
                if (error) {
                    console.error("Auth getUser error:", error);
                }
                const uid = user ? user.id : null;
                setCurrentUserId(uid);
                fetchVideos(uid);
            } catch (err) {
                console.error("Failed to fetch user (network error or paused project):", err);
                setCurrentUserId(null);
                fetchVideos(null);
            }
        };
        init();
    }, [supabase]);

    // Handle scroll snapping detection
    useEffect(() => {
        const handleScroll = () => {
            if (!containerRef.current) return;
            const { scrollTop, clientHeight } = containerRef.current;
            const index = Math.round(scrollTop / clientHeight);
            setCurrentIdx(index);
        };

        const container = containerRef.current;
        if (container) {
            container.addEventListener("scroll", handleScroll);
            return () => container.removeEventListener("scroll", handleScroll);
        }
    }, [videos.length]); // Re-attach if videos change

    // Play current video and pause others
    useEffect(() => {
        videoRefs.current.forEach((video, idx) => {
            if (!video) return;
            video.muted = isMuted; // Sync mute state to all player refs
            if (idx === currentIdx) {
                // Ignore "play() failed because the user didn't interact"
                video.play().catch(e => console.log("Autoplay blocked:", e));

                // Track view once per session per video
                const currentVideoId = videos[currentIdx]?.id;
                if (currentVideoId && !viewedVideoIds.current.has(currentVideoId)) {
                    viewedVideoIds.current.add(currentVideoId);

                    // Optimistic update of views count
                    setVideos(prev => prev.map(v => v.id === currentVideoId ? { ...v, views_count: (v.views_count || 0) + 1 } : v));

                    // Call RPC to increment view count securely
                    (async () => {
                        const { error } = await supabase.rpc('increment_video_views_count', { video_id_param: currentVideoId });
                        if (error) {
                            console.error("View increment error:", error);
                            if (error.message.includes("could not find") || error.message.includes("function") || error.message.includes("does not exist")) {
                                alert("Database Error: You haven't run the `add_view_increment_rpc.sql` script yet! Views will stay 0 until you do.");
                            }
                        }
                    })();
                }
            } else {
                video.pause();
                video.currentTime = 0;
            }
        });
    }, [currentIdx, videos.length, isMuted]);

    const handleLike = async (videoId: string, currentLikes: number) => {
        if (!currentUserId) {
            alert("Please log in to like videos!");
            return;
        }

        const isLiked = likedVideoIds.has(videoId);

        // Optimistic UI update
        const newLikes = new Set(likedVideoIds);
        if (isLiked) {
            newLikes.delete(videoId);
            setVideos(videos.map(v => v.id === videoId ? { ...v, likes_count: Math.max(0, (v.likes_count || 0) - 1) } : v));
        } else {
            newLikes.add(videoId);
            setVideos(videos.map(v => v.id === videoId ? { ...v, likes_count: (v.likes_count || 0) + 1 } : v));
        }
        setLikedVideoIds(newLikes);

        // Background DB sync
        try {
            if (isLiked) {
                const { error } = await supabase.from('video_likes').delete()
                    .eq('video_id', videoId)
                    .eq('user_id', currentUserId);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('video_likes').insert({
                    video_id: videoId,
                    user_id: currentUserId
                });
                if (error) throw error;
            }
        } catch (err: any) {
            console.error("Like error:", err);
            alert(`Could not save like: ${err.message}`);
            // Revert
            const revertedLikes = new Set(newLikes);
            if (isLiked) {
                revertedLikes.add(videoId);
                setVideos(videos.map(v => v.id === videoId ? { ...v, likes_count: (v.likes_count || 0) + 1 } : v));
            } else {
                revertedLikes.delete(videoId);
                setVideos(videos.map(v => v.id === videoId ? { ...v, likes_count: Math.max(0, (v.likes_count || 0) - 1) } : v));
            }
            setLikedVideoIds(revertedLikes);
        }
    };

    const handleFollowToggle = async (ownerId: string) => {
        if (!currentUserId) {
            alert("Please log in to follow creators!");
            return;
        }

        const isFollowing = followedUserIds.has(ownerId);

        // Optimistic UI update
        const newFollows = new Set(followedUserIds);
        if (isFollowing) {
            newFollows.delete(ownerId);
        } else {
            newFollows.add(ownerId);
        }
        setFollowedUserIds(newFollows);

        // Background DB sync
        if (isFollowing) {
            await supabase.from('user_follows').delete()
                .eq('follower_id', currentUserId)
                .eq('following_id', ownerId);
        } else {
            await supabase.from('user_follows').insert({
                follower_id: currentUserId,
                following_id: ownerId
            });
        }
    };

    const handleCommentAdded = (videoId: string) => {
        setVideos(videos.map(v => v.id === videoId ? { ...v, comments_count: (v.comments_count || 0) + 1 } : v));
    };

    const handleShare = async (videoId: string) => {
        const urlToShare = `${window.location.origin}/shorts?v=${videoId}`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Check out this Koottu Short!',
                    url: urlToShare,
                });
            } catch (err) {
                console.log("Error sharing:", err);
            }
        } else {
            // Fallback
            navigator.clipboard.writeText(urlToShare);
            alert("Link copied to clipboard!");
        }
    };

    // We now rely on the GlobalLoader, but can return null or a simpler fallback
    // if we prefer to wait till loading completes before mounting the DOM.
    if (isLoading) {
        return null;
    }

    return (
        <>
            <div
                ref={containerRef}
                className="w-full h-full overflow-y-scroll snap-y snap-mandatory hide-scrollbar relative bg-black"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
                {/* Top Navbar */}
                <div className="absolute top-0 left-0 w-full z-50 p-6 flex justify-between items-start pointer-events-none">
                    <Link href="/" className="pointer-events-auto w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/60 transition shadow-lg">
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div className="flex gap-4 pointer-events-auto">
                        <div className="flex gap-4 text-white font-medium drop-shadow-md">
                            <span className="opacity-70">Following</span>
                            <span className="font-bold border-b-2 border-primary pb-1">For You</span>
                        </div>
                        <button
                            onClick={() => setShowUpload(true)}
                            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-primary to-accent text-white font-medium text-sm shadow-xl flex items-center gap-1 hover:opacity-90 transition-opacity"
                        >
                            <Plus className="w-4 h-4" /> Upload
                        </button>
                    </div>
                </div>

                {videos.length === 0 ? (
                    <div className="w-full h-full flex flex-col items-center justify-center text-center p-6">
                        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
                            <Film className="w-10 h-10 text-gray-500" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">No Shorts Yet</h2>
                        <p className="text-gray-400 max-w-sm">Be the first to share a moment with the community! Click upload to get started.</p>
                        <button
                            onClick={() => setShowUpload(true)}
                            className="mt-8 px-8 py-3 rounded-full bg-primary hover:bg-primary-hover text-white font-bold transition-all shadow-lg hover:shadow-primary/25"
                        >
                            Upload a Video
                        </button>
                    </div>
                ) : (
                    videos.map((post, idx) => (
                        <div key={post.id} className="w-full h-full snap-start relative bg-black">
                            {/* Video Player */}
                            <video
                                ref={(el) => { videoRefs.current[idx] = el; }}
                                src={post.video_url}
                                className="w-full h-full object-cover"
                                loop
                                muted={isMuted}
                                playsInline
                                onClick={(e) => {
                                    const video = e.target as HTMLVideoElement;
                                    if (video.paused) video.play();
                                    else video.pause();
                                }}
                            />

                            {/* Gradient Overlay for text readability */}
                            <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/80 pointer-events-none" />

                            {/* Side Actions */}
                            <div className="absolute right-4 bottom-24 flex flex-col items-center gap-6 z-10">
                                <div className="flex flex-col items-center gap-1 group">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleLike(post.id, post.likes_count); }}
                                        className={`w-12 h-12 rounded-full backdrop-blur-md flex items-center justify-center transition-all border border-white/10 ${likedVideoIds.has(post.id)
                                            ? "bg-primary/20 text-primary border-primary/50 shadow-[0_0_15px_rgba(249,115,22,0.5)]"
                                            : "bg-black/40 text-white group-hover:bg-primary/80"
                                            }`}
                                    >
                                        <Heart className={`w-6 h-6 ${likedVideoIds.has(post.id) ? "fill-primary" : ""}`} />
                                    </button>
                                    <span className="text-white text-xs font-medium drop-shadow-md">
                                        {(post.likes_count || 0) >= 1000 ? ((post.likes_count || 0) / 1000).toFixed(1) + 'k' : (post.likes_count || 0)}
                                    </span>
                                </div>

                                <div className="flex flex-col items-center gap-1 group">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setActiveCommentVideoId(post.id); }}
                                        className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-white/20 transition-all border border-white/10"
                                    >
                                        <MessageCircle className="w-6 h-6" />
                                    </button>
                                    <span className="text-white text-xs font-medium drop-shadow-md">{post.comments_count || 0}</span>
                                </div>

                                <div className="flex flex-col items-center gap-1 group">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleShare(post.id); }}
                                        className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-white/20 transition-all border border-white/10"
                                    >
                                        <Share2 className="w-6 h-6" />
                                    </button>
                                    <span className="text-white text-xs font-medium drop-shadow-md">Share</span>
                                </div>

                                <div className="flex flex-col items-center gap-1 group">
                                    <button className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white transition-all border border-white/10 cursor-default">
                                        <Eye className="w-6 h-6" />
                                    </button>
                                    <span className="text-white text-xs font-medium drop-shadow-md">
                                        {(post.views_count || 0) >= 1000 ? ((post.views_count || 0) / 1000).toFixed(1) + 'k' : (post.views_count || 0)}
                                    </span>
                                </div>

                                <button
                                    onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}
                                    className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white mt-2 border border-white/10 hover:bg-white/20 transition-colors"
                                    title={isMuted ? "Unmute" : "Mute"}
                                >
                                    {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                                </button>

                                <button className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white mt-1 border border-white/10 hover:bg-white/20 transition-colors">
                                    <MoreVertical className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Bottom Info */}
                            <div className="absolute bottom-6 left-4 right-20 z-10 text-white">
                                <div className="flex items-center gap-3 mb-1">
                                    <h3 className="font-bold text-lg drop-shadow-md">
                                        {post.profiles?.name || `@${post.profiles?.username || "anonymous"}`}
                                    </h3>
                                    {currentUserId && currentUserId !== post.owner_id && (
                                        <button
                                            onClick={() => handleFollowToggle(post.owner_id)}
                                            className={`px-3 py-1 rounded-full text-xs font-bold transition-all border ${followedUserIds.has(post.owner_id)
                                                ? "bg-white/20 border-white/30 text-white backdrop-blur-md"
                                                : "bg-primary border-primary text-white hover:bg-primary-hover shadow-lg shadow-primary/30"
                                                }`}
                                        >
                                            {followedUserIds.has(post.owner_id) ? "Following" : "Follow"}
                                        </button>
                                    )}
                                </div>
                                {post.profiles?.name && (
                                    <p className="text-sm font-medium text-gray-300 drop-shadow-md mb-2">
                                        @{post.profiles?.username || "anonymous"}
                                    </p>
                                )}
                                <p className="text-sm font-medium drop-shadow-md whitespace-pre-line mb-3">{post.caption}</p>
                                <div className="flex flex-wrap gap-2">
                                    {post.tags && post.tags.map(tag => (
                                        <span key={tag} className="text-primary font-bold text-sm drop-shadow-md">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <UploadPortal
                isOpen={showUpload}
                onClose={() => setShowUpload(false)}
                onUpload={() => fetchVideos(currentUserId)} // Refresh after upload
            />

            <CommentsModal
                isOpen={!!activeCommentVideoId}
                onClose={() => setActiveCommentVideoId(null)}
                videoId={activeCommentVideoId || ""}
                currentUserId={currentUserId}
                onCommentAdded={() => {
                    if (activeCommentVideoId) handleCommentAdded(activeCommentVideoId);
                }}
            />
        </>
    );
}
