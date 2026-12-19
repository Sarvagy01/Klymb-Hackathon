import { useEffect } from "react";
import { useSocket } from "../context/SocketContext";

/**
 * Automatically invokes `onUpdate` whenever Socket.IO broadcasts a live
 * queue change, token status update, or doctor availability change.
 */
export function useQueueUpdates(onUpdate, departmentId = null) {
  const ctx = useSocket();

  useEffect(() => {
    if (!ctx?.socket) return undefined;
    const { socket, subscribeDepartment, unsubscribeDepartment } = ctx;

    if (departmentId) {
      subscribeDepartment(departmentId);
    }

    const handleChange = () => {
      onUpdate?.();
    };

    socket.on("queue:updated", handleChange);
    socket.on("token:updated", handleChange);
    socket.on("doctor:availability_changed", handleChange);

    return () => {
      socket.off("queue:updated", handleChange);
      socket.off("token:updated", handleChange);
      socket.off("doctor:availability_changed", handleChange);
      if (departmentId) {
        unsubscribeDepartment(departmentId);
      }
    };
  }, [ctx, onUpdate, departmentId]);
}
