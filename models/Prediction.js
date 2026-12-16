class Prediction {
    constructor({
        id = null,
        patientId = null,
        patientName = 'Patient',
        age = 25,
        ageCategory = 'Adult',
        gender = 'Female',
        pregnancyStatus = 'Not Applicable',
        medicalHistory = '',
        symptoms = [],
        disease = null,
        matchedDatasetRows = 0,
        matchedFiles = [],
        createdAt = new Date().toISOString()
    }) {
        this.id = id || `RX-${Math.floor(100000 + Math.random() * 900000)}`;
        this.patientId = patientId;
        this.patientName = patientName;
        this.age = age;
        this.ageCategory = ageCategory;
        this.gender = gender;
        this.pregnancyStatus = pregnancyStatus;
        this.medicalHistory = medicalHistory;
        this.symptoms = Array.isArray(symptoms) ? symptoms : [];
        this.disease = disease;
        this.matchedDatasetRows = matchedDatasetRows;
        this.matchedFiles = matchedFiles;
        this.createdAt = createdAt;
    }

    toJSON() {
        return {
            id: this.id,
            patientId: this.patientId,
            patientName: this.patientName,
            age: this.age,
            ageCategory: this.ageCategory,
            gender: this.gender,
            pregnancyStatus: this.pregnancyStatus,
            medicalHistory: this.medicalHistory,
            symptoms: this.symptoms,
            disease: this.disease,
            matchedDatasetRows: this.matchedDatasetRows,
            matchedFiles: this.matchedFiles,
            createdAt: this.createdAt
        };
    }
}

module.exports = { Prediction };