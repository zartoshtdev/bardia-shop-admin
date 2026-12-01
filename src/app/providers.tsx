"use client";

import {
  useState,
  type ReactNode,
} from "react";

import {
  QueryClientProvider,
} from "@tanstack/react-query";

import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Toaster } from "sonner";

import { createQueryClient } from "@/shared/lib/query/create-query-client";

type ProvidersProps = {
  children: ReactNode;
};

export default function Providers({
  children,
}: ProvidersProps) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <NuqsAdapter>
        {children}

        <Toaster
          richColors
          position="top-center"
        />
      </NuqsAdapter>
    </QueryClientProvider>
  );
}