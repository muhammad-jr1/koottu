"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Search, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface UserSearchModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function UserSearchModal({ isOpen, onClose }: UserSearchModalProps) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const supabase = createClient();
    const router = useRouter();

    useEffect(() => {
        supabase.auth.getUser().then(({ data: { user } }) => {
            if (user) setCurrentUserId(user.id);
        });
    }, [supabase]);

    useEffect(() => {
        const searchUsers = async () => {
            setIsSearching(true);

            if (!query.trim()) {
                // Suggest users when query is empty
                let q = supabase
                    .from("profiles")
                    .select("id, username, name, avatar_url, bio")
                    .limit(5);

                if (currentUserId) {
                    q = q.neq("id", currentUserId);
                }

                const { data, error } = await q;

                if (!error && data) {
                    setResults(data);
                }
                setIsSearching(false);
                return;
            }

            setIsSearching(true);
            let q = supabase
                .from("profiles")
                .select("id, username, name, avatar_url, bio")
                .ilike("username", `%${query}%`)
                .limit(10);

            if (currentUserId) {
                q = q.neq("id", currentUserId);
            }

            const { data, error } = await q;

            if (!error && data) {
                setResults(data);
            }
            setIsSearching(false);
        };

        const debounceTimer = setTimeout(searchUsers, 300);
        return () => clearTimeout(debounceTimer);
    }, [query, supabase]);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="relative w-full max-w-md overflow-hidden bg-background border border-white/10 shadow-2xl rounded-3xl"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-white/5 bg-white/[0.02]">
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            <Search className="w-5 h-5 text-primary" />
                            Search Users
                        </h2>
                        <button
                            onClick={onClose}
                            className="p-2 transition-colors rounded-full hover:bg-white/10"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="p-6">
                        {/* Search Input */}
                        <div className="relative mb-4">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Type a username..."
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-12 pr-4 text-white placeholder:text-gray-500 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                                autoFocus
                            />
                        </div>

                        {!query.trim() && !isSearching && results.length > 0 && (
                            <div className="mb-2 px-1">
                                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Suggested Users</h3>
                            </div>
                        )}

                        {/* Results List */}
                        <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                            {isSearching ? (
                                <div className="flex items-center justify-center py-8">
                                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                </div>
                            ) : results.length > 0 ? (
                                results.map((user) => (
                                    <button
                                        key={user.id}
                                        onClick={() => {
                                            router.push(`/user/${user.username}`);
                                            onClose();
                                        }}
                                        className="w-full flex items-center gap-4 p-3 rounded-2xl hover:bg-white/5 transition-colors text-left group border border-transparent hover:border-white/5"
                                    >
                                        <div className="w-12 h-12 rounded-full overflow-hidden bg-white/10 flex-shrink-0 flex items-center justify-center relative">
                                            {user.avatar_url ? (
                                                <img src={user.avatar_url} alt={user.username} className="w-full h-full object-cover" />
                                            ) : (
                                                <User className="w-6 h-6 text-gray-400" />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-white flex flex-col sm:flex-row sm:items-center sm:gap-2 truncate">
                                                {user.name || user.username}
                                                {user.name && <span className="text-sm font-normal text-gray-400">@{user.username}</span>}
                                            </p>
                                            <p className="text-sm text-gray-400 truncate">
                                                {user.bio || "No bio"}
                                            </p>
                                        </div>
                                    </button>
                                ))
                            ) : query.trim() ? (
                                <div className="text-center py-8 text-gray-400">
                                    No users found matching "{query}"
                                </div>
                            ) : (
                                <div className="text-center py-8 text-gray-400">
                                    Search for friends and creators
                                </div>
                            )}
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
