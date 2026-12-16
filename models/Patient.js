function getAgeGroup(age) {
    const n = Number(age);
    if (Number.isNaN(n) || n < 0) return 'Adult';
    if (n < 13) return 'Child';
    if (n < 18) return 'Adolescent';
    if (n >= 60) return 'Older Adult';
    return 'Adult';
}

class Patient {
    constructor({
        id = null,
        userId = null,
        name,
        age,
        gender = 'Female',
        pregnancyStatus = 'Not Applicable',
        medicalHistory = '',
        reportFileName = '',
        updatedAt = new Date().toISOString()
    }) {
        const cleanAge = Number.isNaN(Number(age)) ? 25 : Math.max(0, Math.min(120, Number(age)));
        const cleanGender = ['Female', 'Male', 'Other'].includes(gender) ? gender : 'Female';
        const cleanPregnancy =
            cleanGender === 'Female'
                ? ['Pregnant', 'Not Pregnant', 'Unsure / Possible'].includes(pregnancyStatus)
                    ? pregnancyStatus
                    : 'Not Pregnant'
                : 'Not Applicable';

        this.id = id || `PAT-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
        this.userId = userId;
        this.name = String(name || 'Patient').trim();
        this.age = cleanAge;
        this.ageCategory = getAgeGroup(cleanAge);
        this.gender = cleanGender;
        this.pregnancyStatus = cleanPregnancy;
        this.medicalHistory = String(medicalHistory || '').trim();
        this.reportFileName = String(reportFileName || '').trim();
        this.updatedAt = updatedAt;
    }

    toJSON() {
        return {
            id: this.id,
            userId: this.userId,
            name: this.name,
            age: this.age,
            ageCategory: this.ageCategory,
            gender: this.gender,
            pregnancyStatus: this.pregnancyStatus,
            medicalHistory: this.medicalHistory,
            reportFileName: this.reportFileName,
            updatedAt: this.updatedAt
        };
    }
}

module.exports = { Patient, getAgeGroup };