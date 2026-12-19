import api from "./api";

export const appointmentService = {
  async book(payload) {
    const { data } = await api.post("/appointments", payload);
    return data.data.appointment;
  },

  async getMyAppointments() {
    const { data } = await api.get("/appointments/my");
    return data.data.appointments;
  },

  async getById(id) {
    const { data } = await api.get(`/appointments/${id}`);
    return data.data.appointment;
  },

  async cancel(id, reason = "") {
    const { data } = await api.patch(`/appointments/${id}/cancel`, { reason });
    return data.data;
  },

  async listAll(filters = {}) {
    const { data } = await api.get("/appointments", { params: filters });
    return data.data.appointments;
  },
};
