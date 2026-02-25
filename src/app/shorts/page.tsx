import VideoFeed from "@/components/shorts/VideoFeed";

export const metadata = {
    title: "Shorts | Koottu",
};

export default function ShortsPage() {
    return (
        <div className="h-screen w-full bg-black overflow-hidden relative">
            <main className="w-full h-full max-w-md mx-auto sm:border-x sm:border-white/10 sm:max-w-lg lg:max-w-xl">
                <VideoFeed />
            </main>
        </div>
    );
}
