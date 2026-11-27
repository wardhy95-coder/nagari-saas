"use client";

import * as React from "react";
import { toast as sonnerToast, type Toast } from "sonner";

export function useToast() {
  const toast = React.useCallback(
    (options: {
      title?: string;
      description?: string;
      variant?: "default" | "destructive";
    }) => {
      if (options.variant === "destructive") {
        sonnerToast.error(options.title, {
          description: options.description,
        });
      } else {
        sonnerToast.success(options.title, {
          description: options.description,
        });
      }
    },
    []
  );

  return { toast };
}