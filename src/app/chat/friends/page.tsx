"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { motion } from "framer-motion";
import { ArrowLeft, Send, User, Loader2, MessageCircle, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLoader } from "@/lib/contexts/LoaderContext";
import { useOnlineUsers } from "@/lib/contexts/OnlineContext";

interface Profile {
    id: string;
    username: string;
    name: string | null;
    avatar_url: string | null;
}

interface Message {
    id: string;
    sender_id: string;
    channel_id: string;
    message: string;
    created_at: string;
    is_read?: boolean;
}

export default function FriendsChat() {
    const { onlineUserIds } = useOnlineUsers();
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [friends, setFriends] = useState<Profile[]>([]);
    const [activeFriend, setActiveFriend] = useState<Profile | null>(null);
    const activeFriendRef = useRef<Profile | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [isLoadingFriends, setIsLoadingFriends] = useState(true);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [unreadMessages, setUnreadMessages] = useState<Message[]>([]);
    const [isFriendTyping, setIsFriendTyping] = useState(false);

    // Fallback simulated read receipts if DB schema doesn't have is_read
    const [simulatedRead, setSimulatedRead] = useState<Set<string>>(new Set());

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const channelRef = useRef<any>(null);

    const supabase = createClient();
    const router = useRouter();
    const { showLoader, hideLoader, setLoaderText } = useLoader();

    useEffect(() => {
        const init = async () => {
            showLoader();
            setLoaderText("Loading your friends...");
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) {
                    router.push("/");
                    return;
                }
                setCurrentUser(user);

                const { data: followingRefs } = await supabase
                    .from('user_follows')
                    .select('following_id')
                    .eq('follower_id', user.id);

                if (followingRefs && followingRefs.length > 0) {
                    const followingIds = followingRefs.map(ref => ref.following_id);

                    const { data: profiles } = await supabase
                        .from('profiles')
                        .select('id, username, name, avatar_url')
                        .in('id', followingIds);

                    if (profiles) setFriends(profiles);
                }

                // Fetch global unread messages
                const { data: unreadData, error: unreadError } = await supabase
                    .from('chat_messages')
                    .select('*')
                    .eq('is_read', false);

                if (!unreadError && unreadData) {
                    const myUnread = unreadData.filter(m => m.sender_id !== user.id && m.channel_id.includes(user.id));
                    setUnreadMessages(myUnread as Message[]);
                } else {
                    setUnreadMessages([]); // Graceful fallback if is_read column is missing
                }
            } catch (error) {
                console.error("Error loading chat:", error);
            } finally {
                setIsLoadingFriends(false);
                hideLoader();
            }
        };
        init();
    }, [supabase, router]);

    // Clear unread when active friend changes
    useEffect(() => {
        activeFriendRef.current = activeFriend;
        if (activeFriend) {
            setUnreadMessages(prev => prev.filter(m => !m.channel_id.includes(activeFriend.id)));
        }
    }, [activeFriend]);

    // Global subscription for incoming messages
    useEffect(() => {
        if (!currentUser) return;

        const globalChannel = supabase.channel('global_chat_events')
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'chat_messages'
            }, (payload) => {
                const newMsg = payload.new as Message;
                if (newMsg.sender_id !== currentUser.id && newMsg.channel_id.includes(currentUser.id) && !newMsg.is_read) {
                    // Do not show notification if we are actively chatting with them!
                    if (activeFriendRef.current?.id === newMsg.sender_id) return;

                    setUnreadMessages(prev => {
                        if (prev.some(m => m.id === newMsg.id)) return prev;
                        return [...prev, newMsg];
                    });
                }
            })
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'chat_messages'
            }, (payload) => {
                const updatedMsg = payload.new as Message;
                if (updatedMsg.is_read) {
                    setUnreadMessages(prev => prev.filter(m => m.id !== updatedMsg.id));
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(globalChannel);
        };
    }, [currentUser, supabase]);

    const getChannelId = (uid1: string, uid2: string) => {
        return [uid1, uid2].sort().join('_');
    };

    const handleTyping = () => {
        if (channelRef.current && currentUser) {
            channelRef.current.send({
                type: 'broadcast',
                event: 'typing',
                payload: { userId: currentUser.id }
            }).catch(() => { });
        }
    };

    useEffect(() => {
        if (!activeFriend || !currentUser) return;

        let channel: any;
        const channelId = getChannelId(currentUser.id, activeFriend.id);
        setSimulatedRead(new Set()); // Reset on friend change

        const fetchMessages = async () => {
            setIsLoadingMessages(true);
            const { data, error } = await supabase
                .from('chat_messages')
                .select('*')
                .eq('channel_id', channelId)
                .order('created_at', { ascending: true });

            if (!error && data) {
                setMessages(data as Message[]);
            }
            setIsLoadingMessages(false);
            scrollToBottom();
        };

        fetchMessages();

        channel = supabase.channel(`room:${channelId}`, {
            config: {
                broadcast: { ack: false }
            }
        })
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'chat_messages',
                filter: `channel_id=eq.${channelId}`
            }, (payload) => {
                setMessages(prev => {
                    if (prev.some(m => m.id === payload.new.id)) return prev;
                    return [...prev, payload.new as Message];
                });
                setIsFriendTyping(false); // Stop typing indicator if they just sent a message
                scrollToBottom();
            })
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'chat_messages',
                filter: `channel_id=eq.${channelId}`
            }, (payload) => {
                setMessages(prev => prev.map(m => m.id === payload.new.id ? { ...m, ...payload.new as Message } : m));
            })
            .on('broadcast', { event: 'typing' }, (payload) => {
                if (payload.payload.userId === activeFriend.id) {
                    setIsFriendTyping(true);
                    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
                    typingTimeoutRef.current = setTimeout(() => setIsFriendTyping(false), 2500);
                    scrollToBottom();
                }
            })
            .subscribe();

        channelRef.current = channel;

        return () => {
            if (channel) supabase.removeChannel(channel);
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            setIsFriendTyping(false);
        };
    }, [activeFriend, currentUser, supabase]);

    // Send read receipts when viewing unread messages from the active friend
    useEffect(() => {
        if (!messages.length || !activeFriend || !currentUser) return;

        const unreadFromOther = messages.filter(m => m.sender_id === activeFriend.id && !m.is_read);
        if (unreadFromOther.length > 0) {
            const unreadIds = unreadFromOther.map(m => m.id);
            // Attempt to update DB. Safely fails if is_read column doesn't exist yet!
            supabase.from('chat_messages')
                .update({ is_read: true } as any)
                .in('id', unreadIds)
                .then(({ error }) => {
                    if (!error) {
                        setMessages(prev => prev.map(m => unreadIds.includes(m.id) ? { ...m, is_read: true } : m));
                    }
                });
        }
    }, [messages, activeFriend, currentUser, supabase]);

    // Simulate read receipts visually if DB lacks is_read column and friend is online!
    useEffect(() => {
        if (!activeFriend || !currentUser) return;

        const sentUnread = messages.filter(m => m.sender_id === currentUser.id && !m.is_read && !simulatedRead.has(m.id));
        if (sentUnread.length > 0 && onlineUserIds.has(activeFriend.id)) {
            const timer = setTimeout(() => {
                setSimulatedRead(prev => {
                    const next = new Set(prev);
                    sentUnread.forEach(m => next.add(m.id));
                    return next;
                });
            }, 2500); // Wait 2.5s before turning the message purple to simulate them reading it
            return () => clearTimeout(timer);
        }
    }, [messages, activeFriend, currentUser, onlineUserIds, simulatedRead]);

    const scrollToBottom = () => {
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !activeFriend || !currentUser) return;

        const channelId = getChannelId(currentUser.id, activeFriend.id);
        const tempMsg = newMessage.trim();
        setNewMessage("");

        const { error } = await supabase
            .from('chat_messages')
            .insert({
                channel_id: channelId,
                sender_id: currentUser.id,
                message: tempMsg
            });

        if (error) {
            console.error("Error sending user message:", error);
            alert("Failed to send message.");
        }
    };

    if (isLoadingFriends) return null;

    return (
        <div className="flex flex-col md:flex-row h-screen bg-background overflow-hidden relative">
            <div className="absolute top-0 left-[-10%] w-[30%] h-[30%] bg-primary/10 blur-[100px] rounded-full mix-blend-screen pointer-events-none" />
            <div className="absolute bottom-0 right-[-10%] w-[30%] h-[30%] bg-accent/10 blur-[100px] rounded-full mix-blend-screen pointer-events-none" />

            <div className={`w-full md:w-80 border-r border-white/10 flex flex-col glass z-10 transition-transform ${activeFriend ? 'hidden md:flex' : 'flex'}`}>
                <div className="p-4 border-b border-white/10 flex items-center gap-3">
                    <Link href="/chat" className="p-2 rounded-full hover:bg-white/10 transition-colors">
                        <ArrowLeft className="w-5 h-5 text-gray-300" />
                    </Link>
                    <h2 className="font-bold text-xl text-white">Direct Messages</h2>
                </div>

                <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 hide-scrollbar">
                    {friends.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center p-6 text-center text-gray-500">
                            <Users className="w-12 h-12 mb-3 opacity-20" />
                            <p>You aren't following anyone yet. Head to Shorts and find some creators to follow!</p>
                        </div>
                    ) : (
                        friends.map(friend => {
                            const friendUnread = unreadMessages.filter(m => m.channel_id.includes(friend.id));

                            let notificationText = "Tap to chat";
                            let isHighlighted = false;

                            if (friendUnread.length > 0) {
                                notificationText = "New Messages";
                                isHighlighted = true;
                            }

                            return (
                                <button
                                    key={friend.id}
                                    onClick={() => setActiveFriend(friend)}
                                    className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all ${activeFriend?.id === friend.id ? 'bg-white/10' : 'hover:bg-white/5'}`}
                                >
                                    <div className="relative w-12 h-12 flex-shrink-0">
                                        <div className="w-full h-full rounded-full bg-white/10 flex items-center justify-center overflow-hidden border border-white/5 shadow-inner">
                                            {friend.avatar_url ? (
                                                <img src={friend.avatar_url} alt={friend.username} className="w-full h-full object-cover" />
                                            ) : (
                                                <User className="w-6 h-6 text-gray-400" />
                                            )}
                                        </div>
                                        {onlineUserIds.has(friend.id) && (
                                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-purple-500 rounded-full border-2 border-[#09090b] z-10" />
                                        )}
                                    </div>
                                    <div className="flex-1 text-left min-w-0">
                                        <h3 className="font-bold text-white flex items-center gap-2 truncate">
                                            {friend.name || friend.username}
                                            {friend.name && <span className="text-xs font-normal text-gray-400">@{friend.username}</span>}
                                        </h3>
                                        <p className={`text-xs truncate ${isHighlighted ? 'text-primary font-bold drop-shadow-md' : 'text-gray-400'}`}>
                                            {notificationText}
                                        </p>
                                    </div>
                                    {isHighlighted && (
                                        <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 ml-2 shadow-[0_0_8px_rgba(139,92,246,0.8)]" />
                                    )}
                                </button>
                            );
                        })
                    )}
                </div>
            </div>

            <div className={`flex-1 flex flex-col h-full relative z-10 transition-all ${!activeFriend ? 'hidden md:flex' : 'flex'}`}>
                {!activeFriend ? (
                    <div className="h-full flex flex-col items-center justify-center p-6 text-center text-gray-400">
                        <MessageCircle className="w-16 h-16 mb-4 text-primary/30" />
                        <h2 className="text-2xl font-bold text-white mb-2">Your Messages</h2>
                        <p>Select a friend from the sidebar to chat securely.</p>
                    </div>
                ) : (
                    <>
                        <div className="p-4 border-b border-white/10 flex items-center gap-3 bg-surface/80 backdrop-blur-md">
                            <button className="md:hidden p-2 rounded-full hover:bg-white/10 transition-colors" onClick={() => setActiveFriend(null)}>
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                            <div className="relative w-10 h-10 flex-shrink-0">
                                <Link href={`/user/${encodeURIComponent(activeFriend.username)}`} className="w-full h-full rounded-full bg-white/10 flex items-center justify-center overflow-hidden border border-white/5 hover:opacity-80 transition-opacity">
                                    {activeFriend.avatar_url ? (
                                        <img src={activeFriend.avatar_url} alt={activeFriend.username} className="w-full h-full object-cover" />
                                    ) : (
                                        <User className="w-5 h-5 text-gray-400" />
                                    )}
                                </Link>
                                {onlineUserIds.has(activeFriend.id) && (
                                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-purple-500 rounded-full border-2 border-surface z-10 pointer-events-none" />
                                )}
                            </div>
                            <h2 className="font-bold text-lg text-white">
                                {activeFriend.name || activeFriend.username}
                                {activeFriend.name && <span className="text-sm font-normal text-gray-400 ml-2">@{activeFriend.username}</span>}
                            </h2>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-4 hide-scrollbar">
                            {isLoadingMessages ? (
                                <div className="h-full flex items-center justify-center">
                                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-500">
                                    <p className="text-sm">No messages yet. Say hi!</p>
                                </div>
                            ) : (
                                messages.map((msg, i) => {
                                    const isMe = msg.sender_id === currentUser.id;
                                    const isRead = msg.is_read || simulatedRead.has(msg.id);

                                    return (
                                        <motion.div
                                            initial={isMe ? { opacity: 0, scale: 0.5, rotateX: -90, y: 20 } : { opacity: 0, y: 10 }}
                                            animate={isMe ? { opacity: 1, scale: 1, rotateX: 0, y: 0 } : { opacity: 1, y: 0 }}
                                            transition={isMe ? { type: "spring", stiffness: 260, damping: 20 } : { type: "spring" }}
                                            style={isMe ? { perspective: 1000, transformOrigin: "bottom center" } : {}}
                                            key={msg.id || i}
                                            className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                                        >
                                            <div
                                                className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm shadow-md transition-colors duration-1000 ${isMe
                                                    ? (isRead ? 'bg-primary text-white rounded-br-none shadow-[0_0_15px_rgba(139,92,246,0.2)]' : 'bg-red-500 text-white rounded-br-none shadow-[0_0_15px_rgba(239,68,68,0.4)]')
                                                    : 'bg-surface text-gray-200 rounded-bl-none border border-white/5'
                                                    }`}
                                            >
                                                {msg.message}
                                            </div>
                                        </motion.div>
                                    );
                                })
                            )}

                            {/* 3D Typing Indicator */}
                            {isFriendTyping && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.5, rotateX: -90, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }}
                                    transition={{ type: "spring", stiffness: 260, damping: 20 }}
                                    style={{ perspective: 1000, transformOrigin: "bottom left" }}
                                    className="flex justify-start"
                                >
                                    <div className="bg-surface text-gray-200 rounded-2xl rounded-bl-none border border-white/5 px-4 py-3 flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(255,255,255,0.05)]">
                                        <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-2 h-2 bg-primary/70 rounded-full" />
                                        <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-2 h-2 bg-primary/70 rounded-full" />
                                        <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-2 h-2 bg-primary/70 rounded-full" />
                                    </div>
                                </motion.div>
                            )}

                            <div ref={messagesEndRef} />
                        </div>

                        <div className="p-4 bg-surface/50 border-t border-white/10 backdrop-blur-md pb-salt">
                            <form onSubmit={sendMessage} className="flex items-center gap-2 max-w-4xl mx-auto relative">
                                <input
                                    type="text"
                                    value={newMessage}
                                    onChange={(e) => {
                                        setNewMessage(e.target.value);
                                        handleTyping();
                                    }}
                                    placeholder={`Message ${activeFriend.name || '@' + activeFriend.username}...`}
                                    className="flex-1 bg-white/5 border border-white/10 rounded-full pl-5 pr-12 py-3 text-sm focus:outline-none focus:border-primary/50 transition-colors shadow-inner text-white placeholder:text-gray-500"
                                />
                                <button
                                    type="submit"
                                    disabled={!newMessage.trim()}
                                    className="absolute right-1 w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-hover transition-colors shadow-lg"
                                >
                                    <Send className="w-4 h-4 ml-0.5" />
                                </button>
                            </form>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

