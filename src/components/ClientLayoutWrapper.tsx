"use client";

import { useState } from "react";
import SplashScreen from "./SplashScreen";
import { LoaderProvider } from "@/lib/contexts/LoaderContext";
import { OnlineProvider } from "@/lib/contexts/OnlineContext";
import GlobalLoader from "./GlobalLoader";

export default function ClientLayoutWrapper({ children }: { children: React.ReactNode }) {
    const [isSplashFinished, setIsSplashFinished] = useState(false);

    return (
        <>
            {!isSplashFinished && <SplashScreen onComplete={() => setIsSplashFinished(true)} />}

            {/* We conditionally render the main app so it doesn't run its heavy useEffects and 
          background fetches until the splash screen is fully done animating! */}
            {isSplashFinished && (
                <OnlineProvider>
                    <LoaderProvider>
                        {children}
                        <GlobalLoader />
                    </LoaderProvider>
                </OnlineProvider>
            )}
        </>
    );
}
