"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { MessageSquareShare, PlaySquare, ArrowRight, ShieldCheck, Zap, User, Search } from "lucide-react";
import AuthModal from "@/components/AuthModal";
import UserSearchModal from "@/components/UserSearchModal";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLoader } from "@/lib/contexts/LoaderContext";

export default function LandingPage() {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userAvatar, setUserAvatar] = useState<string | null>(null);
  const supabase = createClient();
  const router = useRouter();
  const { showLoader, hideLoader, setLoaderText } = useLoader();

  useEffect(() => {
    const checkSession = async () => {
      showLoader();
      setLoaderText("Loading...");
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      if (session?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('avatar_url')
          .eq('id', session.user.id)
          .single();
        if (profileData && profileData.avatar_url) {
          setUserAvatar(profileData.avatar_url);
        }
      }
      hideLoader();
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  const handleActionClick = (path: string) => {
    if (user) {
      router.push(path);
    } else {
      setIsAuthModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col">
      {/* Background decorations */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/20 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />

      {/* Navigation */}
      <nav className="w-full p-6 flex items-center justify-between relative z-10 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
            <span className="text-xl font-bold text-white tracking-tighter">K</span>
          </div>
          <span className="text-2xl font-bold tracking-tight">Koottu</span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3"
        >
          <button
            onClick={() => setIsSearchModalOpen(true)}
            className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors border border-white/10"
          >
            <Search className="w-5 h-5 text-gray-300" />
          </button>
          {user ? (
            <Link href="/dashboard" className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors border border-white/10 overflow-hidden">
              {userAvatar ? (
                <img src={userAvatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <User className="w-5 h-5 text-white" />
              )}
            </Link>
          ) : (
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="px-6 py-2.5 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-colors font-medium text-sm backdrop-blur-md"
            >
              Sign In
            </button>
          )}
        </motion.div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10 text-center max-w-5xl mx-auto mt-10 md:mt-0">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="space-y-6 max-w-3xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-4">
            <Zap className="w-4 h-4" /> The New Way to Connect
          </div>

          <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.1]">
            Find <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Company.</span><br />
            Share <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Moments.</span>
          </h1>

          <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Experience the vibrant intersection of dynamic short-form videos. Bridge the gap completely securely.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
            <button
              onClick={() => handleActionClick('/shorts')}
              className="w-full sm:w-auto px-8 py-4 rounded-full bg-surface-hover hover:bg-white/10 text-white font-medium flex items-center justify-center gap-2 transition-all border border-white/5 shadow-lg active:scale-95"
            >
              Watch Shorts <PlaySquare className="w-5 h-5" />
            </button>
          </div>
        </motion.div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-4xl mt-24 mb-12 mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass rounded-3xl p-8 text-left group hover:border-primary/50 transition-colors cursor-pointer w-full"
            onClick={() => handleActionClick('/chat')}
          >
            <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center mb-6 text-primary">
              <MessageSquareShare className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold mb-3">Koottu Chat</h3>
            <p className="text-gray-400 mb-6 leading-relaxed">
              Connect with your friends in private DMs or meet new people in our anonymous chat rooms.
            </p>
            <div className="flex items-center text-primary text-sm font-medium group-hover:translate-x-1 transition-transform">
              Start Chatting <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="glass rounded-3xl p-8 text-left group hover:border-accent/50 transition-colors cursor-pointer w-full"
            onClick={() => handleActionClick('/shorts')}
          >
            <div className="w-12 h-12 rounded-2xl bg-accent/20 flex items-center justify-center mb-6 text-accent">
              <PlaySquare className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold mb-3">Koottu Shorts</h3>
            <p className="text-gray-400 mb-6 leading-relaxed">
              Dive into a vertical feed of engaging micro-content. Upload your own video clips and track your engagement.
            </p>
            <div className="flex items-center text-accent text-sm font-medium group-hover:translate-x-1 transition-transform">
              Watch Feed <ArrowRight className="w-4 h-4 ml-1" />
            </div>
          </motion.div>
        </div>
      </main>

      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      <UserSearchModal isOpen={isSearchModalOpen} onClose={() => setIsSearchModalOpen(false)} />
    </div>
  );
}
