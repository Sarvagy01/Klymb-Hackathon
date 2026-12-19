import api from "./api";

export const emergencyService = {
  async getNearbyHospitals({ lat, lng, radius = 5000, q = "" }) {
    const params = { lat, lng, radius };
    if (q) params.q = q;
    const { data } = await api.get("/emergency/nearby-hospitals", { params });
    return data.data;
  },

  async geocode(q) {
    const { data } = await api.get("/emergency/geocode", { params: { q } });
    return data.data;
  },
};
