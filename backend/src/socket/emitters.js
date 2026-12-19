export function createSocketEmitters(io) {
  return {
    emitDepartmentQueueUpdated(departmentId) {
      if (!departmentId) return;
      const payload = {
        departmentId: Number(departmentId),
        updatedAt: new Date().toISOString(),
      };
      io.to(`dept:${departmentId}`).emit("queue:updated", payload);
      io.to("role:admin").emit("crowd:updated", payload);
    },

    emitTokenUpdated(patientUserId, tokenData) {
      if (!patientUserId) return;
      io.to(`user:${patientUserId}`).emit("token:updated", {
        ...tokenData,
        updatedAt: new Date().toISOString(),
      });
    },

    emitNotification(userId, notification) {
      if (!userId || !notification) return;
      io.to(`user:${userId}`).emit("notification:new", notification);
    },

    emitDoctorAvailability(payload) {
      if (!payload?.departmentId) return;
      io.to(`dept:${payload.departmentId}`).emit(
        "doctor:availability_changed",
        payload
      );
      io.to("role:admin").emit("crowd:updated", {
        departmentId: payload.departmentId,
        updatedAt: new Date().toISOString(),
      });
    },
  };
}
