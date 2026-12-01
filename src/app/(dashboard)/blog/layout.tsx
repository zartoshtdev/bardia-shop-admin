import type { ReactNode } from "react";
import { BlogBackNavigation } from "@/features/blog/components/blog-back-navigation";

export default function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <BlogBackNavigation />
      {children}
    </>
  );
}
