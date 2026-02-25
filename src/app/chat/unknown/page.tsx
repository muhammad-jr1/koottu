"use client";

import { useState, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Send, Search, User, X, Loader2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLoader } from "@/lib/contexts/LoaderContext";

interface Message {
    id?: string;
    senderId: string;
    text: string;
}

export default function UnknownChat() {
    const [matchState, setMatchState] = useState<'idle' | 'searching' | 'matched'>('idle');
    const [roomId, setRoomId] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [strangerLeft, setStrangerLeft] = useState(false);

    // Using an anonymous random user ID for this session if not logged in
    const [sessionUserId, setSessionUserId] = useState<string>("");

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const matchmakingChannelRef = useRef<any>(null);
    const chatChannelRef = useRef<any>(null);

    const supabase = createClient();
    const router = useRouter();
    const { showLoader, hideLoader, setLoaderText } = useLoader();

    // Initialize session ID
    useEffect(() => {
        const initUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                setSessionUserId(user.id);
            } else {
                // Anonymous user ID for this session
                setSessionUserId('anon_' + Math.random().toString(36).substr(2, 9));
            }
        };
        initUser();

        return () => {
            cleanupRooms();
        };
    }, []);

    const cleanupRooms = () => {
        if (matchmakingChannelRef.current) supabase.removeChannel(matchmakingChannelRef.current);
        if (chatChannelRef.current) supabase.removeChannel(chatChannelRef.current);
    };

    const startSearching = () => {
        cleanupRooms();
        setMatchState('searching');
        setMessages([]);
        setRoomId(null);
        setStrangerLeft(false);

        // 1. Join matchmaking channel
        const channel = supabase.channel('matchmaking', {
            config: { broadcast: { self: false } }
        });
        matchmakingChannelRef.current = channel;

        let foundMatch = false;

        // Listen for requests from others
        channel.on('broadcast', { event: 'looking_for_match' }, (payload) => {
            if (foundMatch || matchState === 'matched') return;

            // We found someone looking! Let's accept their match.
            const newRoomId = `room_${Math.random().toString(36).substr(2, 9)}`;
            foundMatch = true;

            // Tell them we accept
            channel.send({
                type: 'broadcast',
                event: 'match_accepted',
                payload: { targetSessionId: payload.payload.sessionId, roomId: newRoomId }
            });

            joinChatRoom(newRoomId);
        });

        // Listen for acceptances to our request
        channel.on('broadcast', { event: 'match_accepted' }, (payload) => {
            if (foundMatch || matchState === 'matched') return;

            if (payload.payload.targetSessionId === sessionUserId) {
                foundMatch = true;
                joinChatRoom(payload.payload.roomId);
            }
        });

        // Broadcast that we are looking
        channel.subscribe((status) => {
            if (status === 'SUBSCRIBED') {
                // Send out our beacon
                channel.send({
                    type: 'broadcast',
                    event: 'looking_for_match',
                    payload: { sessionId: sessionUserId }
                });
            }
        });
    };

    const joinChatRoom = (newRoomId: string) => {
        if (matchmakingChannelRef.current) {
            supabase.removeChannel(matchmakingChannelRef.current);
            matchmakingChannelRef.current = null;
        }

        setRoomId(newRoomId);
        setMatchState('matched');

        const chatChannel = supabase.channel(`unknown_${newRoomId}`, {
            config: { presence: { key: sessionUserId }, broadcast: { self: false } }
        });
        chatChannelRef.current = chatChannel;

        // Listen for messages
        chatChannel.on('broadcast', { event: 'message' }, (payload) => {
            setMessages(prev => [...prev, { senderId: payload.payload.senderId, text: payload.payload.text }]);
            scrollToBottom();
        });

        // Track when the stranger leaves
        chatChannel.on('presence', { event: 'leave' }, ({ leftPresences }) => {
            // If the other person left (not us)
            if (leftPresences.some(p => p.key !== sessionUserId)) {
                setStrangerLeft(true);
            }
        });

        chatChannel.subscribe(async (status) => {
            if (status === 'SUBSCRIBED') {
                await chatChannel.track({ online_at: new Date().toISOString() });
            }
        });
    };

    const stopChat = () => {
        cleanupRooms();
        setMatchState('idle');
        setMessages([]);
        setRoomId(null);
        setStrangerLeft(false);
    };

    const scrollToBottom = () => {
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
    };

    const sendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || matchState !== 'matched' || !chatChannelRef.current || strangerLeft) return;

        const tempMsg = newMessage.trim();
        setNewMessage("");

        // Add locally
        setMessages(prev => [...prev, { senderId: sessionUserId, text: tempMsg }]);
        scrollToBottom();

        // Broadcast to stranger
        chatChannelRef.current.send({
            type: 'broadcast',
            event: 'message',
            payload: { senderId: sessionUserId, text: tempMsg }
        });
    };

    return (
        <div className="flex flex-col h-screen bg-background relative overflow-hidden">
            {/* Background Decorations */}
            <div className="absolute top-0 left-[-10%] w-[30%] h-[30%] bg-accent/10 blur-[100px] rounded-full mix-blend-screen pointer-events-none" />
            <div className="absolute bottom-0 right-[-10%] w-[30%] h-[30%] bg-primary/10 blur-[100px] rounded-full mix-blend-screen pointer-events-none" />

            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-surface/80 backdrop-blur-md z-10">
                <div className="flex items-center gap-3">
                    <button onClick={() => { stopChat(); router.back(); }} className="p-2 rounded-full hover:bg-white/10 transition-colors">
                        <ArrowLeft className="w-5 h-5 text-gray-300" />
                    </button>
                    <h2 className="font-bold text-xl text-white">Chat with Unknown</h2>
                </div>
                {matchState === 'matched' && (
                    <button onClick={stopChat} className="px-4 py-1.5 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-500 font-medium text-sm transition-colors border border-red-500/30">
                        End Chat
                    </button>
                )}
            </div>

            <main className="flex-1 flex flex-col relative z-10 w-full max-w-4xl mx-auto">
                <AnimatePresence mode="wait">
                    {matchState === 'idle' && (
                        <motion.div
                            key="idle"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="flex-1 flex flex-col items-center justify-center p-6 text-center"
                        >
                            <div className="w-24 h-24 rounded-full bg-accent/20 flex items-center justify-center mb-6 shadow-lg shadow-accent/20">
                                <Search className="w-12 h-12 text-accent" />
                            </div>
                            <h2 className="text-3xl font-bold text-white mb-4">Meet Someone New</h2>
                            <p className="text-gray-400 max-w-md mb-8">
                                You will be anonymous. Chat with a random stranger worldwide securely and instantly.
                            </p>
                            <button onClick={startSearching} className="px-8 py-4 rounded-full bg-accent hover:bg-accent/90 text-white font-bold text-lg transition-all shadow-lg hover:shadow-accent/30 active:scale-95">
                                Start Searching
                            </button>
                        </motion.div>
                    )}

                    {matchState === 'searching' && (
                        <motion.div
                            key="searching"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex-1 flex flex-col items-center justify-center p-6 text-center"
                        >
                            <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6 border-4 border-accent/30 border-t-accent animate-spin" />
                            <h2 className="text-2xl font-bold text-white mb-2">Looking for a partner...</h2>
                            <p className="text-gray-400 mb-8">This usually takes a few seconds.</p>
                            <button onClick={stopChat} className="px-6 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white font-medium transition-colors border border-white/10">
                                Cancel
                            </button>
                        </motion.div>
                    )}

                    {matchState === 'matched' && (
                        <motion.div
                            key="matched"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex-1 flex flex-col bg-surface/30 backdrop-blur-sm border-x border-white/5 shadow-2xl"
                        >
                            <div className="p-3 bg-white/5 border-b border-white/10 flex items-center justify-center">
                                <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-xs font-bold border border-green-500/30">
                                    You're chatting with a stranger
                                </span>
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 space-y-4 hide-scrollbar">
                                {messages.map((msg, i) => {
                                    const isMe = msg.senderId === sessionUserId;
                                    return (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            key={i}
                                            className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                                        >
                                            <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm shadow-md ${isMe ? 'bg-accent text-white rounded-br-none' : 'bg-white/10 text-gray-200 rounded-bl-none border border-white/10'}`}>
                                                {msg.text}
                                            </div>
                                        </motion.div>
                                    );
                                })}

                                {strangerLeft && (
                                    <div className="flex items-center justify-center py-4">
                                        <div className="px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-center gap-2">
                                            <AlertCircle className="w-4 h-4" />
                                            Stranger disconnected.
                                        </div>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            <div className="p-4 bg-surface/50 border-t border-white/10 backdrop-blur-md pb-salt">
                                <form onSubmit={sendMessage} className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        placeholder={strangerLeft ? "Stranger has left..." : "Type a message..."}
                                        disabled={strangerLeft}
                                        className="flex-1 bg-white/5 border border-white/10 rounded-full pl-5 pr-12 py-3 text-sm focus:outline-none focus:border-accent/50 transition-colors shadow-inner text-white placeholder:text-gray-500 disabled:opacity-50"
                                    />
                                    <button
                                        type="submit"
                                        disabled={!newMessage.trim() || strangerLeft}
                                        className="absolute right-5 w-10 h-10 rounded-full bg-accent text-white flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:bg-accent/80 transition-colors shadow-lg"
                                    >
                                        <Send className="w-4 h-4 ml-0.5" />
                                    </button>
                                </form>
                                {strangerLeft && (
                                    <button onClick={startSearching} className="w-full mt-3 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white font-medium text-sm transition-colors border border-white/10">
                                        Find someone else
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </div>
    );
}

