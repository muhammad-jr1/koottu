"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";

interface OnlineContextType {
    onlineUserIds: Set<string>;
}

const OnlineContext = createContext<OnlineContextType>({ onlineUserIds: new Set() });

export function OnlineProvider({ children }: { children: ReactNode }) {
    const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
    const supabase = createClient();

    useEffect(() => {
        let presenceChannel: any;

        const initPresence = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return; // Only track presence for logged in users

            // Create a single global presence channel
            presenceChannel = supabase.channel('global:presence', {
                config: {
                    presence: {
                        key: user.id,
                    },
                },
            });

            // Listen to presence events
            presenceChannel.on('presence', { event: 'sync' }, () => {
                const newState = presenceChannel.presenceState();
                const onlineIds = new Set(Object.keys(newState));
                setOnlineUserIds(onlineIds);
            });

            presenceChannel.on('presence', { event: 'join' }, ({ key }: { key: string }) => {
                setOnlineUserIds((prev) => {
                    const next = new Set(prev);
                    next.add(key);
                    return next;
                });
            });

            presenceChannel.on('presence', { event: 'leave' }, ({ key }: { key: string }) => {
                setOnlineUserIds((prev) => {
                    const next = new Set(prev);
                    next.delete(key);
                    return next;
                });
            });

            presenceChannel.subscribe(async (status: string) => {
                if (status === 'SUBSCRIBED') {
                    await presenceChannel.track({
                        online_at: new Date().toISOString(),
                    });
                }
            });
        };

        const authListener = supabase.auth.onAuthStateChange(
            (event, session) => {
                if (event === 'SIGNED_IN') {
                    initPresence();
                } else if (event === 'SIGNED_OUT') {
                    if (presenceChannel) {
                        supabase.removeChannel(presenceChannel);
                    }
                    setOnlineUserIds(new Set());
                }
            }
        );

        initPresence();

        return () => {
            if (presenceChannel) supabase.removeChannel(presenceChannel);
            authListener.data.subscription.unsubscribe();
        };
    }, [supabase]);

    return (
        <OnlineContext.Provider value={{ onlineUserIds }}>
            {children}
        </OnlineContext.Provider>
    );
}

export function useOnlineUsers() {
    return useContext(OnlineContext);
}
