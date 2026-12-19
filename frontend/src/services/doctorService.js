import api from "./api";

export const doctorService = {
  async getMyAppointments(date) {
    const params = date ? { date } : {};
    const { data } = await api.get("/doctors/me/appointments", { params });
    return data.data.appointments;
  },

  async getMyQueue() {
    const { data } = await api.get("/doctors/me/queue");
    return data.data;
  },

  async updateAvailability(availabilityStatus) {
    const { data } = await api.patch("/doctors/me/availability", {
      availabilityStatus,
    });
    return data.data;
  },
};
