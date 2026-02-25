"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Loader2, User, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface Comment {
    id: string;
    content: string;
    created_at: string;
    profiles: {
        username: string;
        avatar_url: string | null;
    } | null;
}

interface CommentsModalProps {
    isOpen: boolean;
    onClose: () => void;
    videoId: string;
    currentUserId: string | null;
    onCommentAdded?: () => void;
}

export default function CommentsModal({ isOpen, onClose, videoId, currentUserId, onCommentAdded }: CommentsModalProps) {
    const [comments, setComments] = useState<Comment[]>([]);
    const [newComment, setNewComment] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const supabase = createClient();

    useEffect(() => {
        if (!isOpen || !videoId) return;

        const fetchComments = async () => {
            setIsLoading(true);
            const { data, error } = await supabase
                .from('video_comments')
                .select('id, content, created_at, profiles(username, avatar_url)')
                .eq('video_id', videoId)
                .order('created_at', { ascending: false });

            if (!error && data) {
                // @ts-ignore
                setComments(data as Comment[]);
            }
            setIsLoading(false);
        };

        fetchComments();
    }, [isOpen, videoId, supabase]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim() || !currentUserId || !videoId) return;

        setIsSubmitting(true);
        const commentText = newComment;
        setNewComment("");

        const { data, error } = await supabase
            .from('video_comments')
            .insert({
                video_id: videoId,
                user_id: currentUserId,
                content: commentText
            })
            .select('id, content, created_at, profiles(username, avatar_url)')
            .single();

        if (!error && data) {
            // @ts-ignore
            setComments(prev => [data as Comment, ...prev]);

            if (onCommentAdded) {
                onCommentAdded();
            }
        }
        setIsSubmitting(false);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ y: "100%" }}
                        animate={{ y: 0 }}
                        exit={{ y: "100%" }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className="absolute bottom-0 left-0 right-0 z-50 h-[65vh] bg-surface rounded-t-3xl border-t border-white/10 flex flex-col shadow-[0_-10px_40px_rgba(0,0,0,0.5)]"
                    >
                        <div className="flex-none p-4 flex items-center justify-between border-b border-white/5">
                            <h3 className="font-bold text-lg">Comments <span className="text-gray-400 text-sm font-normal ml-1">({comments.length})</span></h3>
                            <button onClick={onClose} className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-5 hide-scrollbar">
                            {isLoading ? (
                                <div className="h-full flex items-center justify-center">
                                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                                </div>
                            ) : comments.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-500">
                                    <MessageCircle className="w-12 h-12 mb-3 opacity-20" />
                                    <p>No comments yet. Be the first!</p>
                                </div>
                            ) : (
                                comments.map(comment => (
                                    <div key={comment.id} className="flex gap-3">
                                        <div className="w-8 h-8 rounded-full bg-white/10 flex-none overflow-hidden flex items-center justify-center">
                                            {comment.profiles?.avatar_url ? (
                                                <img src={comment.profiles.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                                            ) : (
                                                <User className="w-4 h-4 text-gray-400" />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <span className="font-semibold text-sm text-gray-300">
                                                    @{comment.profiles?.username || "anonymous"}
                                                </span>
                                                <span className="text-xs text-gray-500">
                                                    {new Date(comment.created_at).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <p className="text-sm text-white break-words">{comment.content}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="flex-none p-4 border-t border-white/5 bg-surface backdrop-blur-md">
                            {currentUserId ? (
                                <form onSubmit={handleSubmit} className="flex gap-2">
                                    <input
                                        type="text"
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        placeholder="Add a comment..."
                                        className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm focus:outline-none focus:border-primary/50 transition-colors"
                                        disabled={isSubmitting}
                                    />
                                    <button
                                        type="submit"
                                        disabled={!newComment.trim() || isSubmitting}
                                        className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center flex-none disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-hover transition-colors"
                                    >
                                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 ml-0.5" />}
                                    </button>
                                </form>
                            ) : (
                                <div className="text-center p-2 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-medium">
                                    You must be logged in to comment.
                                </div>
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
