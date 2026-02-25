"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLoader } from '@/lib/contexts/LoaderContext';

export default function GlobalLoader() {
    const { isLoading, loaderText } = useLoader();

    return (
        <AnimatePresence>
            {isLoading && (
                <motion.div
                    key="global-loader"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/80 backdrop-blur-md"
                >
                    {/* 3D Container */}
                    <div className="relative w-32 h-32 mb-8 perspective-[800px]">
                        {/* Spinning 3D Cube using Framer Motion */}
                        <motion.div
                            className="w-full h-full relative preserve-3d"
                            animate={{
                                rotateX: [0, 360],
                                rotateY: [0, 360],
                            }}
                            transition={{
                                duration: 3,
                                ease: "linear",
                                repeat: Infinity,
                            }}
                        >
                            <div className="absolute inset-0 bg-primary/40 border-2 border-primary translate-z-16 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(249,115,22,0.5)]">
                                <div className="w-8 h-8 rounded-full bg-white blur-md opacity-50" />
                            </div>
                            <div className="absolute inset-0 bg-accent/40 border-2 border-accent -translate-z-16 rounded-xl rotate-y-180 flex items-center justify-center shadow-[0_0_20px_rgba(34,197,94,0.5)]"></div>

                            <div className="absolute inset-0 bg-primary/40 border-2 border-primary rotate-y-90 translate-x-16 rounded-xl"></div>
                            <div className="absolute inset-0 bg-accent/40 border-2 border-accent rotate-y--90 -translate-x-16 rounded-xl"></div>

                            <div className="absolute inset-0 bg-primary/40 border-2 border-primary rotate-x-90 -translate-y-16 rounded-xl"></div>
                            <div className="absolute inset-0 bg-accent/40 border-2 border-accent rotate-x--90 translate-y-16 rounded-xl"></div>
                        </motion.div>
                    </div>

                    <motion.p
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="text-white text-xl font-bold tracking-widest uppercase"
                    >
                        {loaderText}
                    </motion.p>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
