import api from "./api";

export const receptionService = {
  async searchPatients(search = "") {
    const { data } = await api.get("/reception/patients", {
      params: { search },
    });
    return data.data.patients;
  },

  async registerWalkInPatient(payload) {
    const { data } = await api.post("/reception/walk-in-patient", payload);
    return data.data.token;
  },
};
