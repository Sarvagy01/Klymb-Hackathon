import api from "./api";

export const adminService = {
  async getOverview() {
    const { data } = await api.get("/admin/overview");
    return data.data;
  },

  async getCrowdHeatmap() {
    const { data } = await api.get("/admin/crowd-heatmap");
    return data.data;
  },

  async getRushPrediction() {
    const { data } = await api.get("/admin/rush-prediction");
    return data.data;
  },

  async getStaffSuggestions() {
    const { data } = await api.get("/admin/staff-suggestions");
    return data.data;
  },

  async getNoShowAnalysis() {
    const { data } = await api.get("/admin/no-show-analysis");
    return data.data;
  },

  async getAnalytics() {
    const { data } = await api.get("/admin/analytics");
    return data.data;
  },

  // Phase 10 management CRUD (wired next)
  async listDepartments() {
    const { data } = await api.get("/admin/departments");
    return data.data.departments;
  },

  async createDepartment(payload) {
    const { data } = await api.post("/admin/departments", payload);
    return data.data.department;
  },

  async updateDepartment(id, payload) {
    const { data } = await api.patch(`/admin/departments/${id}`, payload);
    return data.data.department;
  },

  async listUsers(params = {}) {
    const { data } = await api.get("/admin/users", { params });
    return data.data.users;
  },

  async createStaffUser(payload) {
    const { data } = await api.post("/admin/users", payload);
    return data.data.user;
  },

  async updateUserStatus(id, payload) {
    const { data } = await api.patch(`/admin/users/${id}`, payload);
    return data.data.user;
  },

  async listAuditLogs(params = {}) {
    const { data } = await api.get("/admin/audit-logs", { params });
    return data.data;
  },
};
