import api from "./api";

export const departmentService = {
  async list() {
    const { data } = await api.get("/departments");
    return data.data.departments;
  },

  async getById(id) {
    const { data } = await api.get(`/departments/${id}`);
    return data.data.department;
  },

  async getDoctors(departmentId) {
    const { data } = await api.get(`/departments/${departmentId}/doctors`);
    return data.data.doctors;
  },

  async getSlots(departmentId, date, doctorId) {
    const params = { date };
    if (doctorId) params.doctorId = doctorId;
    const { data } = await api.get(`/departments/${departmentId}/slots`, { params });
    return data.data;
  },
};
