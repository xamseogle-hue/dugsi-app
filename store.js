/**
 * Dugsiga Manager - Data Store Module
 * Handles all database-like operations using localStorage.
 */

const Store = {
  // LocalStorage keys
  KEYS: {
    STUDENTS: 'dugsi_students',
    ATTENDANCE: 'dugsi_attendance',
    FEES: 'dugsi_fees'
  },

  // Initialize Store
  init() {
    let students = localStorage.getItem(this.KEYS.STUDENTS);
    let attendance = localStorage.getItem(this.KEYS.ATTENDANCE);
    let fees = localStorage.getItem(this.KEYS.FEES);

    if (!students || !attendance || !fees) {
      this.seedData();
    }
  },

  // Helper to retrieve data from localStorage
  _get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error(`Error parsing data for key ${key}:`, e);
      return [];
    }
  },

  // Helper to save data to localStorage
  _set(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(`Error saving data for key ${key}:`, e);
    }
  },

  // Seed initial sample data
  seedData() {
    console.log("Seeding sample data for Dugsiga Manager...");

    const sampleStudents = [
      { id: 'STU-1001', fullName: 'Mohamed Ali Warsame', grade: 'Grade 10', parentName: 'Ali Warsame', phone: '+252 61 555 1234', enrollmentDate: '2025-09-01', isActive: true },
      { id: 'STU-1002', fullName: 'Amina Omar Yusuf', grade: 'Grade 11', parentName: 'Omar Yusuf', phone: '+252 61 555 5678', enrollmentDate: '2025-09-01', isActive: true },
      { id: 'STU-1003', fullName: 'Yusuf Hassan Farrah', grade: 'Grade 9', parentName: 'Hassan Farrah', phone: '+252 61 555 9012', enrollmentDate: '2025-09-10', isActive: true },
      { id: 'STU-1004', fullName: 'Fatima Dahir Abdi', grade: 'Grade 12', parentName: 'Dahir Abdi', phone: '+252 61 555 3456', enrollmentDate: '2024-09-01', isActive: true },
      { id: 'STU-1005', fullName: 'Abdirahman Isse Osman', grade: 'Grade 10', parentName: 'Isse Osman', phone: '+252 61 555 7890', enrollmentDate: '2025-09-01', isActive: true },
      { id: 'STU-1006', fullName: 'Hodan Aden Barre', grade: 'Grade 11', parentName: 'Aden Barre', phone: '+252 61 555 2345', enrollmentDate: '2025-09-15', isActive: true },
      { id: 'STU-1007', fullName: 'Bilal Osman Warsame', grade: 'Grade 12', parentName: 'Osman Warsame', phone: '+252 61 555 6789', enrollmentDate: '2024-09-01', isActive: false }
    ];

    this._set(this.KEYS.STUDENTS, sampleStudents);

    // Generate last 7 days of attendance
    const attendanceRecords = [];
    const last7Days = [];
    const statuses = ['Present', 'Present', 'Present', 'Present', 'Absent', 'Late']; // Weighted towards Present

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      // Skip weekends (Friday and Saturday are weekends in Somalia)
      // Friday is 5, Saturday is 6
      const day = d.getDay();
      if (day !== 5 && day !== 6) {
        last7Days.push(d.toISOString().split('T')[0]);
      }
    }

    sampleStudents.forEach(student => {
      // Record attendance for the last 7 days
      last7Days.forEach(date => {
        // Active students have normal attendance. Inactive have mostly absent or no records, let's keep them absent
        let status = 'Present';
        if (!student.isActive) {
          status = 'Absent';
        } else {
          status = statuses[Math.floor(Math.random() * statuses.length)];
        }
        attendanceRecords.push({
          studentId: student.id,
          date: date,
          status: status
        });
      });
    });

    this._set(this.KEYS.ATTENDANCE, attendanceRecords);

    // Generate past fee records: May, June, July 2026
    const feeRecords = [];
    let feeIdCounter = 1001;

    const months = ['May 2026', 'June 2026', 'July 2026'];
    const monthlyFeeAmount = 50;

    sampleStudents.forEach(student => {
      months.forEach((month, idx) => {
        let status = 'Paid';
        let amountPaid = monthlyFeeAmount;
        let paymentDate = '';

        if (month === 'July 2026') {
          // Some are unpaid for current month
          const isPaid = Math.random() > 0.4;
          status = isPaid ? 'Paid' : 'Unpaid';
          amountPaid = isPaid ? monthlyFeeAmount : 0;
          paymentDate = isPaid ? `2026-07-0${Math.floor(Math.random() * 3) + 1}` : null;
        } else if (month === 'June 2026') {
          const isPaid = Math.random() > 0.15;
          status = isPaid ? 'Paid' : 'Unpaid';
          amountPaid = isPaid ? monthlyFeeAmount : 0;
          paymentDate = isPaid ? `2026-06-0${Math.floor(Math.random() * 5) + 1}` : null;
        } else {
          // May is mostly Paid
          paymentDate = `2026-05-0${Math.floor(Math.random() * 5) + 1}`;
        }

        // If student is inactive, they might have unpaid fees
        if (!student.isActive && month !== 'May 2026') {
          status = 'Unpaid';
          amountPaid = 0;
          paymentDate = null;
        }

        feeRecords.push({
          id: `FEE-${feeIdCounter++}`,
          studentId: student.id,
          month: month,
          amountDue: monthlyFeeAmount,
          amountPaid: amountPaid,
          status: status,
          paymentDate: paymentDate
        });
      });
    });

    this._set(this.KEYS.FEES, feeRecords);
  },

  // Student Functions
  getStudents() {
    return this._get(this.KEYS.STUDENTS);
  },

  addStudent(studentData) {
    const students = this.getStudents();
    // Generate new unique ID
    const newIdNum = students.reduce((max, s) => {
      const num = parseInt(s.id.replace('STU-', ''));
      return num > max ? num : max;
    }, 1000) + 1;
    
    const newStudent = {
      id: `STU-${newIdNum}`,
      fullName: studentData.fullName,
      grade: studentData.grade,
      parentName: studentData.parentName,
      phone: studentData.phone,
      enrollmentDate: studentData.enrollmentDate || new Date().toISOString().split('T')[0],
      isActive: studentData.isActive !== undefined ? studentData.isActive : true
    };

    students.push(newStudent);
    this._set(this.KEYS.STUDENTS, students);
    
    // Automatically create a fee record for the current month for this student
    this.createFeeRecordForNewStudent(newStudent.id);
    
    return newStudent;
  },

  updateStudent(id, updatedData) {
    const students = this.getStudents();
    const index = students.findIndex(s => s.id === id);
    if (index !== -1) {
      students[index] = { ...students[index], ...updatedData };
      this._set(this.KEYS.STUDENTS, students);
      return students[index];
    }
    return null;
  },

  searchStudents(query) {
    const students = this.getStudents();
    if (!query) return students;
    const lowerQuery = query.toLowerCase();
    return students.filter(student => 
      student.fullName.toLowerCase().includes(lowerQuery) || 
      student.id.toLowerCase().includes(lowerQuery) ||
      student.grade.toLowerCase().includes(lowerQuery) ||
      student.parentName.toLowerCase().includes(lowerQuery)
    );
  },

  // Attendance Functions
  getAttendance() {
    return this._get(this.KEYS.ATTENDANCE);
  },

  recordAttendance(studentId, status, date) {
    const attendance = this.getAttendance();
    const formattedDate = date || new Date().toISOString().split('T')[0];
    
    const index = attendance.findIndex(a => a.studentId === studentId && a.date === formattedDate);
    if (index !== -1) {
      attendance[index].status = status;
    } else {
      attendance.push({ studentId, date: formattedDate, status });
    }
    
    this._set(this.KEYS.ATTENDANCE, attendance);
  },

  // Get last 7 active dates in attendance records (globally or based on data)
  getLastActiveDates(limit = 7) {
    const attendance = this.getAttendance();
    const dates = [...new Set(attendance.map(a => a.date))];
    // Sort descending (newest first) and take limit, then reverse to ascending
    return dates.sort((a, b) => new Date(b) - new Date(a)).slice(0, limit).reverse();
  },

  getStudentAttendanceSummary(studentId) {
    const attendance = this.getAttendance();
    const studentRecords = attendance.filter(a => a.studentId === studentId);
    
    const total = studentRecords.length;
    if (total === 0) {
      return { present: 0, absent: 0, late: 0, rate: 100, history30Days: [] };
    }

    const present = studentRecords.filter(a => a.status === 'Present').length;
    const late = studentRecords.filter(a => a.status === 'Late').length;
    const absent = studentRecords.filter(a => a.status === 'Absent').length;

    // Standard attendance rate calculation: (Present + Late) / Total
    const rate = Math.round(((present + late) / total) * 100);

    // Build history for the last 30 days
    const history30Days = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayOfWeek = d.getDay();
      
      // Mark as weekend if Friday or Saturday in Somalia
      const isWeekend = (dayOfWeek === 5 || dayOfWeek === 6);
      const dateStr = d.toISOString().split('T')[0];
      const match = studentRecords.find(a => a.date === dateStr);
      
      history30Days.push({
        date: dateStr,
        status: match ? match.status : (isWeekend ? 'Weekend' : 'None'),
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate()
      });
    }

    return { present, absent, late, rate, history30Days };
  },

  // Fee Functions
  getFees() {
    return this._get(this.KEYS.FEES);
  },

  createFeeRecord(feeData) {
    const fees = this.getFees();
    const newIdNum = fees.reduce((max, f) => {
      const num = parseInt(f.id.replace('FEE-', ''));
      return num > max ? num : max;
    }, 1000) + 1;

    const newFee = {
      id: `FEE-${newIdNum}`,
      studentId: feeData.studentId,
      month: feeData.month,
      amountDue: parseFloat(feeData.amountDue),
      amountPaid: parseFloat(feeData.amountPaid || 0),
      status: feeData.status || (parseFloat(feeData.amountPaid) >= parseFloat(feeData.amountDue) ? 'Paid' : 'Unpaid'),
      paymentDate: feeData.paymentDate || (feeData.status === 'Paid' ? new Date().toISOString().split('T')[0] : null)
    };

    fees.push(newFee);
    this._set(this.KEYS.FEES, fees);
    return newFee;
  },

  createFeeRecordForNewStudent(studentId) {
    // Generate fee for current month
    const currentDate = new Date();
    const monthYear = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); // e.g. "July 2026"
    
    // Check if record already exists
    const fees = this.getFees();
    const exists = fees.some(f => f.studentId === studentId && f.month === monthYear);
    if (!exists) {
      this.createFeeRecord({
        studentId: studentId,
        month: monthYear,
        amountDue: 50,
        amountPaid: 0,
        status: 'Unpaid',
        paymentDate: null
      });
    }
  },

  toggleFeeStatus(id, isPaid) {
    const fees = this.getFees();
    const index = fees.findIndex(f => f.id === id);
    if (index !== -1) {
      const fee = fees[index];
      if (isPaid) {
        fee.status = 'Paid';
        fee.amountPaid = fee.amountDue;
        fee.paymentDate = new Date().toISOString().split('T')[0];
      } else {
        fee.status = 'Unpaid';
        fee.amountPaid = 0;
        fee.paymentDate = null;
      }
      fees[index] = fee;
      this._set(this.KEYS.FEES, fees);
      return fee;
    }
    return null;
  },

  generateMonthlyFeesForAll(monthStr) {
    const students = this.getStudents().filter(s => s.isActive);
    const fees = this.getFees();
    let count = 0;

    students.forEach(student => {
      const exists = fees.some(f => f.studentId === student.id && f.month === monthStr);
      if (!exists) {
        this.createFeeRecord({
          studentId: student.id,
          month: monthStr,
          amountDue: 50,
          amountPaid: 0,
          status: 'Unpaid',
          paymentDate: null
        });
        count++;
      }
    });

    return count;
  }
};
