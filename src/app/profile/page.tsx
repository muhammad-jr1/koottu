import ProfileDashboard from "@/components/profile/ProfileDashboard";

export const metadata = {
    title: "Edit Profile | Koottu",
};

export default function ProfilePage() {
    return (
        <div className="min-h-screen bg-background relative overflow-hidden flex items-center justify-center p-4 sm:p-6">
            {/* Background Ambience */}
            <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-accent/10 blur-[150px] rounded-full mix-blend-screen pointer-events-none" />
            <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-primary/10 blur-[150px] rounded-full mix-blend-screen pointer-events-none" />

            <main className="w-full relative z-10 max-w-4xl mx-auto">
                <ProfileDashboard />
            </main>
        </div>
    );
}
