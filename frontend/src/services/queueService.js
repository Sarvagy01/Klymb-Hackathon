import api from "./api";

export const queueService = {
  async registerWalkIn(payload) {
    const { data } = await api.post("/queue/walk-in", payload);
    return data.data.token;
  },

  async getMyActiveTokens() {
    const { data } = await api.get("/queue/my-active");
    return data.data.tokens;
  },

  async getMyHistory() {
    const { data } = await api.get("/queue/history");
    return data.data.tokens;
  },

  async getDepartmentQueue(departmentId, date) {
    const params = date ? { date } : {};
    const { data } = await api.get(`/queue/department/${departmentId}`, { params });
    return data.data;
  },

  async checkIn(tokenId) {
    const { data } = await api.patch(`/queue/tokens/${tokenId}/check-in`);
    return data.data;
  },

  async call(tokenId) {
    const { data } = await api.patch(`/queue/tokens/${tokenId}/call`);
    return data.data;
  },

  async start(tokenId) {
    const { data } = await api.patch(`/queue/tokens/${tokenId}/start`);
    return data.data;
  },

  async complete(tokenId) {
    const { data } = await api.patch(`/queue/tokens/${tokenId}/complete`);
    return data.data;
  },

  async cancel(tokenId, reason = "") {
    const { data } = await api.patch(`/queue/tokens/${tokenId}/cancel`, { reason });
    return data.data;
  },

  async markNoShow(tokenId, reason = "") {
    const { data } = await api.patch(`/queue/tokens/${tokenId}/no-show`, { reason });
    return data.data;
  },

  async requeue(tokenId, reason = "") {
    const { data } = await api.patch(`/queue/tokens/${tokenId}/requeue`, { reason });
    return data.data;
  },

  async updatePriority(tokenId, priorityLevel, reason) {
    const { data } = await api.patch(`/queue/tokens/${tokenId}/priority`, {
      priorityLevel,
      reason,
    });
    return data.data;
  },

  async getTokenEvents(tokenId) {
    const { data } = await api.get(`/queue/tokens/${tokenId}/events`);
    return data.data.events;
  },
};
