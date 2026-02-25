"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function SplashScreen({ onComplete }: { onComplete: () => void }) {
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        // Show splash screen for 2.5 seconds
        const timer = setTimeout(() => {
            setIsVisible(false);
            setTimeout(onComplete, 800); // 800ms for exit animation to finish before notifying parent
        }, 2500);

        return () => clearTimeout(timer);
    }, [onComplete]);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    key="splash"
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0, y: -50, scale: 0.95 }}
                    transition={{ duration: 0.8, ease: "easeInOut" }}
                    className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black overflow-hidden"
                >
                    {/* Background effects */}
                    <div className="absolute inset-0 z-0 flex items-center justify-center">
                        <div className="absolute w-[60vw] h-[60vw] max-w-[500px] max-h-[500px] rounded-full bg-primary/20 blur-[100px] mix-blend-screen animate-pulse" />
                        <div className="absolute w-[40vw] h-[40vw] max-w-[300px] max-h-[300px] rounded-full bg-accent/20 blur-[80px] mix-blend-screen -mb-32 animate-pulse" style={{ animationDelay: '1s' }} />
                    </div>

                    <div className="relative z-10 flex flex-col items-center">
                        {/* 3D Cube Animation (Reusing the loader cube style but larger) */}
                        <motion.div
                            initial={{ scale: 0, rotateX: 45, rotateY: 45 }}
                            animate={{
                                scale: 1,
                                rotateX: [45, 225, 405],
                                rotateY: [45, 225, 405]
                            }}
                            transition={{
                                scale: { duration: 0.8, ease: "backOut" },
                                rotateX: { duration: 4, ease: "linear", repeat: Infinity },
                                rotateY: { duration: 4, ease: "linear", repeat: Infinity }
                            }}
                            className="w-24 h-24 sm:w-32 sm:h-32 mb-10"
                            style={{ transformStyle: "preserve-3d" }}
                        >
                            <div className="absolute w-full h-full bg-gradient-to-br from-primary/80 to-accent/80 border border-white/20 backdrop-blur-md shadow-[0_0_40px_rgba(249,115,22,0.6)]" style={{ transform: "translateZ(48px) sm:translateZ(64px)" }} />
                            <div className="absolute w-full h-full bg-gradient-to-br from-primary/60 to-accent/60 border border-white/20 backdrop-blur-md shadow-[0_0_40px_rgba(249,115,22,0.4)]" style={{ transform: "rotateY(180deg) translateZ(48px) sm:translateZ(64px)" }} />
                            <div className="absolute w-full h-full bg-gradient-to-br from-primary/50 to-accent/50 border border-white/20 backdrop-blur-md" style={{ transform: "rotateY(90deg) translateZ(48px) sm:translateZ(64px)" }} />
                            <div className="absolute w-full h-full bg-gradient-to-br from-primary/50 to-accent/50 border border-white/20 backdrop-blur-md" style={{ transform: "rotateY(-90deg) translateZ(48px) sm:translateZ(64px)" }} />
                            <div className="absolute w-full h-full bg-gradient-to-br from-primary/50 to-accent/50 border border-white/20 backdrop-blur-md" style={{ transform: "rotateX(90deg) translateZ(48px) sm:translateZ(64px)" }} />
                            <div className="absolute w-full h-full bg-gradient-to-br from-primary/50 to-accent/50 border border-white/20 backdrop-blur-md" style={{ transform: "rotateX(-90deg) translateZ(48px) sm:translateZ(64px)" }} />
                        </motion.div>

                        {/* Title Text */}
                        <motion.div
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.5, duration: 0.8 }}
                            className="text-center"
                        >
                            <motion.h1
                                initial="hidden"
                                animate="visible"
                                variants={{
                                    hidden: { opacity: 1 },
                                    visible: {
                                        opacity: 1,
                                        transition: { staggerChildren: 0.15, delayChildren: 0.8 }
                                    }
                                }}
                                className="text-4xl sm:text-6xl font-extrabold tracking-tight drop-shadow-lg mb-2 flex items-center justify-center flex-wrap"
                                style={{ perspective: 1000 }}
                            >
                                {Array.from("Koottu").map((letter, i) => (
                                    <motion.span
                                        key={i}
                                        variants={{
                                            hidden: { opacity: 0, rotateX: -90, y: 20, z: -50 },
                                            visible: {
                                                opacity: 1,
                                                rotateX: 0,
                                                y: 0,
                                                z: 0,
                                                transition: { type: "spring", damping: 10, stiffness: 100 }
                                            }
                                        }}
                                        className="text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 inline-block"
                                        style={{ transformStyle: "preserve-3d", transformOrigin: "bottom" }}
                                    >
                                        {letter}
                                    </motion.span>
                                ))}
                            </motion.h1>

                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: "100%" }}
                                transition={{ delay: 1.8, duration: 1, ease: "easeOut" }}
                                className="h-px bg-gradient-to-r from-transparent via-primary to-transparent mx-auto mb-3"
                            />

                            <motion.p
                                initial="hidden"
                                animate="visible"
                                variants={{
                                    hidden: { opacity: 1 },
                                    visible: {
                                        opacity: 1,
                                        transition: { staggerChildren: 0.05, delayChildren: 2.2 }
                                    }
                                }}
                                className="text-lg sm:text-xl font-medium tracking-widest uppercase flex justify-center flex-wrap"
                                style={{ perspective: 1000 }}
                            >
                                {Array.from("Connect & Share").map((letter, i) => (
                                    <motion.span
                                        key={i}
                                        variants={{
                                            hidden: { opacity: 0, rotateY: 90, scale: 0.8 },
                                            visible: {
                                                opacity: 1,
                                                rotateY: 0,
                                                scale: 1,
                                                transition: { type: "spring", damping: 12, stiffness: 150 }
                                            }
                                        }}
                                        className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent inline-block"
                                        style={{ transformStyle: "preserve-3d", whiteSpace: "pre" }}
                                    >
                                        {letter}
                                    </motion.span>
                                ))}
                            </motion.p>
                        </motion.div>
                    </div>

                    {/* Watermark only on splash screen */}
                    <div className="absolute bottom-5 z-20 pointer-events-none select-none opacity-50 transition-opacity">
                        <p className="font-outfit font-bold tracking-wider text-xs sm:text-sm text-white shadow-black drop-shadow-md">
                            Developed by <span className="text-[#f97316]">JR</span> <span className="text-[#22c55e]">DevOps</span>
                        </p>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
