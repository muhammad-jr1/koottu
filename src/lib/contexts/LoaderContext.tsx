"use client";

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface LoaderContextType {
    isLoading: boolean;
    showLoader: () => void;
    hideLoader: () => void;
    loaderText: string;
    setLoaderText: (text: string) => void;
}

const LoaderContext = createContext<LoaderContextType | undefined>(undefined);

export function LoaderProvider({ children }: { children: ReactNode }) {
    const [isLoading, setIsLoading] = useState(false);
    const [loaderText, setLoaderText] = useState("Loading...");

    const showLoader = () => setIsLoading(true);
    const hideLoader = () => {
        setIsLoading(false);
        setTimeout(() => setLoaderText("Loading..."), 300); // Reset after fade out
    };

    return (
        <LoaderContext.Provider value={{ isLoading, showLoader, hideLoader, loaderText, setLoaderText }}>
            {children}
        </LoaderContext.Provider>
    );
}

export function useLoader() {
    const context = useContext(LoaderContext);
    if (context === undefined) {
        throw new Error('useLoader must be used within a LoaderProvider');
    }
    return context;
}
