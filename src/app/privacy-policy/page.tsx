"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

export default function PrivacyPolicyPage() {
    return (
        <div className="min-h-screen relative overflow-hidden flex flex-col pt-20 pb-12 px-6">
            {/* Background decorations */}
            <div className="fixed top-[10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />
            <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/20 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />

            <main className="flex-1 w-full max-w-4xl mx-auto relative z-10 p-8 glass rounded-3xl mt-12 mb-12 shadow-2xl">
                <div className="mb-8">
                    <Link href="/" className="inline-flex items-center text-gray-400 hover:text-primary transition-colors mb-6 group">
                        <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" /> Back to Home
                    </Link>
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center text-primary shadow-lg shadow-primary/20">
                            <Shield className="w-6 h-6" />
                        </div>
                        <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
                            Privacy Policy
                        </h1>
                    </div>
                    <p className="text-gray-400">Last updated: {new Date().toLocaleDateString()}</p>
                </div>

                <div className="space-y-8 text-gray-300 leading-relaxed max-w-none">
                    <section>
                        <h2 className="text-2xl font-semibold text-white mb-4">1. Introduction</h2>
                        <p>
                            Welcome to Koottu. We value your privacy and are committed to protecting your personal data. This Privacy Policy outlines how we collect, use, and safeguard your information when you use our platform. By signing up or using our services, you consent to the practices described in this policy.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-semibold text-white mb-4">2. Information We Collect</h2>
                        <ul className="list-disc pl-6 space-y-2">
                            <li><strong className="text-white">Personal Information:</strong> email address, username, mobile number, and profile details provided during registration.</li>
                            <li><strong className="text-white">Usage Data:</strong> information on how you interact with our platform, including chats, uploaded videos, and session data.</li>
                            <li><strong className="text-white">Device Information:</strong> browser type, operating system, and IP address for security and optimization purposes.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-2xl font-semibold text-white mb-4">3. How We Use Your Information</h2>
                        <ul className="list-disc pl-6 space-y-2">
                            <li>To provide, maintain, and improve the Koottu platform.</li>
                            <li>To manage your account and communicate with you regarding updates, security alerts, and administrative messages.</li>
                            <li>To ensure trust and safety across our anonymous chats and public short feeds.</li>
                        </ul>
                    </section>

                    <section>
                        <h2 className="text-2xl font-semibold text-white mb-4">4. Sharing Your Information</h2>
                        <p>
                            We do not sell or rent your personal data to third parties. We may disclose your information to comply with legal obligations, enforce our terms, or protect the rights, property, or safety of Koottu, our users, or others.
                        </p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-semibold text-white mb-4">5. Security</h2>
                        <p>
                            We implement a variety of industry-standard security measures to maintain the safety of your personal information. However, please remember that no method of transmission over the internet or method of electronic storage is 100% secure.
                        </p>
                    </section>
                </div>
            </main>
        </div>
    );
}
