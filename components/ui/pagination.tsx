"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type PaginationProps = React.ComponentProps<typeof Button> & {
  pageCount?: number;
  total?: number;
  pageIndex?: number;
  onPageChange?: (pageIndex: number) => void;
  siblingCount?: number;
  boundariesCount?: number;
};

const Pagination = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & PaginationProps
>(
  ({
    className,
    pageCount,
    total,
    pageIndex,
    onPageChange,
    siblingCount = 1,
    boundariesCount = 1,
    ...props
  }, ref) => {
    const range = (start: number, end: number) => {
      const length = end - start + 1;
      return Array.from({ length }, (_, i) => start + i);
    };

    const pages = pageCount ?? Math.ceil((total ?? 0) / 10);
    const currentPage = pageIndex ?? 0;

    const startPage = Math.max(0, currentPage - siblingCount);
    const endPage = Math.min(pages - 1, currentPage + siblingCount);

    const leftBoundaries = range(0, Math.min(boundariesCount - 1, pages - 1));
    const rightBoundaries = range(
      Math.max(pages - boundariesCount, 0),
      pages - 1
    );

    const shouldShowLeftDots = startPage > 2;
    const shouldShowRightDots = endPage < pages - 3;

    const middlePages = range(startPage, endPage);

    return (
      <nav
        ref={ref}
        className={cn(
          "flex flex-row items-center justify-center -space-x-px text-sm",
          className
        )}
        {...props}
      >
        <Button variant="outline" size="sm" onClick={() => onPageChange?.(Math.max(0, currentPage - 1))} disabled={currentPage === 0}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        {leftBoundaries.map((page) => (
          <Button
            key={page}
            variant={
              currentPage === page ? "default" : "outline"
            }
            size="sm"
            onClick={() => onPageChange?.(page)}
          >
            {page + 1}
          </Button>
        ))}
        {shouldShowLeftDots && (
          <Button variant="outline" size="sm" disabled>
            ...
          </Button>
        )}
        {middlePages.map((page) => (
          <Button
            key={page}
            variant={
              currentPage === page ? "default" : "outline"
            }
            size="sm"
            onClick={() => onPageChange?.(page)}
          >
            {page + 1}
          </Button>
        ))}
        {shouldShowRightDots && (
          <Button variant="outline" size="sm" disabled>
            ...
          </Button>
        )}
        {rightBoundaries.map((page) => (
          <Button
            key={page}
            variant={
              currentPage === page ? "default" : "outline"
            }
            size="sm"
            onClick={() => onPageChange?.(page)}
          >
            {page + 1}
          </Button>
        ))}
        <Button variant="outline" size="sm" onClick={() => onPageChange?.(Math.min(pages - 1, currentPage + 1))} disabled={currentPage >= pages - 1}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </nav>
    );
  }
);
Pagination.displayName = "Pagination";

export { Pagination };