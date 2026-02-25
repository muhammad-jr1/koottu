"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, UploadCloud, Film, Loader2, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

interface UploadPortalProps {
    isOpen: boolean;
    onClose: () => void;
    onUpload: () => void;
}

export default function UploadPortal({ isOpen, onClose, onUpload }: UploadPortalProps) {
    const [file, setFile] = useState<File | null>(null);
    const [caption, setCaption] = useState("");
    const [tags, setTags] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const supabase = createClient();
    const router = useRouter();

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const selectedFile = e.target.files[0];
            // Enforce basic validation (max 50MB, mp4/webm)
            if (selectedFile.size > 50 * 1024 * 1024) {
                setErrorMsg("File is too large. Maximum size is 50MB.");
                return;
            }
            if (!['video/mp4', 'video/webm'].includes(selectedFile.type)) {
                setErrorMsg("Invalid file type. Please upload MP4 or WebM.");
                return;
            }
            setErrorMsg(null);
            setFile(selectedFile);
        }
    };

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) {
            setErrorMsg("Please select a video file to upload.");
            return;
        }

        setIsUploading(true);
        setErrorMsg(null);

        try {
            // 1. Get authenticated user
            const { data: { user }, error: authError } = await supabase.auth.getUser();
            if (authError || !user) throw new Error("You must be logged in to upload shorts.");

            // 2. Upload file to Supabase Storage ('shorts' bucket)
            const fileExt = file.name.split('.').pop();
            const fileName = `${user.id}_${Date.now()}.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('shorts')
                .upload(filePath, file, {
                    cacheControl: '3600',
                    upsert: false
                });

            if (uploadError) throw new Error(`Storage error: ${uploadError.message}`);

            // 3. Get Public URL for the uploaded video
            const { data: { publicUrl } } = supabase.storage
                .from('shorts')
                .getPublicUrl(filePath);

            // 4. Parse tags (split by space, ensure # prefix)
            const parsedTags = tags.split(" ")
                .map(t => t.trim())
                .filter(t => t.length > 0)
                .map(t => t.startsWith("#") ? t : `#${t}`);

            // 5. Insert record into 'videos' table
            const { error: dbError } = await supabase.from('videos').insert({
                owner_id: user.id,
                video_url: publicUrl,
                caption: caption,
                tags: parsedTags,
                likes_count: 0,
                comments_count: 0,
                views_count: 0
            });

            if (dbError) throw new Error(`Database error: ${dbError.message}`);

            // Success!
            setIsUploading(false);
            setIsSuccess(true);
            setFile(null);
            setCaption("");
            setTags("");

            // Wait a moment then close and refresh feed
            setTimeout(() => {
                onUpload(); // Trigger a refetch in the parent feed
                onClose();
                setIsSuccess(false);
            }, 2000);

        } catch (err: any) {
            console.error("Upload failed:", err);
            setErrorMsg(err.message || "An unexpected error occurred during upload.");
            setIsUploading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md"
                >
                    <motion.div
                        initial={{ y: "100%", scale: 0.95 }}
                        animate={{ y: 0, scale: 1 }}
                        exit={{ y: "100%", scale: 0.95 }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className="w-full max-w-lg bg-surface sm:rounded-3xl rounded-t-3xl border border-white/10 p-6 sm:p-8 shadow-2xl relative overflow-y-auto max-h-[90vh]"
                    >
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors"
                        >
                            <X className="w-5 h-5 text-gray-400 hover:text-white" />
                        </button>

                        <div className="text-center mb-6">
                            <h2 className="text-2xl font-bold">Upload to Koottu Shorts</h2>
                            <p className="text-gray-400 text-sm mt-1">Share your moments with the world.</p>
                        </div>

                        {isSuccess ? (
                            <motion.div
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="py-12 flex flex-col items-center justify-center text-center"
                            >
                                <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
                                    <CheckCircle2 className="w-10 h-10 text-green-500" />
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-2">Upload Complete!</h3>
                                <p className="text-gray-400">Your video is now live on the feed.</p>
                            </motion.div>
                        ) : (
                            <form onSubmit={handleUpload} className="space-y-6">
                                {errorMsg && (
                                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
                                        {errorMsg}
                                    </div>
                                )}

                                {/* File picker */}
                                <div className={`w-full h-40 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center relative cursor-pointer transition-colors group ${file ? 'border-primary bg-primary/5' : 'border-white/20 bg-white/5 hover:border-primary/50 hover:bg-primary/5'}`}>
                                    <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-transform ${file ? 'bg-primary/20 text-primary' : 'bg-white/10 text-gray-300 group-hover:scale-110 group-hover:text-primary'}`}>
                                        {file ? <CheckCircle2 className="w-6 h-6" /> : <UploadCloud className="w-6 h-6" />}
                                    </div>
                                    <p className={`font-medium ${file ? 'text-white' : 'text-gray-300 group-hover:text-white'}`}>
                                        {file ? "Video Selected" : "Select Video"}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1 max-w-[80%] text-center truncate">
                                        {file ? file.name : "MP4 or WebM (Max 50MB)"}
                                    </p>

                                    <input
                                        type="file"
                                        accept="video/mp4,video/webm"
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                        onChange={handleFileChange}
                                        required={!file}
                                    />
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <label className="text-sm font-medium text-gray-300 ml-1 block mb-1">Caption</label>
                                        <textarea
                                            required
                                            value={caption}
                                            onChange={(e) => setCaption(e.target.value)}
                                            placeholder="Describe your video..."
                                            rows={3}
                                            className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none transition-all"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-sm font-medium text-gray-300 ml-1 block mb-1">Tags (Space separated)</label>
                                        <input
                                            type="text"
                                            value={tags}
                                            onChange={(e) => setTags(e.target.value)}
                                            placeholder="#funny #adventure #tech"
                                            className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-primary"
                                        />
                                    </div>
                                </div>

                                <div className="pt-4">
                                    <button
                                        type="submit"
                                        disabled={isUploading || !file}
                                        className="w-full py-4 rounded-xl bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white font-bold text-lg shadow-lg shadow-primary/25 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                    >
                                        {isUploading ? (
                                            <>
                                                <Loader2 className="w-6 h-6 animate-spin" /> Uploading...
                                            </>
                                        ) : (
                                            <>
                                                <Film className="w-5 h-5" /> Post to Feed
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
