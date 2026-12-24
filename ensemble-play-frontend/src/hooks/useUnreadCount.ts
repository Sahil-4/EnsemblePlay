import { useEffect, useState } from "react";

/** How many messages arrived since `counting` turned on; 0 while it is off. */
export function useUnreadCount(counting: boolean, messageCount: number): number {
  const [startCount, setStartCount] = useState<number | null>(null);

  useEffect(() => {
    setStartCount((current) => (counting ? (current ?? messageCount) : null));
  }, [counting, messageCount]);

  return counting && startCount !== null ? Math.max(0, messageCount - startCount) : 0;
}
