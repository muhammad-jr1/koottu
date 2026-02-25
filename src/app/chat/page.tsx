"use client";

import { motion } from "framer-motion";
import { Users, UserX, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ChatHub() {
    return (
        <div className="min-h-screen bg-background relative overflow-hidden flex flex-col items-center justify-center p-6">
            {/* Background decorations */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/20 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />

            <div className="w-full max-w-4xl relative z-10 flex flex-col gap-10">
                <header className="flex items-center gap-4">
                    <Link href="/" className="p-3 rounded-full hover:bg-white/10 transition-colors bg-white/5 border border-white/10 backdrop-blur-md">
                        <ArrowLeft className="w-6 h-6 text-white" />
                    </Link>
                    <div>
                        <h1 className="text-4xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Chat Hub</h1>
                        <p className="text-gray-400 mt-1">Select your connection mode.</p>
                    </div>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full h-[60vh] md:h-[50vh]">
                    <Link
                        href="/chat/friends"
                        className="group relative flex flex-col items-center justify-center text-center p-8 rounded-3xl overflow-hidden glass hover:border-primary/50 transition-all duration-300 transform hover:scale-[1.02] shadow-xl shadow-black/50"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                            <Users className="w-10 h-10 text-primary" />
                        </div>
                        <h2 className="text-3xl font-bold text-white mb-3">Chat with Friends</h2>
                        <p className="text-gray-400 max-w-xs group-hover:text-gray-300 transition-colors">
                            Connect securely with people you follow. Direct and private messaging.
                        </p>
                    </Link>

                    <Link
                        href="/chat/unknown"
                        className="group relative flex flex-col items-center justify-center text-center p-8 rounded-3xl overflow-hidden glass hover:border-accent/50 transition-all duration-300 transform hover:scale-[1.02] shadow-xl shadow-black/50"
                    >
                        <div className="absolute inset-0 bg-gradient-to-br from-accent/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <div className="w-20 h-20 rounded-full bg-accent/20 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                            <UserX className="w-10 h-10 text-accent" />
                        </div>
                        <h2 className="text-3xl font-bold text-white mb-3">Chat with Unknown</h2>
                        <p className="text-gray-400 max-w-xs group-hover:text-gray-300 transition-colors">
                            Match randomly with strangers worldwide for a fun, anonymous chat.
                        </p>
                    </Link>
                </div>
            </div>
        </div>
    );
}

